/* server/routes/oturum.js — ölçüm oturumu ve rapor uçları.

   ── SKOR SUNUCUDA YENİDEN HESAPLANIR ──────────────────────────────────────
   İstemcinin gönderdiği skora güvenilmez; ham metriklerden `server/motor.js`
   ile yeniden hesaplanır. Motor ön yüzle AYNI DOSYA olduğu için sonuç birebir
   aynı çıkmalıdır. Çıkmazsa bu ya sürüm sürüklenmesi ya kurcalamadır: oturum
   reddedilmez (aday veriyi kaybetmesin) ama `gecersiz` bayrağıyla işaretlenir.
   ─────────────────────────────────────────────────────────────────────────── */

'use strict';

const respond = require('../respond.js');
const { jsonOku } = require('../govde.js');
const v = require('../dogrulama.js');
const motor = require('../motor.js');
const kimlik = require('../kimlik.js');

module.exports = function oturumRotalari(router) {

  router.post('/api/oturum', async (req, res) => {
    const g = await jsonOku(req, res);
    const db = req.gh.db;

    const adayId = v.id(g.adayId, 'adayId');
    kimlik.gerektir(req, adayId);
    if (!db.aday.bul(adayId)) throw v.girdiHatasi('aday bulunamadı', 404, 'not_found');

    /* Metrikler: sözleşmedeki adlar dışında hiçbir şey kabul edilmez.
       null geçerli bir değerdir ve atılmaz — "gözlenmedi" bilgisi taşır. */
    const ham = v.nesne(g.metrikler, 'metrikler');
    const bilinmeyen = Object.keys(ham).filter(ad => !motor.metrikVarMi(ad));
    if (bilinmeyen.length) {
      throw v.girdiHatasi('sözleşmede olmayan metrik: ' + bilinmeyen.slice(0, 5).join(', '));
    }
    const metrikler = {};
    for (const ad of Object.keys(ham)) metrikler[ad] = v.metrikDegeri(ham[ad], ad);

    const oyunlarHam = v.nesne(g.oyunlar, 'oyunlar');
    const oyunlar = {};
    for (const oyun of Object.keys(oyunlarHam)) {
      const x = oyunlarHam[oyun];
      const ms = (x && typeof x === 'object') ? x.ms : x;
      const n = v.tamsayi(ms, 'oyunlar.' + oyun, { en: 0, enFazla: 24 * 3600 * 1000 });
      if (n != null) oyunlar[oyun] = n;
    }

    /* Motor sürümü istemciden alınmaz — sunucununki yazılır. Yanlış sürümle
       yazılmış bir havuz B8 ile yeniden hesaplanamaz. */
    const beklenen = motor.skorla(metrikler);
    const gonderilen = g.skor && g.skor.dims;
    const uyumsuz = !!gonderilen && motor.boyutlar.some(b => gonderilen[b] !== beklenen.dims[b]);

    /* M9: oturum güvenilir bir ölçüm üretti mi. İstemcinin bayrağı okunmaz —
       aynı hesabı sunucu yapar. Veri yine de saklanır, yalnız işaretlenir:
       yanlış pozitifte kaybedilen bir rapordur, bir insanın kaydı değil. */
    const dikkat = motor.dikkat(metrikler, oyunlar);

    const oturum = db.oturum.kaydet(adayId, {
      metrikler,
      oyunlar,
      cihaz: g.cihaz || null,
      tohum: v.tamsayi(g.tohum, 'tohum', { en: 0 }),
      basladiAt: v.tamsayi(g.basladiAt, 'basladiAt', { en: 0 }) || Date.now(),
      bittiAt: v.tamsayi(g.bittiAt, 'bittiAt', { en: 0 }),
      gecersiz: uyumsuz || dikkat.gecersiz,
      gecersizSebep: [uyumsuz ? 'skor uyusmazligi' : null]
        .concat(dikkat.gecersiz ? dikkat.isaretler : [])
        .filter(Boolean).join(',') || null,
      /* Ağ hatasında tekrar denenen istek mükerrer oturum açmasın (görev 4). */
      istemciAnahtari: v.metin(g.istemciAnahtari, 'istemciAnahtari', { enFazla: 60 })
      /* skor GEÇİLMEZ: repo motorla kendisi hesaplar. */
    });

    if (uyumsuz) {
      console.warn('[gh] skor uyuşmazlığı — oturum ' + oturum.id +
                   ' (istemci motoru eski olabilir; sunucu: ' + motor.surum + ')');
    }

    respond.json(res, 201, {
      oturumId: oturum.id,
      motorSurumu: oturum.motorSurumu,
      boyutlar: oturum.boyutlar,
      guven: oturum.guven,
      gecersiz: oturum.gecersiz,
      tutarlilik: oturum.tutarlilik,
      skorUyusmazligi: uyumsuz,
      dikkat: { gecersiz: dikkat.gecersiz, isaretler: dikkat.isaretler }
    });
  });

  router.get('/api/oturum/:id', (req, res) => {
    const oturum = req.gh.db.oturum.bul(v.id(req.gh.params.id, 'id'));
    if (!oturum) return respond.notFound(res, 'oturum bulunamadı');
    kimlik.gerektir(req, oturum.adayId);
    respond.json(res, 200, { oturum });
  });

  /* Rapor: anlatı metni SAKLANMAZ (dile bağlı, motordan yeniden üretilir).
     Saklanan, raporu yeniden kurmaya yeten yapısal çekirdek ve halka açık kod. */
  router.post('/api/rapor', async (req, res) => {
    const g = await jsonOku(req, res);
    const db = req.gh.db;

    const oturumId = v.id(g.oturumId, 'oturumId');
    const oturum = db.oturum.bul(oturumId);
    if (!oturum) throw v.girdiHatasi('oturum bulunamadı', 404, 'not_found');
    kimlik.gerektir(req, oturum.adayId);

    let rapor;
    try {
      rapor = db.oturum.raporOlustur(oturumId, {
        arketip: v.metin(g.arketip, 'arketip', { zorunlu: true, enFazla: 40 }),
        dogrulamaKodu: v.metin(g.dogrulamaKodu, 'dogrulamaKodu', { enFazla: 12 }),
        guven: oturum.guven ? ortalama(Object.values(oturum.guven)) : 0,
        dusukGuven: v.mantiksal(g.dusukGuven, 'dusukGuven', false)
      });
    } catch (e) {
      /* İstemcinin önerdiği kod başka bir rapora ait: çakışma. İstemci yeni
         kod üretip tekrar dener (40 bitlik kodda seyrek ama imkânsız değil). */
      if (/zaten kullanımda/.test(e.message)) {
        throw v.girdiHatasi('doğrulama kodu çakıştı, yeni kod üret', 409, 'kod_cakismasi');
      }
      throw e;
    }
    respond.json(res, 201, { rapor });
  });

  /* Halka açık doğrulama (B4): "bu rapor gerçek mi".
     Profili AÇMAZ — isim, e-posta, metrik, boyut skoru dönmez. */
  router.get('/api/dogrula/:kod', (req, res) => {
    const kod = v.metin(req.gh.params.kod, 'kod', { zorunlu: true, enFazla: 12 });
    const rapor = req.gh.db.oturum.raporKodla(kod);
    if (!rapor) return respond.json(res, 404, { gecerli: false });
    respond.json(res, 200, {
      gecerli: true,
      arketip: rapor.arketip,
      motorSurumu: rapor.motorSurumu,
      olusturulduAt: rapor.olusturulduAt
    });
  });
};

function ortalama(a) { return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0; }
