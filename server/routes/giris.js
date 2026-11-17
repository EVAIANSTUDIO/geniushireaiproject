/* server/routes/giris.js — şifresiz giriş (sihirli bağlantı).

   Akış: aday e-postasını yazar -> tek kullanımlık, süresi dolan bir anahtar
   üretilir -> bağlantı e-postayla gider -> bağlantıya tıklanınca anahtar
   yanar ve yerine uzun ömürlü bir giriş jetonu (çerez) konur.

   ── E-POSTA SAYIMI SIZDIRILMAZ ──────────────────────────────────────────────
   `/api/giris-iste` kayıtlı da olmayan da olsa AYNI cevabı verir. Yoksa uç,
   "bu e-posta sistemde var mı" sorusunu herkese cevaplayan bir araca dönerdi.
   ─────────────────────────────────────────────────────────────────────────── */

'use strict';

const CFG = require('../config.js');
const respond = require('../respond.js');
const { jsonOku } = require('../govde.js');
const v = require('../dogrulama.js');
const kimlik = require('../kimlik.js');
const gonderici = require('../gonderici.js');

function tabanAdres(req) {
  if (CFG.tabanAdres) return CFG.tabanAdres.replace(/\/+$/, '');
  const host = req.headers.host || ('127.0.0.1:' + CFG.port);
  return 'http://' + host;
}

/* Tek kullanımlik anahtar e-posta tasiyicisi kabul edene kadar donulmez. */
async function girisBagiGonder(req, aday) {
  const anahtar = req.gh.db.kimlik.girisAnahtariUret(aday.id, CFG.girisAnahtariOmruMs);
  const bag = tabanAdres(req) + '/#giris=' + encodeURIComponent(anahtar);
  const dk = Math.round(CFG.girisAnahtariOmruMs / 60000);

  await gonderici.gonder({
    kime: aday.eposta,
    konu: 'GeniusHire giriş bağlantın',
    bag,
    metin: 'Aşağıdaki bağlantı ' + dk + ' dakika geçerli ve bir kez kullanılabilir.\n' +
           'Bu isteği sen yapmadıysan bu postayı yok sayabilirsin.'
  });
  return bag;
}

module.exports = function girisRotalari(router) {

  router.post('/api/giris-iste', async (req, res) => {
    const g = await jsonOku(req, res);
    const eposta = v.eposta(g.eposta);
    const aday = req.gh.db.aday.epostayla(eposta);

    let bag = null;
    if (aday) bag = await girisBagiGonder(req, aday);

    /* Cevap her iki durumda da aynı. Lokalde bağlantı da dönüyor ki e-posta
       servisi olmadan demo yürüsün; gerçek ortamda bu KAPALI olmalı. */
    const cevap = { gonderildi: true };
    if (CFG.girisBagiCevaptaDonsun && bag) cevap.bag = bag;
    respond.json(res, 200, cevap);
  });

  router.post('/api/giris', async (req, res) => {
    const g = await jsonOku(req, res);
    const db = req.gh.db;

    const anahtar = v.metin(g.anahtar, 'anahtar', { zorunlu: true, enFazla: 200 });
    const sonuc = db.kimlik.girisAnahtariKullan(anahtar);

    /* Süresi dolmuş, kullanılmış ve hiç var olmamış anahtar aynı cevabı alır. */
    if (!sonuc) throw v.girdiHatasi('bağlantı geçersiz ya da süresi dolmuş', 401, 'anahtar_gecersiz');

    /* Giriş, e-postanın kontrol edildiğini kanıtlar: aday doğrulanmış katmana
       geçer. Kuruma sunulan "aktif aday" sayısına yalnızca bunlar girer. */
    db.aday.profilGuncelle(sonuc.adayId, { epostaDogrulandi: true });

    const jeton = db.kimlik.jetonUret(sonuc.adayId, 'giris', CFG.girisJetonuOmruMs);
    kimlik.jetonuYaz(res, jeton, CFG.girisJetonuOmruMs);

    respond.json(res, 200, { adayId: sonuc.adayId, dogrulanmis: true });
  });

  router.post('/api/cikis', async (req, res) => {
    req.gh.db.kimlik.jetonSonlandir(kimlik.jetonuAl(req));
    kimlik.jetonuSil(res);
    respond.json(res, 200, { cikildi: true });
  });

  /* Tarayıcı açılışta "ben kimim" diye sorar. Jeton yoksa 200 + kimlik yok:
     bu bir hata değil, normal bir durum. */
  router.get('/api/ben', (req, res) => {
    const sahip = kimlik.kim(req);
    if (!sahip) return respond.json(res, 200, { girisli: false });
    const aday = req.gh.db.aday.bul(sahip.adayId);
    if (!aday) return respond.json(res, 200, { girisli: false });
    respond.json(res, 200, {
      girisli: true, adayId: aday.id, eposta: aday.eposta,
      dogrulanmis: sahip.tur === 'giris'
    });
  });
};

module.exports.girisBagiGonder = girisBagiGonder;
