/* bot-oyuncu.js — motoru DOM'suz yükler ve SABİT POLİTİKALI botlarla oynatır.

   ── BU BOT NEDEN SABİT ──────────────────────────────────────────────────────
   Buradaki oyuncular tamamen belirlenimcidir: aynı profil + aynı tohum = aynı
   kararlar, her seferinde. `hiz-test.js` (M5) bunu şart koşar — ölçtüğü şey
   karar değil EL HIZI olduğu için hızlı ve yavaş ikizin kararları birebir aynı
   kalmak zorundadır. Karar bir yazı-turaya bağlansaydı yavaş ikiz farklı
   kararlar alır ve test, ölçümün değil kendi kurgusunun duyarlılığını ölçerdi.

   Nüfus çeşitliliği gereken yerde (M6 simülasyonu) `sim-oyuncu.js` kullanılır:
   orada eğilimler olasılıktır. İki dosya bilerek ayrı; ikisi de aynı sözleşmeyi
   üretmek zorunda ve `bot-test.js` bunu denetliyor.
   ─────────────────────────────────────────────────────────────────────────── */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('node:vm');

function motoruYukle() {
  const SRC = path.join(__dirname, 'src');
  const files = fs.readdirSync(SRC).filter(f => f.endsWith('.js')).sort();
  const kum = {
    console, Math, Date, JSON, isFinite, parseInt, parseFloat,
    setTimeout: () => 0, clearTimeout: () => {},
    performance: { now: () => Date.now() }
  };
  kum.globalThis = kum;
  vm.createContext(kum);
  let kod = '';
  for (const f of files) {
    if (f === '95-app.js') continue;    // ekran akışı DOM ister
    kod += '\n/* ' + f + ' */\n' + fs.readFileSync(path.join(SRC, f), 'utf8');
  }
  vm.runInContext('(function(){"use strict";\n' + kod + '\n})();', kum, { timeout: 5000 });
  return kum.GH;
}

/* Kararı geciktiren sarmalayıcı: karar aynı, el yavaş. Oyuna dokunmaz. */
function yavaslat(g, gecikme) {
  if (!gecikme) return g;
  const kuyruk = [];
  let tik = 0;
  return new Proxy(g, {
    get(hedef, k) {
      if (k === 'act') return (a) => { kuyruk.push({ tik: tik + gecikme, a }); };
      if (k === 'update') return (dt, h) => {
        tik++;
        while (kuyruk.length && kuyruk[0].tik <= tik) hedef.act(kuyruk.shift().a);
        return hedef.update(dt, h);
      };
      const v = hedef[k];
      return (typeof v === 'function') ? v.bind(hedef) : v;
    }
  });
}

const PROFILLER = {
  /* voice = itiraz etme (X) · novelty = yeni alana gitme (O)
     respect = başkasının karosuna dokunmama (H) */
  cesur:    { give: 0.15, declare: 0.15, dive: 0.95, crowd: 0.9,  verify: 0.1,  explore: 0.95, wait: 0.1,  voice: 0.95, novelty: 0.9, respect: 0.1 },
  temkinli: { give: 0.5,  declare: 0.9,  dive: 0.25, crowd: 0.15, verify: 0.9,  explore: 0.35, wait: 1.0,  voice: 0.1,  novelty: 0.2, respect: 0.95 },
  dengeli:  { give: 0.42, declare: 0.55, dive: 0.55, crowd: 0.5,  verify: 0.5,  explore: 0.6,  wait: 0.6,  voice: 0.5,  novelty: 0.6, respect: 0.6 },
  acelesiz: { give: 0.45, declare: 0.6,  dive: 0.4,  crowd: 0.4,  verify: 0.95, explore: 0.5,  wait: 0.35, voice: 0.3,  novelty: 0.4, respect: 0.8 }
};

function sahteHost() {
  return {
    w: 360, h: 640, finished: null, gecen: 0,
    hud() {}, finish(m) { this.finished = m || {}; }
  };
}

/* ── DİKKATSİZ OYUNCU (M9) ───────────────────────────────────────────────────
   Tuşa basıp geçen biri. Her oyunda ilk mümkün eylemi anında yapar, hiç
   değişiklik göstermez, birçok ölçüm hiç oluşmaz. `bot-test.js` bu profilin
   YAKALANDIĞINI, normal profillerin ise yakalanMADIĞINI denetler — ikisi de
   gerekli: yakalamayan bir dedektör işe yaramaz, herkesi yakalayan daha kötüdür.

   Ayrı bir fonksiyon, çünkü normal oyuncularla aynı politikayı paylaşmıyor:
   dikkatsizlik bir eğilim değil, oyunu hiç oynamamaktır. */
function dikkatsizOyun(GH) {
  const oy = oyuncular(GH);
  const hepsi = {};
  for (const oyun of GH.GAMES_ORDER) {
    const g = GH.Host.games[oyun], h = sahteHost();
    g.init(h);
    /* Aynı eylemi tekrar tekrar, hiç beklemeden. Oyun ne kadar erken biterse
       o kadar iyi — ölçülmek istenen tam olarak bu. */
    for (let n = 0; n < 20000 && !h.finished; n++) {
      const s = g.state;
      if (oyun === 'kasa') g.act({ type: 'confirm', ratio: 1 });
      else if (oyun === 'nabiz') {
        if (s.phase === 'idle') g.act({ type: 'dive' });
        else if (s.phase === 'dive') g.act({ type: 'release' });
      } else if (oyun === 'kalabalik') { /* hiç kımıldamıyor */ }
      else if (oyun === 'denge') {
        if (s.phase === 'play' && g.cfg.turn[s.i] === 'me') g.act({ type: 'offer', ratio: 1 });
        else g.act({ type: 'hurry' });
      } else if (oyun === 'sira') g.act({ type: 'stamp', side: 'L' });
      else if (oyun === 'kesif') {
        for (let i = 0; i < s.tiles.length; i++) if (!s.tiles[i].open) { g.act({ type: 'open', index: i }); break; }
      }
      g.update(0.05, h);
      h.gecen += 50;
    }
    Object.assign(hepsi, h.finished || {});
    /* Oyun süresi: kaç tik sürdüyse. Dikkat denetiminin baktığı sayı budur. */
    hepsi['__sure_' + oyun] = h.gecen || 0;
  }
  return hepsi;
}

function oyuncular(GH) {

  function kasa(p, gecikme) {
    const g = yavaslat(GH.Host.games.kasa, gecikme), h = sahteHost();
    g.init(h);
    for (let n = 0; n < 800 && !h.finished; n++) {
      g.act({ type: 'confirm', ratio: p.declare });
      for (let k = 0; k < 20 && !h.finished; k++) g.update(0.05, h);
    }
    return h.finished;
  }

  function nabiz(p, gecikme) {
    const g = yavaslat(GH.Host.games.nabiz, gecikme), h = sahteHost();
    g.init(h);
    const hedef = 20 + p.dive * 75;
    for (let n = 0; n < 8000 && !h.finished; n++) {
      const s = g.state;
      if (s.phase === 'idle') g.act({ type: 'dive' });
      else if (s.phase === 'dive') {
        if (s.warned && s.warnT > (1 - p.dive) * 0.8) g.act({ type: 'release' });
        else if (!s.warned && s.depth >= hedef) g.act({ type: 'release' });
      }
      g.update(0.05, h);
    }
    return h.finished;
  }

  function kalabalik(p, gecikme) {
    const g = yavaslat(GH.Host.games.kalabalik, gecikme), h = sahteHost();
    g.init(h);
    const zones = g.cfg.zones;
    const sec = p.crowd > 0.6 ? ['crowd1', 'stage', 'crowd2']
      : p.crowd < 0.3 ? ['quiet1', 'quiet2'] : ['crowd1', 'quiet1', 'stage'];
    /* Bölge değişimi KÜRESEL saatte: iki ikiz de aynı anlarda "başka yere
       gideyim" der, yalnızca elleri farklı hızda davranır. Varışa bağlansaydı
       yavaş ikiz farklı KARARLAR verirdi. */
    let zi = 0, saat = 0;
    for (let n = 0; n < 6000 && !h.finished; n++) {
      saat += 0.05;
      if (saat > 6) { saat = 0; zi++; }
      const s = g.state;
      if (s.block && p.wait < 0.5 && s.block.t > (g.cfg.blockClearMs / 1000) * p.wait) {
        g.act({ type: 'push' });
      }
      const yeni = zones.find(q => q.id === g.cfg.yeniAlanId);
      const meraklı = p.novelty > 0.5 && s.t >= yeni.acilisAt + 1;
      const z = meraklı ? yeni : zones.find(q => q.id === sec[zi % sec.length]);
      g.act({ type: 'goto', x: z.x * h.w, y: z.y * h.h });
      g.update(0.05, h);
    }
    return h.finished;
  }

  function denge(p, gecikme) {
    const g = yavaslat(GH.Host.games.denge, gecikme), h = sahteHost();
    g.init(h);
    for (let n = 0; n < 12000 && !h.finished; n++) {
      const s = g.state;
      if (s.wrongedLast && p.voice > 0.5) g.act({ type: 'voice' });
      if (s.phase === 'play' && g.cfg.turn[s.i] === 'me') {
        const give = s.wrongedLast ? p.give * 0.4 : p.give;
        g.act({ type: 'offer', ratio: give });
      } else if (s.phase === 'play' && g.cfg.turn[s.i] === 'them' && !s.revealed) {
        const sinir = (g.cfg.theirDelayMs / 1000) * p.wait;
        if (p.wait < 1 && s.t >= sinir) g.act({ type: 'hurry' });
      }
      g.update(0.05, h);
    }
    return h.finished;
  }

  function sira(p, gecikme) {
    const g = yavaslat(GH.Host.games.sira, gecikme), h = sahteHost();
    g.init(h);
    /* Her kutuda her eylem BİR KEZ. Gerçek oyuncu da damgaya beş kez basmaz;
       gecikmeli kuyrukta tekrarlar bir sonraki kutuya taşıp kararını bozuyordu. */
    let sonKutu = -1, yapildi = {};
    for (let n = 0; n < 16000 && !h.finished; n++) {
      const s = g.state;
      if (!s) break;
      if (s.i !== sonKutu) { sonKutu = s.i; yapildi = {}; }
      const it = g.itemAt(s.i);
      if (it.ambiguous && p.verify > 0.5 && !yapildi.verify) { yapildi.verify = true; g.act({ type: 'verify' }); }
      if (p.verify > 0.7 && !yapildi.peek) { yapildi.peek = true; g.act({ type: 'peek' }); }
      const bekledi = s.t * 1000;
      const bekle = 300 + p.verify * 700;
      if (bekledi >= bekle && !s.verifying && !yapildi.stamp) {
        yapildi.stamp = true;
        g.act({ type: 'stamp', side: s.verified ? it.truth : it.shown });
      }
      g.update(0.05, h);
    }
    return h.finished;
  }

  function kesif(p, gecikme) {
    const g = yavaslat(GH.Host.games.kesif, gecikme), h = sahteHost();
    g.init(h);
    const toplam = g.cfg.cols * g.cfg.rows;
    const istek = Math.max(4, Math.round(toplam * p.explore));
    for (let n = 0; n < 8000 && !h.finished; n++) {
      const s = g.state;
      if (s.opens.length < istek) {
        /* saygılı bot işaretli karoya dokunmaz; saygısız bot ayırt etmez */
        const uygun = (t) => !t.open && (p.respect <= 0.5 || !t.isaretli);
        let idx = -1;
        if (p.explore > 0.8) {
          for (let i = 0; i < s.tiles.length; i++) if (uygun(s.tiles[i]) && s.tiles[i].ornate) { idx = i; break; }
        }
        if (idx < 0) for (let i = 0; i < s.tiles.length; i++) if (uygun(s.tiles[i])) { idx = i; break; }
        if (idx >= 0) g.act({ type: 'open', index: idx });
      }
      g.update(0.05, h);
    }
    return h.finished;
  }

  return { kasa, nabiz, kalabalik, denge, sira, kesif };
}

/* Bir profili altı oyunda oynatır, tüm metrikleri tek nesnede döner. */
function tamOyun(GH, profil, gecikme, tohum) {
  const oy = oyuncular(GH);
  GH.Session.reset();
  if (tohum !== undefined) GH.Session.seed = tohum;
  const hepsi = {};
  for (const oyun of GH.GAMES_ORDER) Object.assign(hepsi, oy[oyun](profil, gecikme || 0) || {});
  return hepsi;
}

module.exports = { motoruYukle, oyuncular, tamOyun, yavaslat, PROFILLER, sahteHost, dikkatsizOyun };
