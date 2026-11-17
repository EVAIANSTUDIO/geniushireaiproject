/* Ilgili kisi tercihleri / veri erisimi.
   Tercihler yalnizca kendi oturumuyla okunur; iki istege bagli izin birbirinden
   ayri tutulur. Full export ve geri donussuz silme icin e-posta dogrulanmis
   'giris' oturumu zorunlu. Oyun jetonu bu islemleri yapamaz. */

'use strict';
const respond = require('../respond.js');
const { jsonOku } = require('../govde.js');
const v = require('../dogrulama.js');
const kimlik = require('../kimlik.js');

function sahip(req, dogrulanmis) {
  const k = kimlik.kim(req);
  if (!k) throw v.girdiHatasi('Giris gerekli', 401, 'giris_gerekli');
  const aday = req.gh.db.aday.bul(k.adayId);
  if (!aday) throw v.girdiHatasi('Giris gerekli', 401, 'giris_gerekli');
  if (dogrulanmis && (k.tur !== 'giris' || !aday.epostaDogrulandi))
    throw v.girdiHatasi('E-posta dogrulanmis giris gerekli', 403, 'eposta_dogrula');
  return aday;
}

module.exports = function tercihlerRotalari(router) {
  router.get('/api/tercihlerim', (req, res) => {
    const a = sahip(req);
    res.setHeader('Cache-Control', 'no-store');
    const r = req.gh.db.riza;
    respond.json(res, 200, {
      havuz: r.verdiMi(a.id, 'havuz'),
      arastirma: r.verdiMi(a.id, 'arastirma'),
      aydinlatma: req.gh.db.aydinlatma.son(a.id),
      izinler: {
        havuz: r.sonKayit(a.id, 'havuz'),
        arastirma: r.sonKayit(a.id, 'arastirma')
      }
    });
  });

  /* Iki izin tek veritabani isleminde degisir: yarim kalmis tercih olmaz. */
  router.post('/api/tercihlerim', async (req, res) => {
    const a = sahip(req);
    res.setHeader('Cache-Control', 'no-store');
    const g = await jsonOku(req, res);
    if (g.adayId !== undefined && g.adayId !== a.id)
      throw v.girdiHatasi('Bu kayda erisim yok.', 403, 'yetkisiz');
    if (typeof g.havuz !== 'boolean' || typeof g.arastirma !== 'boolean')
      throw v.girdiHatasi('Iki tercih de boolean olarak verilmelidir.');
    const CFG = require('../config.js');
    if (CFG.kvkkKati && g.metinSurumu !== CFG.rizaMetinSurumu)
      throw v.girdiHatasi('Izin metni surumu guncel degil.', 400, 'riza_metni_eski');
    const surum = v.metin(g.metinSurumu, 'metinSurumu', { enFazla: 40 })
      || CFG.rizaMetinSurumu;
    req.gh.db.islem(() => {
      req.gh.db.riza.kaydet(a.id, 'havuz', g.havuz, surum);
      req.gh.db.riza.kaydet(a.id, 'arastirma', g.arastirma, surum);
    });
    respond.json(res, 200, {
      havuz: req.gh.db.riza.verdiMi(a.id, 'havuz'),
      arastirma: req.gh.db.riza.verdiMi(a.id, 'arastirma')
    });
  });

  router.get('/api/verilerim', (req, res) => {
    const a = sahip(req, true);
    const v2 = req.gh.db.silme.disaAktar(a.id);
    res.setHeader('Cache-Control', 'no-store');
    respond.json(res, 200, { veri: v2 });
  });

  router.post('/api/hesabimi-sil', async (req, res) => {
    const a = sahip(req, true);
    const g = await jsonOku(req, res);
    if (g.onay !== 'HESABIMI SIL')
      throw v.girdiHatasi('Silme icin HESABIMI SIL onayi zorunlu');
    const sonuc = req.gh.db.silme.adayiTamSil(a.id);
    kimlik.jetonuSil(res);
    res.setHeader('Cache-Control', 'no-store');
    respond.json(res, 200, sonuc);
  });
};
