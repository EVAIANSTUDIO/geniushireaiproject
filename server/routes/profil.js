/* server/routes/profil.js — oyunlardan sonraki kısa form ve aday okuma.

   Buradaki alanların HİÇBİRİ skorlamaya girmez (ROADMAP: "form alanları hiçbir
   zaman skorlamaya girmez"). Yalnız filtreleme (kim aranıyor) ve M8 yanlılık
   denetimi için vardır. Okul adı, şirket adı, iş geçmişi SORULMAZ — o alanlar
   şemada da yok. */

'use strict';

const respond = require('../respond.js');
const { jsonOku } = require('../govde.js');
const v = require('../dogrulama.js');
const kimlik = require('../kimlik.js');

module.exports = function profilRotalari(router) {

  router.post('/api/profil', async (req, res) => {
    const g = await jsonOku(req, res);
    const db = req.gh.db;

    const adayId = v.id(g.adayId, 'adayId');
    kimlik.gerektir(req, adayId);
    if (!db.aday.bul(adayId)) throw v.girdiHatasi('aday bulunamadı', 404, 'not_found');

    const guncelleme = {};
    if ('ad'      in g) guncelleme.ad      = v.metin(g.ad, 'ad', { enFazla: 80 });
    if ('sehir'   in g) guncelleme.sehir   = v.metin(g.sehir, 'sehir', { enFazla: 60 });
    if ('telefon' in g) guncelleme.telefon = v.metin(g.telefon, 'telefon', { enFazla: 30 });
    if ('egitim'  in g) guncelleme.egitim  = v.metin(g.egitim, 'egitim', { enFazla: 10 });
    if ('durum'   in g) guncelleme.durum   = v.metin(g.durum, 'durum', { enFazla: 10 });
    if ('yasAraligi' in g) guncelleme.yasAraligi = v.metin(g.yasAraligi, 'yasAraligi', { enFazla: 10 });
    if ('roller'    in g) guncelleme.roller    = v.dizi(g.roller, 'roller', { enFazla: 3 }) || [];
    if ('sektorler' in g) guncelleme.sektorler = v.dizi(g.sektorler, 'sektorler', { enFazla: 3 }) || [];

    if (!Object.keys(guncelleme).length) throw v.girdiHatasi('güncellenecek alan yok');

    /* Geçersiz seçim (egitim/durum/yaş) repo katmanında yakalanır; oradan gelen
       hata kullanıcının girdisiyle ilgili olduğu için 400'e çevrilir. */
    let aday;
    try {
      aday = db.aday.profilGuncelle(adayId, guncelleme);
    } catch (e) {
      throw v.girdiHatasi(e.message);
    }
    respond.json(res, 200, { aday });
  });

  /* Adayın KENDİ verisi. Jeton sahibi olmayan hiçbir istek buraya geçemez;
     başkasının ID'sini bilmek işe yaramaz (403). */
  router.get('/api/aday/:id', (req, res) => {
    const db = req.gh.db;
    const adayId = v.id(req.gh.params.id, 'id');
    kimlik.gerektir(req, adayId);
    const aday = db.aday.bul(adayId);
    if (!aday) return respond.notFound(res, 'aday bulunamadı');

    const oturumlar = db.oturum.adayinkiler(adayId).map(o => ({
      id: o.id, motorSurumu: o.motorSurumu, basladiAt: o.basladiAt, bittiAt: o.bittiAt,
      gecersiz: o.gecersiz, boyutlar: o.boyutlar, guven: o.guven,
      tutarlilik: o.tutarlilik,
      rapor: o.rapor ? { arketip: o.rapor.arketip, dogrulamaKodu: o.rapor.dogrulamaKodu } : null
    }));

    respond.json(res, 200, {
      aday,
      havuzRizasi: db.riza.verdiMi(adayId, 'havuz'),
      oturumlar
    });
  });
};
