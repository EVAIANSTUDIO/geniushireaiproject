/* server/db/kurum.js — kurum tarafı veri erişimi.

   ── HAVUZDA KİM GÖRÜNÜR ─────────────────────────────────────────────────────
   Bu dosyanın en önemli satırı `havuzSorgu`daki filtredir. Bir aday kuruma
   ancak şu üçü birden doğruysa görünür:

     1. `havuz` rızası VERİLMİŞ ve geri çekilmemiş
     2. e-postası doğrulanmış (sihirli bağlantı kullanılmış)
     3. en az bir GEÇERLİ oturumu var (M9 bayrağı yanmamış)

   Üçü de ayrı sebeplerle: rıza hukuki, doğrulama havuzun sahiciliği, geçerlilik
   ölçümün kendisi. Biri eksikse aday havuzda yoktur — "az veriyle de gösterelim"
   diye bir istisna açılmaz.
   ─────────────────────────────────────────────────────────────────────────── */

'use strict';

const crypto = require('node:crypto');
const id = require('./id.js');
const CFG = require('../config.js');

const sirUret = () => crypto.randomBytes(32).toString('base64url');
const ozetle = (s) => crypto.createHash('sha256').update(String(s), 'utf8').digest('hex');

/* Adayın SON GEÇERLİ oturumu. Filtreleme, listeleme ve rapor aynı oturumu
   göstermek zorunda: biri "son", diğeri "ilk" oturuma bakarsa filtre bir aday
   döndürür, kart başka bir sayı gösterir ve kimse sebebini bulamaz.
   Sıralama iki alanla: aynı ana denk gelen oturumlarda id belirleyici. */
const SON_OTURUM = `(
  SELECT o.id FROM oturum o
  WHERE o.aday_id = a.id AND o.gecersiz = 0
  ORDER BY o.basladi_at DESC, o.id DESC LIMIT 1
)`;

/* Havuza girme şartı — tek yerde, çünkü sayım ile listeleme aynı tanımı
   kullanmak zorunda. İki yerde tutulsaydı "247 aday" der, 231 gösterirdik. */
const GUNCEL_RIZA_SART = CFG.kvkkKati
  ? "AND r.metin_surumu = '" + String(CFG.rizaMetinSurumu).replace(/'/g, "''") + "'"
  : '';

const HAVUZ_SART = `
  a.eposta_dogrulandi = 1
  AND EXISTS (
    SELECT 1 FROM riza r
    WHERE r.aday_id = a.id AND r.tur = 'havuz' AND r.verildi = 1
      AND r.id = (SELECT r2.id FROM riza r2 WHERE r2.aday_id = a.id
                  AND r2.tur = 'havuz' ORDER BY r2.at DESC, r2.id DESC LIMIT 1)
      ${GUNCEL_RIZA_SART}
  )
  AND EXISTS (
    SELECT 1 FROM oturum o WHERE o.aday_id = a.id AND o.gecersiz = 0
  )`;

module.exports = function kurumRepo(db) {

  /* ---------- kurum ve kullanıcı ---------- */

  function olustur(ad, opts) {
    const simdi = Date.now();
    const k = id.uret(simdi);
    db.yaz('INSERT INTO kurum (id, ad, ornek, olusturuldu_at) VALUES (?,?,?,?)',
      k, String(ad || '').trim(), opts && opts.ornek ? 1 : 0, simdi);
    return bul(k);
  }

  const bul = (kurumId) => db.tek('SELECT * FROM kurum WHERE id=?', kurumId) || null;

  function kullaniciEkle(kurumId, eposta, ad) {
    const e = String(eposta || '').trim().toLowerCase();
    if (!e) throw new Error('e-posta boş olamaz');
    const varolan = db.tek('SELECT * FROM kurum_kullanici WHERE eposta=?', e);
    if (varolan) return kullaniciSatirdan(varolan);
    const simdi = Date.now();
    const k = id.uret(simdi);
    db.yaz('INSERT INTO kurum_kullanici (id, kurum_id, eposta, ad, olusturuldu_at) VALUES (?,?,?,?,?)',
      k, kurumId, e, ad || null, simdi);
    return kullaniciBul(k);
  }

  function kullaniciSatirdan(r) {
    if (!r) return null;
    const k = db.tek('SELECT ad FROM kurum WHERE id=?', r.kurum_id);
    return { id: r.id, kurumId: r.kurum_id, kurumAdi: k ? k.ad : null,
             eposta: r.eposta, ad: r.ad };
  }
  const kullaniciBul = (kid) => kullaniciSatirdan(db.tek('SELECT * FROM kurum_kullanici WHERE id=?', kid));
  const kullaniciEpostayla = (e) => kullaniciSatirdan(
    db.tek('SELECT * FROM kurum_kullanici WHERE eposta=?', String(e || '').trim().toLowerCase()));

  /* ---------- giriş ---------- */

  function anahtarUret(kullaniciId, omurMs) {
    const anahtar = sirUret();
    const simdi = Date.now();
    return db.islem(() => {
      db.yaz('UPDATE kurum_anahtari SET kullanildi_at=? WHERE kullanici_id=? AND kullanildi_at IS NULL',
        simdi, kullaniciId);
      db.yaz(`INSERT INTO kurum_anahtari (id, kullanici_id, ozet, olusturuldu_at, gecerli_bitis)
              VALUES (?,?,?,?,?)`, id.uret(simdi), kullaniciId, ozetle(anahtar), simdi, simdi + omurMs);
      return anahtar;
    });
  }

  function anahtarKullan(anahtar) {
    if (!anahtar) return null;
    return db.islem(() => {
      const r = db.tek('SELECT * FROM kurum_anahtari WHERE ozet=?', ozetle(anahtar));
      if (!r || r.kullanildi_at || r.gecerli_bitis < Date.now()) return null;
      const y = db.yaz('UPDATE kurum_anahtari SET kullanildi_at=? WHERE id=? AND kullanildi_at IS NULL',
        Date.now(), r.id);
      if (!y.changes) return null;
      return { kullaniciId: r.kullanici_id };
    });
  }

  function jetonUret(kullaniciId, omurMs) {
    const jeton = sirUret();
    const simdi = Date.now();
    db.yaz(`INSERT INTO kurum_oturumu (id, kullanici_id, ozet, olusturuldu_at, gecerli_bitis)
            VALUES (?,?,?,?,?)`, id.uret(simdi), kullaniciId, ozetle(jeton), simdi, simdi + omurMs);
    return jeton;
  }

  function jetonDogrula(jeton) {
    if (!jeton) return null;
    const r = db.tek('SELECT * FROM kurum_oturumu WHERE ozet=?', ozetle(jeton));
    if (!r || r.sonlandirildi_at || r.gecerli_bitis < Date.now()) return null;
    return kullaniciBul(r.kullanici_id);
  }

  const jetonSonlandir = (jeton) => jeton
    ? db.yaz('UPDATE kurum_oturumu SET sonlandirildi_at=? WHERE ozet=? AND sonlandirildi_at IS NULL',
        Date.now(), ozetle(jeton)).changes > 0
    : false;

  /* ---------- havuz ---------- */

  /* ── FİLTRELER (görev 15) ─────────────────────────────────────────────────
     Bir alan içinde VEYA (üç şehirden herhangi biri), alanlar arasında VE
     (o şehirlerden birinde OLAN ve aktif arayan). Kurum "İstanbul ya da
     Ankara'da, ürün ya da veri arayan, özdisiplini yüksek" diye düşünür;
     sorgu da öyle kurulmalı.

     Boyut bantları SON GEÇERLİ oturuma bakar — listede gösterilen skorla aynı
     oturum. Farklı oturumlara bakılsaydı filtre ile kart çelişirdi.
     ────────────────────────────────────────────────────────────────────────── */
  function filtreSql(f) {
    const kosullar = [], degerler = [];
    const coklu = (deger, sutun) => {
      const liste = [].concat(deger || []).map(x => String(x || '').trim()).filter(Boolean);
      if (!liste.length) return;
      kosullar.push(sutun + ' IN (' + liste.map(() => '?').join(',') + ')');
      degerler.push(...liste);
    };

    coklu(f.sehir, 'a.sehir');
    coklu(f.egitim, 'a.egitim');
    coklu(f.durum, 'a.durum');

    const roller = [].concat(f.rol || []).map(x => String(x || '').trim()).filter(Boolean);
    if (roller.length) {
      kosullar.push('EXISTS (SELECT 1 FROM aday_rol ar WHERE ar.aday_id = a.id AND ar.rol IN (' +
        roller.map(() => '?').join(',') + '))');
      degerler.push(...roller);
    }

    const sektorler = [].concat(f.sektor || []).map(x => String(x || '').trim()).filter(Boolean);
    if (sektorler.length) {
      kosullar.push('EXISTS (SELECT 1 FROM aday_sektor asx WHERE asx.aday_id = a.id AND asx.sektor IN (' +
        sektorler.map(() => '?').join(',') + '))');
      degerler.push(...sektorler);
    }

    /* Boyut bandı: { C: [60, 100], H: [70, 100] } — hepsi birden sağlanmalı. */
    for (const [boyut, band] of Object.entries(f.boyut || {})) {
      if (!Array.isArray(band) || band.length !== 2) continue;
      const alt = Math.max(0, Math.min(100, Number(band[0])));
      const ust = Math.max(0, Math.min(100, Number(band[1])));
      if (!Number.isFinite(alt) || !Number.isFinite(ust) || alt > ust) continue;
      kosullar.push(`EXISTS (SELECT 1 FROM boyut_skoru bs
        WHERE bs.oturum_id = ${SON_OTURUM} AND bs.boyut = ? AND bs.skor BETWEEN ? AND ?)`);
      degerler.push(boyut, alt, ust);
    }

    /* Ölçüm kalitesi filtresi: kurum isterse yalnız güvenilir ölçümleri görür.
       Varsayılan KAPALI — eleme kurumun kararı, bizim varsayımımız değil. */
    if (f.enAzGuven) {
      const g = Math.max(0, Math.min(1, Number(f.enAzGuven)));
      kosullar.push(`NOT EXISTS (SELECT 1 FROM boyut_skoru bs
        WHERE bs.oturum_id = ${SON_OTURUM} AND bs.guven < ?)`);
      degerler.push(g);
    }

    return { sql: kosullar.length ? ' AND ' + kosullar.join(' AND ') : '', degerler };
  }

  const havuzSayisi = (filtre) => {
    const f = filtreSql(filtre || {});
    return db.tek('SELECT COUNT(*) c FROM aday a WHERE ' + HAVUZ_SART + f.sql, ...f.degerler).c;
  };

  /* Liste: kimlik + en son geçerli oturumun özeti. Ayrıntı kurum raporunda. */
  function havuz(opts) {
    const o = opts || {};
    const adet = Math.min(100, Math.max(1, o.adet || 25));
    const sayfa = Math.max(1, o.sayfa || 1);
    const f = filtreSql(o.filtre || {});
    const satirlar = db.hepsi(
      `SELECT a.* FROM aday a WHERE ${HAVUZ_SART}${f.sql}
       ORDER BY a.guncellendi_at DESC, a.id
       LIMIT ? OFFSET ?`, ...f.degerler, adet, (sayfa - 1) * adet);

    return {
      toplam: havuzSayisi(o.filtre || {}),
      havuzToplami: havuzSayisi({}),          // filtresiz sayı — "42/71" diyebilmek için
      sayfa, adet,
      filtre: o.filtre || {},
      adaylar: satirlar.map(r => ozet(r))
    };
  }

  /* Filtre kutularını gerçek veriyle doldurmak için: havuzda FİİLEN bulunan
     değerler. Sabit liste gösterip boş sonuç döndürmek, kurumu havuzun
     içeriği hakkında yanıltır. */
  function secenekler() {
    const say = (sql) => db.hepsi(sql).filter(r => r.deger !== null);
    return {
      sehir: say(`SELECT a.sehir AS deger, COUNT(*) AS adet FROM aday a
                  WHERE ${HAVUZ_SART} GROUP BY a.sehir ORDER BY adet DESC, deger`),
      egitim: say(`SELECT a.egitim AS deger, COUNT(*) AS adet FROM aday a
                   WHERE ${HAVUZ_SART} GROUP BY a.egitim ORDER BY adet DESC`),
      durum: say(`SELECT a.durum AS deger, COUNT(*) AS adet FROM aday a
                  WHERE ${HAVUZ_SART} GROUP BY a.durum ORDER BY adet DESC`),
      rol: say(`SELECT ar.rol AS deger, COUNT(*) AS adet FROM aday_rol ar
                JOIN aday a ON a.id = ar.aday_id
                WHERE ${HAVUZ_SART} GROUP BY ar.rol ORDER BY adet DESC`),
      sektor: say(`SELECT asx.sektor AS deger, COUNT(*) AS adet FROM aday_sektor asx
                   JOIN aday a ON a.id = asx.aday_id
                   WHERE ${HAVUZ_SART} GROUP BY asx.sektor ORDER BY adet DESC`)
    };
  }

  /* Liste satırı — kurum raporunun küçük hali.
     YAŞ ARALIĞI BİLEREK YOK: yalnız M8 yanlılık denetimi için toplanıyor ve
     kuruma iletilmeyeceği adaya yazılı olarak söylendi. */
  function ozet(a) {
    const o = db.tek(
      `SELECT * FROM oturum WHERE aday_id=? AND gecersiz=0
       ORDER BY basladi_at DESC, id DESC LIMIT 1`, a.id);
    const boyutlar = {}, guven = {}, tutarlilik = {};
    if (o) {
      for (const b of db.hepsi('SELECT * FROM boyut_skoru WHERE oturum_id=?', o.id)) {
        boyutlar[b.boyut] = b.skor; guven[b.boyut] = b.guven; tutarlilik[b.boyut] = b.tutarlilik;
      }
    }
    return {
      adayId: a.id,
      ad: a.ad,
      sehir: a.sehir,
      egitim: a.egitim,
      durum: a.durum,
      ornek: !!a.ornek,
      roller: db.hepsi('SELECT rol FROM aday_rol WHERE aday_id=? ORDER BY sira', a.id).map(x => x.rol),
      sektorler: db.hepsi('SELECT sektor FROM aday_sektor WHERE aday_id=? ORDER BY sektor', a.id).map(x => x.sektor),
      oturumId: o ? o.id : null,
      oturumTarihi: o ? o.basladi_at : null,
      boyutlar, guven, tutarlilik
    };
  }

  /* Havuzda mı — kurum raporunu açmadan önce sorulur. */
  const havuzdaMi = (adayId) =>
    !!db.tek('SELECT 1 v FROM aday a WHERE a.id=? AND ' + HAVUZ_SART, adayId);

  function goruntulemeYaz(kullaniciId, adayId) {
    db.yaz('INSERT INTO kurum_goruntuleme (id, kullanici_id, aday_id, at) VALUES (?,?,?,?)',
      id.uret(), kullaniciId, adayId, Date.now());
  }

  /* Havuzun boyut dağılımı — kurum raporundaki "bu havuza göre nerede"
     karşılaştırması için. Popülasyon değil, BU HAVUZ. */
  function havuzDagilimi() {
    const satirlar = db.hepsi(
      `SELECT bs.boyut, bs.skor FROM boyut_skoru bs
       JOIN oturum o ON o.id = bs.oturum_id
       JOIN aday a ON a.id = o.aday_id
       WHERE o.gecersiz = 0 AND ${HAVUZ_SART}`);
    const out = {};
    for (const r of satirlar) (out[r.boyut] || (out[r.boyut] = [])).push(r.skor);
    for (const b in out) out[b].sort((x, y) => x - y);
    return out;
  }

  /* ── KISA LİSTE (görev 16) ────────────────────────────────────────────────
     Liste KURUMA ait, kullanıcıya değil: aynı pozisyona bakan iki meslektaş
     birbirinin listesini görmeli. Kimin eklediği yine saklanıyor. */
  function kisaListeEkle(kurumId, adayId, ekleyenId, not) {
    if (!havuzdaMi(adayId)) throw new Error('aday havuzda değil');
    const varolan = db.tek('SELECT * FROM kisa_liste WHERE kurum_id=? AND aday_id=?', kurumId, adayId);
    if (varolan) return kisaListe(kurumId);      // tekrar ekleme sessizce aynı satır
    db.yaz(`INSERT INTO kisa_liste (id, kurum_id, aday_id, ekleyen_id, not_metni, at)
            VALUES (?,?,?,?,?,?)`,
      id.uret(), kurumId, adayId, ekleyenId || null, not || null, Date.now());
    return kisaListe(kurumId);
  }

  function kisaListeCikar(kurumId, adayId) {
    db.yaz('DELETE FROM kisa_liste WHERE kurum_id=? AND aday_id=?', kurumId, adayId);
    return kisaListe(kurumId);
  }

  /* Kısa listedeki aday havuzdan düşerse (rızasını geri çekerse) listede
     GÖRÜNMEZ. Kayıt silinmiyor — kurumun geçmişi kaybolmasın — ama rızası
     olmayan bir adayın verisi de gösterilmiyor. */
  function kisaListe(kurumId) {
    const satirlar = db.hepsi(
      `SELECT a.*, kl.at AS eklendi_at, kl.not_metni, kl.ekleyen_id
       FROM kisa_liste kl JOIN aday a ON a.id = kl.aday_id
       WHERE kl.kurum_id = ? AND ${HAVUZ_SART}
       ORDER BY kl.at DESC`, kurumId);
    return satirlar.map(r => Object.assign(ozet(r), {
      eklendiAt: r.eklendi_at, not: r.not_metni
    }));
  }

  /* Sıralama için: filtreye uyan HERKES (sayfalama yok). Sıralama sayfanın
     içine bakamaz — sayfa 1'in en iyisi havuzun en iyisi olmayabilir.
     Sınır var çünkü sınırsız sorgu bir gün belleği yer; sınıra dayanıldığında
     çağıran bunu öğrenir ve kullanıcıya söyler (`sinirDayandi`). */
  function havuzHepsi(filtre, sinir) {
    const n = Math.max(1, Math.min(2000, sinir || 500));
    const f = filtreSql(filtre || {});
    const satirlar = db.hepsi(
      `SELECT a.* FROM aday a WHERE ${HAVUZ_SART}${f.sql}
       ORDER BY a.guncellendi_at DESC, a.id LIMIT ?`, ...f.degerler, n + 1);
    return { adaylar: satirlar.slice(0, n).map(r => ozet(r)), sinirDayandi: satirlar.length > n, sinir: n };
  }

  /* ── POZİSYON PROFİLİ (görev 17) ──────────────────────────────────────────
     Profil kuruma ait; `tercihler` ve `filtre` JSON olarak saklanır. JSON
     seçildi çünkü tercih listesi kısa, sorgulanmıyor ve şekli değişebilir —
     ayrı tabloya bölmek bugün sadece iki JOIN ekler, yarın esnekliği azaltır. */
  function pozisyonYaz(kurumId, p, olusturanId) {
    const simdi = Date.now();
    const filtre = JSON.stringify(p.filtre || {});
    const tercihler = JSON.stringify(p.tercihler || []);
    if (p.id) {
      if (db.tek('SELECT 1 v FROM pozisyon WHERE kurum_id=? AND ad=? AND id<>?', kurumId, p.ad, p.id)) {
        return { cakisma: true };
      }
      const y = db.yaz(`UPDATE pozisyon SET ad=?, rol=?, filtre=?, tercihler=?, guncellendi_at=?
                        WHERE id=? AND kurum_id=?`,
        p.ad, p.rol || null, filtre, tercihler, simdi, p.id, kurumId);
      if (!y.changes) return null;
      return pozisyonBul(kurumId, p.id);
    }
    /* Aynı adla ikinci profil: şema reddediyor, ama 500 dönmek yanlış olur —
       bu bir sunucu hatası değil, kullanıcının görmesi gereken bir çakışma. */
    if (db.tek('SELECT 1 v FROM pozisyon WHERE kurum_id=? AND ad=?', kurumId, p.ad)) {
      return { cakisma: true };
    }
    const k = id.uret(simdi);
    db.yaz(`INSERT INTO pozisyon (id, kurum_id, ad, rol, filtre, tercihler, olusturan_id, at, guncellendi_at)
            VALUES (?,?,?,?,?,?,?,?,?)`,
      k, kurumId, p.ad, p.rol || null, filtre, tercihler, olusturanId || null, simdi, simdi);
    return pozisyonBul(kurumId, k);
  }

  function pozisyonSatirdan(r) {
    if (!r) return null;
    let filtre = {}, tercihler = [];
    try { filtre = JSON.parse(r.filtre || '{}'); } catch { /* bozuksa boş */ }
    try { tercihler = JSON.parse(r.tercihler || '[]'); } catch { /* bozuksa boş */ }
    return { id: r.id, kurumId: r.kurum_id, ad: r.ad, rol: r.rol,
             filtre, tercihler, at: r.at, guncellendiAt: r.guncellendi_at };
  }

  const pozisyonBul = (kurumId, pid) => pozisyonSatirdan(
    db.tek('SELECT * FROM pozisyon WHERE id=? AND kurum_id=?', pid, kurumId));

  const pozisyonlar = (kurumId) => db
    .hepsi('SELECT * FROM pozisyon WHERE kurum_id=? ORDER BY guncellendi_at DESC', kurumId)
    .map(pozisyonSatirdan);

  const pozisyonSil = (kurumId, pid) =>
    db.yaz('DELETE FROM pozisyon WHERE id=? AND kurum_id=?', pid, kurumId).changes > 0;

  const kisaListeIdler = (kurumId) =>
    db.hepsi('SELECT aday_id FROM kisa_liste WHERE kurum_id=?', kurumId).map(r => r.aday_id);

  return { olustur, bul, kullaniciEkle, kullaniciBul, kullaniciEpostayla,
           secenekler, kisaListeEkle, kisaListeCikar, kisaListe, kisaListeIdler,
           anahtarUret, anahtarKullan, jetonUret, jetonDogrula, jetonSonlandir,
           havuz, havuzHepsi, havuzSayisi, havuzdaMi, ozet, goruntulemeYaz, havuzDagilimi,
           pozisyonYaz, pozisyonBul, pozisyonlar, pozisyonSil,
           HAVUZ_SART };
};
