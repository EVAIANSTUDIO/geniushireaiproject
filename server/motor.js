/* server/motor.js — ölçüm motorunu SUNUCUDA, ön yüzle AYNI DOSYADAN yükler.
   Node kararının tek gerçek ödülü budur: `src/40-hexaco.js` iki kez yazılmaz.
   Tarayıcıda ne hesaplanıyorsa sunucuda da o hesaplanır — sürüklenme imkânsız.

   Yükleme yalıtılmış bir bağlamda yapılır: dosyalar tarayıcı için yazılmış
   global betiklerdir, sunucu sürecinin globaline sızmamalıdır. */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('node:vm');

const SRC = path.join(__dirname, '..', 'src');

/* Arayüz akışı (`95-app.js`) DIŞINDA `src/` içindeki her şey yüklenir.

   Önce yalnız `20-core` + `40-hexaco` yükleniyordu; kalibrasyon 35'e taşınınca
   liste eskidi ve sunucu sessizce kalibrasyonsuz skorladı. Elle tutulan liste
   bir daha eskimesin diye kural tersine çevrildi: **hepsi yüklenir.**

   Oyun dosyaları yalnızca kendilerini kaydeder (`GH.addGame`); çizim ve girdi
   ancak çağrılırsa çalışır, DOM istemezler. Karşılığında sunucu, dikkat
   denetimi için oyunların tasarlanan sürelerini de görebiliyor. */
const HARIC = ['95-app.js'];

let cache = null;

function load() {
  if (cache) return cache;

  const ctx = vm.createContext({
    console, setTimeout: () => 0, clearTimeout: () => {},
    performance: { now: () => Date.now() }
  });
  const dosyalar = fs.readdirSync(SRC)
    .filter(f => f.endsWith('.js') && HARIC.indexOf(f) < 0)
    .sort();
  for (const f of dosyalar) {
    const p = path.join(SRC, f);
    vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: p });
  }

  const GH = ctx.GH;
  if (!GH || !GH.METRICS || !GH.Hexaco) {
    throw new Error('motor yüklenemedi: src/ dosyaları beklenen GH ad alanını kurmadı');
  }
  /* Kalibrasyon olmadan skorlama sessizce yanlış çalışır (ya da patlar).
     Eksikse burada, açılışta, net bir hatayla durur. */
  if (!GH.KAL || !GH.CFG || !GH.CFG.score || !GH.CFG.score.merkez) {
    throw new Error('motor yüklenemedi: kalibrasyon (GH.KAL) yok');
  }
  if (!GH.Dikkat) throw new Error('motor yüklenemedi: dikkat denetimi (GH.Dikkat) yok');

  cache = {
    GH: GH,
    surum: GH.CFG.engineVersion,
    boyutlar: GH.DIMS.slice(),
    metrikAdlari: Object.keys(GH.METRICS),
    metrikler: GH.METRICS,
    skorla: (m) => GH.Hexaco.score(m)
  };
  return cache;
}

module.exports = {
  get GH() { return load().GH; },
  /* M9: oturum güvenilir bir ölçüm üretti mi. Sunucu bunu KENDİSİ hesaplar —
     istemcinin "ben dikkatliydim" demesine güvenilmez. */
  dikkat: (metrikler, oyunlar) => load().GH.Dikkat.degerlendir(metrikler, oyunlar),
  /* M10: aynı boyutu ölçen farklı oyunlar birbiriyle uyuşuyor mu. */
  tutarlilik: (metrikler) => load().GH.Hexaco.tutarlilik(metrikler),
  get surum() { return load().surum; },
  get boyutlar() { return load().boyutlar; },
  get metrikAdlari() { return load().metrikAdlari; },
  metrikVarMi: (ad) => Object.prototype.hasOwnProperty.call(load().metrikler, ad),
  skorla: (m) => load().skorla(m),
  yenidenYukle() { cache = null; return load(); }
};
