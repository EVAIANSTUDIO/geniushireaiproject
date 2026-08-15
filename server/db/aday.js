/* server/db/aday.js — KİMLİK tarafı.
   Bu dosyadaki hiçbir alan skorlamaya girmez (ROADMAP: "form alanları hiçbir
   zaman skorlamaya girmez"). Filtreleme ve M8 denetimi içindir.

   Normalleştirme burada yapılır, çünkü ön yüz atlanabilir (betik, göç, örnek
   veri üreteci) — kural kapıda değil, veritabanının önünde durmalı. */

'use strict';

const id = require('./id.js');

const EGITIM = ['hs', 'assoc', 'ba', 'ma', 'phd'];
const DURUM  = ['active', 'open', 'no'];
const YAS    = ['u25', '2534', '3544', '4554', '55p'];
const ROL_SINIR = 3, SEKTOR_SINIR = 3;

/* E-posta: küçük harf + kırpma. Sağlayıcıya özgü numaralara (nokta/artı
   yok sayma) GİRİLMEZ — bazı sağlayıcılarda onlar gerçekten ayrı kutulardır
   ve birleştirmek iki kişiyi tek kayda çakar. */
const normEposta = v => String(v || '').trim().toLowerCase();

/* Telefon: yalnız rakam, +90 tek biçime. Yoksa B9 mükerrer tespiti çalışmaz. */
function normTelefon(v) {
  let d = String(v || '').replace(/[^\d]/g, '');
  if (!d) return null;
  if (d.slice(0, 2) === '90') d = d.slice(2);
  if (d[0] === '0') d = d.slice(1);
  return d ? '+90' + d : null;
}

const bosNull = v => {
  const s = String(v == null ? '' : v).trim();
  return s === '' ? null : s;
};

function secim(v, liste, alan) {
  const s = bosNull(v);
  if (s === null) return null;
  if (!liste.includes(s)) throw new Error(alan + ' geçersiz: ' + s);
  return s;
}

module.exports = function adayRepo(db) {

  function satirdan(r) {
    if (!r) return null;
    return {
      id: r.id, eposta: r.eposta, epostaDogrulandi: !!r.eposta_dogrulandi,
      ad: r.ad, telefon: r.telefon, sehir: r.sehir, egitim: r.egitim,
      durum: r.durum, yasAraligi: r.yas_araligi, ornek: !!r.ornek,
      olusturulduAt: r.olusturuldu_at, guncellendiAt: r.guncellendi_at,
      roller: db.hepsi('SELECT rol FROM aday_rol WHERE aday_id=? ORDER BY sira', r.id).map(x => x.rol),
      sektorler: db.hepsi('SELECT sektor FROM aday_sektor WHERE aday_id=? ORDER BY sektor', r.id).map(x => x.sektor)
    };
  }

  const bul       = (adayId) => satirdan(db.tek('SELECT * FROM aday WHERE id=?', adayId));
  const epostayla = (eposta) => satirdan(db.tek('SELECT * FROM aday WHERE eposta=?', normEposta(eposta)));

  /* İlk kayıt: yalnızca e-posta (D2 — iki aşamalı kayıt).
     Aynı e-posta ikinci kez gelirse yeni kayıt açılmaz, mevcut döner. */
  function olustur(eposta, opts) {
    const e = normEposta(eposta);
    if (!e) throw new Error('e-posta boş olamaz');
    const varolan = db.tek('SELECT * FROM aday WHERE eposta=?', e);
    if (varolan) return satirdan(varolan);

    const simdi = Date.now();
    const yeni = id.uret(simdi);
    db.yaz(`INSERT INTO aday (id, eposta, ornek, olusturuldu_at, guncellendi_at)
            VALUES (?,?,?,?,?)`, yeni, e, opts && opts.ornek ? 1 : 0, simdi, simdi);
    return bul(yeni);
  }

  /* Oyunlardan sonraki kısa form. Yalnız verilen alanlar değişir. */
  function profilGuncelle(adayId, p) {
    const mevcut = db.tek('SELECT id FROM aday WHERE id=?', adayId);
    if (!mevcut) throw new Error('aday yok: ' + adayId);
    const g = p || {};

    return db.islem(() => {
      const set = [], deger = [];
      const koy = (sutun, v) => { set.push(sutun + '=?'); deger.push(v); };

      if ('ad'      in g) koy('ad', bosNull(g.ad));
      if ('telefon' in g) koy('telefon', normTelefon(g.telefon));
      if ('sehir'   in g) koy('sehir', bosNull(g.sehir));
      if ('egitim'  in g) koy('egitim', secim(g.egitim, EGITIM, 'egitim'));
      if ('durum'   in g) koy('durum',  secim(g.durum,  DURUM,  'durum'));
      if ('yasAraligi' in g) koy('yas_araligi', secim(g.yasAraligi, YAS, 'yasAraligi'));
      if ('epostaDogrulandi' in g) koy('eposta_dogrulandi', g.epostaDogrulandi ? 1 : 0);
      if ('eposta' in g) {
        const e = normEposta(g.eposta);
        if (!e) throw new Error('e-posta boş olamaz');
        koy('eposta', e);          // e-posta değiştirilebilir alandır, anahtar değil
      }

      koy('guncellendi_at', Date.now());
      db.yaz('UPDATE aday SET ' + set.join(', ') + ' WHERE id=?', ...deger, adayId);

      if (Array.isArray(g.roller))    etiketYaz('aday_rol', 'rol', adayId, g.roller, ROL_SINIR, true);
      if (Array.isArray(g.sektorler)) etiketYaz('aday_sektor', 'sektor', adayId, g.sektorler, SEKTOR_SINIR, false);

      return bul(adayId);
    });
  }

  function etiketYaz(tablo, sutun, adayId, liste, sinir, siraliMi) {
    const temiz = [...new Set(liste.map(bosNull).filter(Boolean))];
    if (temiz.length > sinir) throw new Error(tablo + ': en fazla ' + sinir + ' seçim');
    db.yaz('DELETE FROM ' + tablo + ' WHERE aday_id=?', adayId);
    temiz.forEach((v, i) => {
      if (siraliMi) db.yaz('INSERT INTO ' + tablo + ' (aday_id, ' + sutun + ', sira) VALUES (?,?,?)', adayId, v, i);
      else          db.yaz('INSERT INTO ' + tablo + ' (aday_id, ' + sutun + ') VALUES (?,?)', adayId, v);
    });
  }

  const sayi = () => db.tek('SELECT COUNT(*) AS c FROM aday').c;

  return { olustur, bul, epostayla, profilGuncelle, sayi,
           normEposta, normTelefon, EGITIM, DURUM, YAS };
};
