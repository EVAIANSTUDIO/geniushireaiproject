/* server/routes/kurum.js — kurum uçları (görev 13-14).

   Kurum kimliği ADAY KİMLİĞİNDEN AYRIDIR: ayrı tablo, ayrı çerez (`gh_kurum`),
   ayrı doğrulama. Bir adayın jetonu bu uçların hiçbirini açmaz — bayrak
   kontrolüne değil, ayrı bir kimlik zincirine dayanıyor. */

'use strict';

const CFG = require('../config.js');
const respond = require('../respond.js');
const { jsonOku } = require('../govde.js');
const v = require('../dogrulama.js');
const gonderici = require('../gonderici.js');
const kurumRapor = require('../kurum-rapor.js');
const pozisyonMotoru = require('../pozisyon.js');

const CEREZ = 'gh_kurum';

function cerezOku(req) {
  for (const parca of String(req.headers.cookie || '').split(';')) {
    const i = parca.indexOf('=');
    if (i < 0) continue;
    if (parca.slice(0, i).trim() === CEREZ) return decodeURIComponent(parca.slice(i + 1).trim());
  }
  return null;
}

function cerezYaz(res, jeton, omurMs) {
  const p = [CEREZ + '=' + encodeURIComponent(jeton), 'Path=/', 'HttpOnly', 'SameSite=Lax',
             'Max-Age=' + Math.floor(omurMs / 1000)];
  if (CFG.guvenliCerez) p.push('Secure');
  ekle(res, 'Set-Cookie', p.join('; '));
}
const cerezSil = (res) => ekle(res, 'Set-Cookie', CEREZ + '=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');

function ekle(res, ad, deger) {
  const m = res.getHeader(ad);
  res.setHeader(ad, m ? [].concat(m, deger) : [deger]);
}

const kim = (req) => req.gh.db.kurum.jetonDogrula(cerezOku(req));

function gerektir(req) {
  const k = kim(req);
  if (!k) throw v.girdiHatasi('kurum girişi gerekli', 401, 'giris_gerekli');
  return k;
}

module.exports = function kurumRotalari(router) {

  /* ---------- giriş ---------- */

  router.post('/api/kurum/giris-iste', async (req, res) => {
    const g = await jsonOku(req, res);
    const eposta = v.eposta(g.eposta);
    const kul = req.gh.db.kurum.kullaniciEpostayla(eposta);

    let bag = null;
    if (kul) {
      const anahtar = req.gh.db.kurum.anahtarUret(kul.id, CFG.girisAnahtariOmruMs);
      const host = req.headers.host || ('127.0.0.1:' + CFG.port);
      bag = (CFG.tabanAdres || ('http://' + host)).replace(/\/+$/, '') +
            '/panel.html#giris=' + encodeURIComponent(anahtar);
      await gonderici.gonder({
        kime: kul.eposta,
        konu: 'GeniusHire kurum paneli giriş bağlantın',
        bag,
        metin: 'Bu bağlantı bir kez kullanılabilir ve kısa sürede geçersiz olur.'
      });
    }
    /* Kayıtlı olmayan e-posta AYNI cevabı alır — kurum listesi de sızmamalı. */
    const cevap = { gonderildi: true };
    if (CFG.girisBagiCevaptaDonsun && bag) cevap.bag = bag;
    respond.json(res, 200, cevap);
  });

  router.post('/api/kurum/giris', async (req, res) => {
    const g = await jsonOku(req, res);
    const anahtar = v.metin(g.anahtar, 'anahtar', { zorunlu: true, enFazla: 200 });
    const sonuc = req.gh.db.kurum.anahtarKullan(anahtar);
    if (!sonuc) throw v.girdiHatasi('bağlantı geçersiz ya da süresi dolmuş', 401, 'anahtar_gecersiz');

    const jeton = req.gh.db.kurum.jetonUret(sonuc.kullaniciId, CFG.girisJetonuOmruMs);
    cerezYaz(res, jeton, CFG.girisJetonuOmruMs);
    const kul = req.gh.db.kurum.kullaniciBul(sonuc.kullaniciId);
    respond.json(res, 200, { kullanici: kul });
  });

  router.post('/api/kurum/cikis', async (req, res) => {
    req.gh.db.kurum.jetonSonlandir(cerezOku(req));
    cerezSil(res);
    respond.json(res, 200, { cikildi: true });
  });

  router.get('/api/kurum/ben', (req, res) => {
    const k = kim(req);
    if (!k) return respond.json(res, 200, { girisli: false });
    respond.json(res, 200, {
      girisli: true, kullanici: k,
      havuzSayisi: req.gh.db.kurum.havuzSayisi()
    });
  });

  /* ---------- havuz ---------- */

  /* Filtreler sorgu dizesinden okunur; çoklu değerler virgülle.
     Örnek: ?sehir=İstanbul,Ankara&durum=active&boyut=C:60-100,H:70-100 */
  function filtreOku(q) {
    const liste = (ad) => {
      const v2 = q.get(ad);
      return v2 ? v2.split(',').map(x => x.trim()).filter(Boolean).slice(0, 30) : undefined;
    };
    const filtre = {
      sehir: liste('sehir'), egitim: liste('egitim'), durum: liste('durum'),
      rol: liste('rol'), sektor: liste('sektor')
    };
    const bandlar = q.get('boyut');
    if (bandlar) {
      filtre.boyut = {};
      for (const parca of bandlar.split(',')) {
        const m = /^([HEXACO]):(\d{1,3})-(\d{1,3})$/.exec(parca.trim());
        if (m) filtre.boyut[m[1]] = [Number(m[2]), Number(m[3])];
      }
    }
    const g = q.get('enAzGuven');
    if (g) filtre.enAzGuven = Number(g);
    for (const k of Object.keys(filtre)) if (filtre[k] === undefined) delete filtre[k];
    return filtre;
  }

  router.get('/api/kurum/adaylar', (req, res) => {
    gerektir(req);
    const q = req.gh.query;
    const sayfa = Math.max(1, Number(q.get('sayfa')) || 1);
    const adet = Math.min(100, Math.max(1, Number(q.get('adet')) || 25));
    respond.json(res, 200, req.gh.db.kurum.havuz({ sayfa, adet, filtre: filtreOku(q) }));
  });

  /* Filtre kutuları gerçek veriyle dolsun — havuzda olmayan seçeneği
     göstermek kurumu havuzun içeriği hakkında yanıltır. */
  router.get('/api/kurum/secenekler', (req, res) => {
    gerektir(req);
    respond.json(res, 200, req.gh.db.kurum.secenekler());
  });

  /* ---------- kısa liste ---------- */

  router.get('/api/kurum/kisa-liste', (req, res) => {
    const kul = gerektir(req);
    respond.json(res, 200, { adaylar: req.gh.db.kurum.kisaListe(kul.kurumId) });
  });

  router.post('/api/kurum/kisa-liste', async (req, res) => {
    const kul = gerektir(req);
    const g = await jsonOku(req, res);
    const adayId = v.id(g.adayId, 'adayId');
    const cikar = g.cikar === true;

    if (!cikar && !req.gh.db.kurum.havuzdaMi(adayId)) {
      return respond.fail(res, 404, 'not_found', 'aday havuzda değil');
    }
    let adaylar;
    if (cikar) adaylar = req.gh.db.kurum.kisaListeCikar(kul.kurumId, adayId);
    else adaylar = req.gh.db.kurum.kisaListeEkle(kul.kurumId, adayId, kul.id,
      v.metin(g.not, 'not', { enFazla: 500 }));
    respond.json(res, 200, { adaylar });
  });

  /* ---------- karşılaştırma ---------- */

  router.get('/api/kurum/karsilastir', (req, res) => {
    gerektir(req);
    const ham = (req.gh.query.get('ids') || '').split(',').map(x => x.trim()).filter(Boolean);
    if (ham.length < 2) throw v.girdiHatasi('karşılaştırma için en az 2 aday gerekli');
    if (ham.length > 5) throw v.girdiHatasi('karşılaştırma en fazla 5 aday — daha fazlası okunamaz hale gelir');

    const idler = ham.map(x => v.id(x, 'ids'));
    for (const a2 of idler) {
      if (!req.gh.db.kurum.havuzdaMi(a2)) {
        return respond.fail(res, 404, 'not_found', 'aday havuzda değil');
      }
    }
    respond.json(res, 200, kurumRapor.karsilastir(req.gh.db, idler));
  });

  /* ---------- pozisyon profili ve öneri sıralaması (görev 17) ---------- */

  router.get('/api/kurum/pozisyonlar', (req, res) => {
    const kul = gerektir(req);
    respond.json(res, 200, { pozisyonlar: req.gh.db.kurum.pozisyonlar(kul.kurumId) });
  });

  router.post('/api/kurum/pozisyon', async (req, res) => {
    const kul = gerektir(req);
    const g = await jsonOku(req, res);

    if (g.sil === true) {
      const pid = v.id(g.id, 'id');
      if (!req.gh.db.kurum.pozisyonSil(kul.kurumId, pid)) {
        return respond.fail(res, 404, 'not_found', 'pozisyon bulunamadı');
      }
      return respond.json(res, 200, { pozisyonlar: req.gh.db.kurum.pozisyonlar(kul.kurumId) });
    }

    const ad = v.metin(g.ad, 'ad', { zorunlu: true, enFazla: 120 });
    /* Tercihler burada da doğrulanıyor — kayıt anında. Yalnız okuma anında
       doğrulasaydık bozuk profil kaydedilir, hata günler sonra çıkardı. */
    const tercihler = pozisyonMotoru.tercihleriDogrula(g.tercihler);
    const p = {
      id: g.id ? v.id(g.id, 'id') : null,
      ad, rol: g.rol ? v.metin(g.rol, 'rol', { enFazla: 60 }) : null,
      filtre: g.filtre && typeof g.filtre === 'object' ? g.filtre : {},
      tercihler
    };
    const kayit = req.gh.db.kurum.pozisyonYaz(kul.kurumId, p, kul.id);
    if (kayit && kayit.cakisma) {
      return respond.fail(res, 409, 'ad_kullanimda',
        'bu adda bir pozisyon zaten var — iki aynı adlı profil olsaydı hangi tanıma göre sıralandığı kaybolurdu');
    }
    if (!kayit) return respond.fail(res, 404, 'not_found', 'pozisyon bulunamadı');
    respond.json(res, 200, { pozisyon: kayit, pozisyonlar: req.gh.db.kurum.pozisyonlar(kul.kurumId) });
  });

  /* Öneri: kayıtlı profille (`pozisyonId`) ya da tek seferlik gövdeyle.
     İkisi de aynı motordan geçer — iki yol iki sonuç vermesin. */
  router.post('/api/kurum/oneri', async (req, res) => {
    const kul = gerektir(req);
    const g = await jsonOku(req, res);
    let pozisyon;
    if (g.pozisyonId) {
      pozisyon = req.gh.db.kurum.pozisyonBul(kul.kurumId, v.id(g.pozisyonId, 'pozisyonId'));
      if (!pozisyon) return respond.fail(res, 404, 'not_found', 'pozisyon bulunamadı');
    } else {
      pozisyon = {
        ad: g.ad ? v.metin(g.ad, 'ad', { enFazla: 120 }) : null,
        rol: g.rol ? v.metin(g.rol, 'rol', { enFazla: 60 }) : null,
        filtre: g.filtre && typeof g.filtre === 'object' ? g.filtre : {},
        tercihler: g.tercihler
      };
    }
    respond.json(res, 200, pozisyonMotoru.sirala(req.gh.db, pozisyon));
  });

  /* ---------- kurum raporu ---------- */

  router.get('/api/kurum/aday/:id', (req, res) => {
    const kul = gerektir(req);
    const adayId = v.id(req.gh.params.id, 'id');

    /* Havuzda olmayan aday, kurum için VAR DEĞİLDİR. 403 ile 404 ayrımı
       yapılmıyor: rızası olmayan bir adayın varlığı bile sızmamalı. */
    if (!req.gh.db.kurum.havuzdaMi(adayId)) {
      return respond.fail(res, 404, 'not_found', 'aday havuzda değil');
    }

    const rapor = kurumRapor.uret(req.gh.db, adayId);
    if (!rapor) return respond.notFound(res, 'kurum raporu üretilemedi');

    /* Kimin hangi profili açtığı kayda geçer — KVKK tarafında hesabı verilir. */
    req.gh.db.kurum.goruntulemeYaz(kul.id, adayId);
    respond.json(res, 200, { rapor });
  });
};
