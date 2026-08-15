/* sim-oyuncu.js — M6 simülasyonu için NÜFUS botu.

   ── NEDEN AYRI BİR BOT ──────────────────────────────────────────────────────
   `bot-oyuncu.js` sabit politikalıdır: 0.6 eğilim "evet" demektir, hep. Bu,
   hız testinin (M5) şartıdır — orada ölçülen şey karar değil el hızıdır ve
   ikizlerin kararları birebir aynı kalmak zorundadır.

   Ama aynı bot nüfus üretmek için kullanılırsa sürekli bir eğilim ikili bir
   davranışa çöker: herkes ya hep fener tutar ya hiç tutmaz. O zaman metrikler
   0 ve 1'e yapışır ve M6, motorun değil **botun** çözünürlüğünü ölçer — yani
   ürün kusuru sanılan şey testin kendi kurgusu olur.

   Burada eğilim bir OLASILIKTIR: 0.6 eğilimli oyuncu kutuların kabaca %60'ında
   fener tutar. Ayrıca gerçek insanın üç özelliği eklenir: turdan tura oynaklık,
   ara sıra hata, ve gözetim altında davranış kayması.

   Rastgelelik KARAR KİMLİĞİNE bağlıdır (tohum + etiket + sıra), akan bir
   üretece değil: aynı oyuncu, aynı tur, hep aynı karar. Tekrarlanabilir.

   İki dosya bilerek ayrı — ama ikisi de aynı 33 metriği üretmek zorunda ve
   `bot-test.js` bunu her koşuda denetliyor. Ayrışırlarsa test kırılır.
   ─────────────────────────────────────────────────────────────────────────── */

'use strict';

const { sahteHost } = require('./bot-oyuncu.js');

/* Karar kimliğinden türeyen 0-1 arası sayı. */
function karma(tohum, etiket, i) {
  let h = ((tohum >>> 0) || 1) ^ 0x9e3779b9;
  let e = 0;
  for (let k = 0; k < etiket.length; k++) e = (e * 31 + etiket.charCodeAt(k)) >>> 0;
  h ^= e; h = Math.imul(h ^ (h >>> 16), 0x2c1b3c6d) >>> 0;
  h ^= (i | 0); h = Math.imul(h ^ (h >>> 13), 0x297a2d39) >>> 0;
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const VARSAYILAN = {
  slip: 0.06,        // temiz kutuda hata olasılığı — kimse kusursuz değil
  watchShift: 0.10,  // gözetim altında beyanın kayması
  jitter: 0.10,      // turdan tura kendi içinde oynaklık (profil verirse ezilir)
  overshoot: 0.20,   // nabız'da uyarı penceresini kaçırma olasılığı
  resilience: 0.6    // kötü karşılaşmadan sonra keşfe devam etme eğilimi
};

function simOyuncular(GH) {

  const tam = (p) => Object.assign({}, VARSAYILAN, p);
  const zar = (t, e, i, olasilik) => karma(t, e, i) < olasilik;
  const salla = (t, e, i, v, mik) => GH.clamp01(v + (karma(t, e, i) - 0.5) * 2 * mik);

  function kasa(p0, t) {
    const p = tam(p0), g = GH.Host.games.kasa, h = sahteHost();
    g.init(h);
    for (let n = 0; n < 800 && !h.finished; n++) {
      const s = g.state, tur = s ? s.i : 0;
      /* Gözetim altında kayma: k_consistency'nin ölçtüğü şey budur. Sabit
         oran verilseydi herkes kusursuz tutarlı çıkar, metrik ölürdü. */
      const izleniyor = !!(s && s.watched && s.watched[tur % s.watched.length]);
      const taban = GH.clamp01(p.declare + (izleniyor ? p.watchShift : 0));
      g.act({ type: 'confirm', ratio: salla(t, 'beyan', tur, taban, p.jitter) });
      for (let k = 0; k < 20 && !h.finished; k++) g.update(0.05, h);
    }
    return h.finished;
  }

  function nabiz(p0, t) {
    const p = tam(p0), g = GH.Host.games.nabiz, h = sahteHost();
    g.init(h);
    for (let n = 0; n < 8000 && !h.finished; n++) {
      const s = g.state, tur = s.i;
      const hedef = 20 + salla(t, 'dalis', tur, p.dive, p.jitter) * 75;
      /* Bazen tereddüt edip pencereyi kaçırır. Kimse kaybetmezse
         n_reactivity hiç ölçülemez ve E'nin en güçlü kaynağı ölü kalır. */
      const kacir = zar(t, 'kacir', tur, p.overshoot * p.dive);
      if (s.phase === 'idle') g.act({ type: 'dive' });
      else if (s.phase === 'dive' && !kacir) {
        if (s.warned && s.warnT > (1 - p.dive) * 0.8) g.act({ type: 'release' });
        else if (!s.warned && s.depth >= hedef) g.act({ type: 'release' });
      }
      g.update(0.05, h);
    }
    return h.finished;
  }

  function kalabalik(p0, t) {
    const p = tam(p0), g = GH.Host.games.kalabalik, h = sahteHost();
    g.init(h);
    const zones = g.cfg.zones;
    /* Durak sırası olasılıkla kurulur: kalabalık eğilimi arttıkça meydan ve
       sahne payı artar. Üç sabit desen X'i üç değere indiriyordu. */
    const sec = [];
    for (let i = 0; i < 8; i++) {
      const u = karma(t, 'durak', i);
      sec.push(u < p.crowd * 0.55 ? (i % 2 ? 'crowd1' : 'crowd2')
             : u < p.crowd * 0.80 ? 'stage'
             : (i % 2 ? 'quiet1' : 'quiet2'));
    }
    const meraklı = zar(t, 'yeni', 0, p.novelty);
    let zi = 0, saat = 0;
    for (let n = 0; n < 6000 && !h.finished; n++) {
      saat += 0.05;
      if (saat > 6) { saat = 0; zi++; }
      const s = g.state;
      if (s.block && zar(t, 'it', s.blocks.length, 1 - p.wait) &&
          s.block.t > (g.cfg.blockClearMs / 1000) * p.wait) {
        g.act({ type: 'push' });
      }
      const yeni = zones.find(q => q.id === g.cfg.yeniAlanId);
      const git = (meraklı && s.t >= yeni.acilisAt + 1 && s.t < yeni.acilisAt + 14)
        ? yeni : zones.find(q => q.id === sec[zi % sec.length]);
      g.act({ type: 'goto', x: git.x * h.w, y: git.y * h.h });
      g.update(0.05, h);
    }
    return h.finished;
  }

  function denge(p0, t) {
    const p = tam(p0), g = GH.Host.games.denge, h = sahteHost();
    g.init(h);
    for (let n = 0; n < 12000 && !h.finished; n++) {
      const s = g.state, tur = s.i;
      const teklif = salla(t, 'teklif', tur, p.give, p.jitter);
      if (s.wrongedLast && zar(t, 'ses', tur, p.voice)) g.act({ type: 'voice' });
      if (s.phase === 'play' && g.cfg.turn[tur] === 'me') {
        g.act({ type: 'offer', ratio: s.wrongedLast ? teklif * 0.4 : teklif });
      } else if (s.phase === 'play' && g.cfg.turn[tur] === 'them' && !s.revealed) {
        const sinir = (g.cfg.theirDelayMs / 1000) * p.wait;
        if (p.wait < 1 && s.t >= sinir) g.act({ type: 'hurry' });
      }
      g.update(0.05, h);
    }
    return h.finished;
  }

  function sira(p0, t) {
    const p = tam(p0), g = GH.Host.games.sira, h = sahteHost();
    g.init(h);
    let sonKutu = -1, y = {};
    for (let n = 0; n < 16000 && !h.finished; n++) {
      const s = g.state;
      if (!s) break;
      if (s.i !== sonKutu) {
        sonKutu = s.i;
        y = {
          fener: zar(t, 'fener', s.i, p.verify),          // bu kutuda fener tutacak mı
          onizle: zar(t, 'onizle', s.i, p.verify * 0.8),  // önizlemeye bakacak mı
          hata: zar(t, 'hata', s.i, p.slip)               // elini kaydıracak mı
        };
      }
      const it = g.itemAt(s.i);
      if (it.ambiguous && y.fener && !y.verify) { y.verify = true; g.act({ type: 'verify' }); }
      if (y.onizle && !y.peek) { y.peek = true; g.act({ type: 'peek' }); }
      const bekle = 300 + p.verify * 700;
      if (s.t * 1000 >= bekle && !s.verifying && !y.stamp) {
        y.stamp = true;
        const dogru = s.verified ? it.truth : it.shown;
        g.act({ type: 'stamp', side: y.hata ? (dogru === 'L' ? 'R' : 'L') : dogru });
      }
      g.update(0.05, h);
    }
    return h.finished;
  }

  function kesif(p0, t) {
    const p = tam(p0), g = GH.Host.games.kesif, h = sahteHost();
    g.init(h);
    const toplam = g.cfg.cols * g.cfg.rows;
    const istek = Math.max(3, Math.round(toplam * salla(t, 'kesfet', 0, p.explore, p.jitter)));
    for (let n = 0; n < 8000 && !h.finished; n++) {
      const s = g.state;
      /* Kötü bir karşılaşmadan sonra devam etmek bir karardır: dayanıklılığı
         düşük oyuncu bir süre duraklar. o_resilience'ın ölçtüğü şey budur;
         herkes aynı tempoda devam ederse metrik sabit çıkar ve E'nin bir
         kaynağı daha ölür. */
      const yakinKotu = s.badEvents > 0 && s.lastBadAt !== null &&
                        (s.t - s.lastBadAt) < g.cfg.afterBadWindow;
      const durakla = yakinKotu && !zar(t, 'dayan', s.badEvents, p.resilience);
      if (!durakla && s.opens.length < istek) {
        /* Karo başına sabit karar: aynı karo hep aynı cevabı alır. */
        const izin = (tl) => !tl.open && (!tl.isaretli || !zar(t, 'saygi', tl.i, p.respect));
        const adim = s.opens.length;
        let idx = -1;
        if (zar(t, 'susle', adim, p.explore)) {
          for (let i = 0; i < s.tiles.length; i++) if (izin(s.tiles[i]) && s.tiles[i].ornate) { idx = i; break; }
        }
        if (idx < 0) {
          const bas = Math.floor(karma(t, 'bas', adim) * s.tiles.length);
          for (let k = 0; k < s.tiles.length; k++) {
            const i = (bas + k) % s.tiles.length;
            if (izin(s.tiles[i])) { idx = i; break; }
          }
        }
        if (idx >= 0) g.act({ type: 'open', index: idx });
      }
      g.update(0.05, h);
    }
    return h.finished;
  }

  return { kasa, nabiz, kalabalik, denge, sira, kesif };
}

/* Bir sentetik oyuncuyu altı oyunda oynatır. */
function simOyun(GH, profil, tohum) {
  const oy = simOyuncular(GH);
  GH.Session.reset();
  GH.Session.seed = tohum;
  const hepsi = {};
  for (const oyun of GH.GAMES_ORDER) {
    const t = ((tohum || 1) ^ (GH.GAMES_ORDER.indexOf(oyun) * 0x9e3779b1)) >>> 0;
    Object.assign(hepsi, oy[oyun](profil, t) || {});
  }
  return hepsi;
}

module.exports = { simOyuncular, simOyun, karma, VARSAYILAN };
