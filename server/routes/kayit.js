/* server/routes/kayit.js — kayıt ve rıza uçları.

   İki aşamalı kayıt (D2): burada YALNIZCA e-posta alınır. İsim, şehir, eğitim,
   rol, sektör, durum, telefon, yaş oyunlardan SONRA `profil` ucuna gelir.

   ── E-POSTA ZATEN KAYITLIYSA KİMLİK VERİLMEZ ────────────────────────────────
   Kayıt ucu yeni adayda 'oyun' jetonu veriyor. Var olan e-postada da verseydi,
   birinin e-posta adresini bilen herkes onun profiline erişirdi. Bu yüzden:
     · yeni aday        -> 201, adayId + jeton
     · kayıtlı, jetonu var -> 200, adayId (aynı tarayıcı geri gelmiş)
     · kayıtlı, jetonu yok -> 200, adayId YOK; sihirli bağlantı gönderilir
   ROADMAP: "Giriş için yalnızca kişinin kontrol ettiği bir kanal kabul edilir."
   ─────────────────────────────────────────────────────────────────────────── */

'use strict';

const CFG = require('../config.js');
const respond = require('../respond.js');
const { jsonOku } = require('../govde.js');
const v = require('../dogrulama.js');
const kimlik = require('../kimlik.js');
const { girisBagiGonder } = require('./giris.js');

module.exports = function kayitRotalari(router) {

  router.post('/api/kayit', async (req, res) => {
    const g = await jsonOku(req, res);
    const db = req.gh.db;

    /* Aydinlatma izni degil, hizmet oncesi gorunur ve surumlu bilgilendirmedir.
       Production'da eski istemci/surumle kimlik veya e-posta TOPLANMAZ. */
    const surum = g.aydinlatmaSurumu;
    if (CFG.kvkkKati && (surum !== CFG.aydinlatmaSurumu || g.havuz !== undefined))
      throw v.girdiHatasi('Guncel aydinlatma metni sunulmadi veya izin kayitla birlestirildi.',
        400, 'aydinlatma_gerekli');
    if (surum !== undefined && surum !== CFG.aydinlatmaSurumu)
      throw v.girdiHatasi('Aydinlatma metni surumu guncel degil.', 400, 'aydinlatma_eski');

    const eposta = v.eposta(g.eposta);
    const varolan = db.aday.epostayla(eposta);

    /* Kayıtlı e-posta + geçerli jeton yoksa: kimlik verme, bağlantı gönder. */
    if (varolan) {
      const sahip = kimlik.kim(req);
      if (!sahip || sahip.adayId !== varolan.id) {
        await girisBagiGonder(req, varolan);
        return respond.json(res, 200, {
          yeniMi: false,
          girisGerekli: true,
          mesaj: 'bu e-posta kayıtlı; giriş bağlantısı gönderildi'
        });
      }
      if (surum) db.aydinlatma.kaydet(varolan.id, surum);
      rizayiIsle(db, varolan.id, g);
      return respond.json(res, 200, {
        adayId: varolan.id, yeniMi: false,
        dogrulanmis: sahip.tur === 'giris',
        havuzRizasi: db.riza.verdiMi(varolan.id, 'havuz')
      });
    }

    const aday = db.islem(() => {
      const yeni = db.aday.olustur(eposta);
      if (surum) db.aydinlatma.kaydet(yeni.id, surum);
      rizayiIsle(db, yeni.id, g);
      return yeni;
    });

    const jeton = db.kimlik.jetonUret(aday.id, 'oyun', CFG.oyunJetonuOmruMs);
    kimlik.jetonuYaz(res, jeton, CFG.oyunJetonuOmruMs);

    respond.json(res, 201, {
      adayId: aday.id, yeniMi: true, dogrulanmis: false,
      havuzRizasi: db.riza.verdiMi(aday.id, 'havuz')
    });
  });

  /* Rıza kaydı ayrı uçtan da güncellenebilir — geri çekme de bir kayıttır. */
  router.post('/api/riza', async (req, res) => {
    const g = await jsonOku(req, res);
    const db = req.gh.db;

    const adayId = v.id(g.adayId, 'adayId');
    kimlik.gerektir(req, adayId);
    if (!db.aday.bul(adayId)) throw v.girdiHatasi('aday bulunamadı', 404, 'not_found');

    const tur = v.metin(g.tur, 'tur', { zorunlu: true, enFazla: 20 });
    if (!db.riza.TURLER.includes(tur)) throw v.girdiHatasi('bilinmeyen rıza türü: ' + tur);
    if (g.verildi === undefined) throw v.girdiHatasi('verildi zorunlu');
    if (CFG.kvkkKati && g.metinSurumu !== CFG.rizaMetinSurumu)
      throw v.girdiHatasi('Izin metni surumu guncel degil.', 400, 'riza_metni_eski');

    const kayit = db.riza.kaydet(adayId, tur, v.mantiksal(g.verildi, 'verildi'),
      v.metin(g.metinSurumu, 'metinSurumu', { enFazla: 20 }) || CFG.rizaMetinSurumu);

    respond.json(res, 201, kayit);
  });
};

/* Rıza kayıt isteğinde de gelebilir (karşılama ekranındaki tek kutu).
   Gelmediyse hiçbir şey varsayılmaz — rıza kaydının yokluğu "hayır"dır. */
function rizayiIsle(db, adayId, g) {
  if (g.havuz === undefined) return;
  db.riza.kaydet(adayId, 'havuz', v.mantiksal(g.havuz, 'havuz', false),
    v.metin(g.rizaMetinSurumu, 'rizaMetinSurumu', { enFazla: 20 }) || CFG.rizaMetinSurumu);
}
