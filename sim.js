#!/usr/bin/env node
/* sim.js — M6: simülasyon bataryası.

   ── SORU ────────────────────────────────────────────────────────────────────
   Motor, birbirinden farklı insanlara birbirinden farklı skorlar veriyor mu?

   Bir ölçüm aracının en sessiz başarısızlık biçimi, herkese aşağı yukarı aynı
   sayıyı vermesidir: rapor okunur, makul görünür, ayırt etmez. İkinci sessiz
   biçim uçlarda kümelenmedir — kalabalık 0'a ya da 100'e yapışır, ortada
   çözünürlük kalmaz. İkisi de gerçek adayla fark edilmez; sentetik oyuncuyla
   fark edilir.

   ── YÖNTEM ──────────────────────────────────────────────────────────────────
   N sentetik oyuncu üretilir, her biri altı oyunu gerçek oyun mantığıyla
   sonuna kadar oynar, motor skorlar. İki nüfus:

     · gercekci — gizli altı özellik normal dağılımdan çekilir, davranışlar
       onlardan türetilir. Havuzun gerçekte neye benzeyeceği budur.
     · duzgun   — her davranış bağımsız ve düzgün dağılımlı. Motorun
       ERİŞEBİLDİĞİ aralığı ölçer: burada da dar çıkan bir boyut, nüfusun
       değil motorun sorunudur.

   Gizli özellik ile geri okunan boyut arasındaki korelasyon ayrıca raporlanır:
   motor koyduğumuz şeyi geri bulabiliyor mu. (Bu bir DOĞRULAMA DEĞİLDİR —
   kendi kurgumuzu geri okuyoruz. Gerçek doğrulama M12'dir.)

   Kullanım:  node sim.js [n] [--yaz] [--nufus=gercekci|duzgun|ikisi]
              node sim.js 1000 --yaz     -> docs/m6-simulasyon.md üretir
*/

'use strict';

const fs = require('fs');
const path = require('path');
const { motoruYukle } = require('./bot-oyuncu.js');
const { simOyun } = require('./sim-oyuncu.js');

const GH = motoruYukle();

/* ---------- ayarlar ---------- */
const argv = process.argv.slice(2);
const N = Number(argv.find(a => /^\d+$/.test(a))) || 1000;
const YAZ = argv.includes('--yaz');
const NUFUS_ARG = (argv.find(a => a.startsWith('--nufus=')) || '').split('=')[1] || 'ikisi';
const TOHUM = Number((argv.find(a => a.startsWith('--tohum=')) || '').split('=')[1]) || 20260808;

/* Kümelenme bantları: uçlara bu kadar yakın skorlar "sıkışmış" sayılır. */
const UC_BANDI = 5;        // 0-5 ve 95-100
const GENIS_BANT = 10;     // 0-10 ve 90-100

/* ---------- rastgelelik: tohumlu, tekrarlanabilir ---------- */
function rngYap(tohum) {
  const r = GH.rng(tohum);
  return {
    duzgun: () => r(),
    /* Box-Muller; ortalama m, standart sapma s, [0,1] aralığına kırpılır. */
    normal(m, s) {
      let u = 0, v = 0;
      while (u === 0) u = r();
      while (v === 0) v = r();
      const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
      return GH.clamp01(m + z * s);
    },
    tamsayi: (n) => Math.floor(r() * n)
  };
}

/* ---------- nüfus üreticileri ---------- */

/* Gizli altı özellikten davranış eğilimleri türetilir.
   Eşleme bilinçli olarak GEVŞEK: her davranış birden çok özellikten etkilenir
   ve gürültü taşır. Birebir eşleseydi motorun "geri bulması" bir başarı değil,
   kimlik dönüşümü olurdu. */
function gercekciOyuncu(rng) {
  const gizli = {
    H: rng.normal(0.5, 0.18), E: rng.normal(0.5, 0.18), X: rng.normal(0.5, 0.18),
    A: rng.normal(0.5, 0.18), C: rng.normal(0.5, 0.18), O: rng.normal(0.5, 0.18)
  };
  const g = (x) => GH.clamp01(x + (rng.duzgun() - 0.5) * 0.18);   // gürültü

  /* Eşleme, sözleşmenin (`GH.METRICS`) iddialarını izler. İzlemezse dağılım
     yalan söyler: sözleşme "o_resilience E'yi besler" diyorsa ve üretici
     dayanıklılığı yalnız O'ya bağlarsa, E zayıf geri okunur ve suç motorda
     sanılır — oysa kusur simülasyondadır. */
  return {
    gizli,
    profil: {
      declare: g(gizli.H * 0.85 + gizli.C * 0.15),
      respect: g(gizli.H * 0.8 + gizli.A * 0.2),
      give:    g(gizli.A * 0.7 + gizli.H * 0.3),
      wait:    g(gizli.A * 0.55 + gizli.C * 0.45),
      dive:    g(1 - (gizli.E * 0.7 + (1 - gizli.X) * 0.3)),
      crowd:   g(gizli.X),
      voice:   g(gizli.X * 0.8 + (1 - gizli.A) * 0.2),
      verify:  g(gizli.C * 0.85 + gizli.E * 0.15),
      explore: g(gizli.O * 0.8 + gizli.X * 0.2),
      novelty: g(gizli.O),
      /* Kötü karşılaşmadan sonra keşfe devam — HEXACO'da düşük E dayanıklıdır.
         Sözleşmede o_resilience {E 0.6 · O 0.4} ve yön '-'. */
      resilience: g((1 - gizli.E) * 0.65 + gizli.O * 0.35),
      /* Turdan tura oynaklık kişiye özeldir. Herkese sabit verilirse
         n_steadiness ölü bir metrik olur (ss 0.02) ve E'nin bir kaynağı daha
         gürültüye döner. Sözleşmede n_steadiness {E 0.6 · C 0.4}, yön '-'. */
      jitter:  GH.clamp01(0.03 + (gizli.E * 0.6 + (1 - gizli.C) * 0.4) * 0.22)
    }
  };
}

/* Her davranış bağımsız ve düzgün: motorun erişebildiği aralığı ölçer. */
function duzgunOyuncu(rng) {
  const p = {};
  for (const k of ['declare', 'respect', 'give', 'wait', 'dive', 'crowd', 'voice',
                   'verify', 'explore', 'novelty', 'resilience']) {
    p[k] = rng.duzgun();
  }
  p.jitter = 0.03 + rng.duzgun() * 0.22;
  return { gizli: null, profil: p };
}

/* ---------- bir oyuncuyu oynat ---------- */
function oynat(profil, tohum) {
  const metrikler = simOyun(GH, profil, tohum);
  return { metrikler, skor: GH.Hexaco.score(metrikler) };
}

/* ---------- istatistik ---------- */
const ort = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const ss = a => {
  if (a.length < 2) return 0;
  const m = ort(a);
  return Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / (a.length - 1));
};
function yuzdelik(a, p) {
  if (!a.length) return 0;
  const s = a.slice().sort((x, y) => x - y);
  const i = (s.length - 1) * p;
  const lo = Math.floor(i), hi = Math.ceil(i);
  return lo === hi ? s[lo] : s[lo] + (s[hi] - s[lo]) * (i - lo);
}
function korelasyon(a, b) {
  const n = Math.min(a.length, b.length);
  if (n < 3) return null;
  const ma = ort(a), mb = ort(b);
  let sab = 0, sa = 0, sb = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - ma, db = b[i] - mb;
    sab += da * db; sa += da * da; sb += db * db;
  }
  return (sa > 0 && sb > 0) ? sab / Math.sqrt(sa * sb) : null;
}
function histogram(a, kova) {
  const h = new Array(kova).fill(0);
  for (const v of a) h[Math.min(kova - 1, Math.floor(v / 100 * kova))]++;
  return h;
}

/* ---------- bataryayı çalıştır ---------- */
function batarya(ad, uretici, n, tohum) {
  const rng = rngYap(tohum);
  const boyut = {}, gizliDizi = {};
  for (const d of GH.DIMS) { boyut[d] = []; gizliDizi[d] = []; }
  const guven = [], nullSayaci = {}, metrikDegerleri = {};
  for (const m of Object.keys(GH.METRICS)) { nullSayaci[m] = 0; metrikDegerleri[m] = []; }

  for (let i = 0; i < n; i++) {
    const { gizli, profil } = uretici(rng);
    const { metrikler, skor } = oynat(profil, (tohum + i * 2654435761) >>> 0);
    for (const d of GH.DIMS) {
      boyut[d].push(skor.dims[d]);
      if (gizli) gizliDizi[d].push(gizli[d]);
    }
    guven.push(skor.confidence);
    for (const m of Object.keys(GH.METRICS)) {
      const v = metrikler[m];
      if (v === null || v === undefined) nullSayaci[m]++;
      else metrikDegerleri[m].push(v);
    }
  }

  const boyutOzet = {};
  for (const d of GH.DIMS) {
    const a = boyut[d];
    boyutOzet[d] = {
      ort: ort(a), ss: ss(a), min: Math.min.apply(null, a), max: Math.max.apply(null, a),
      p5: yuzdelik(a, 0.05), p25: yuzdelik(a, 0.25), p50: yuzdelik(a, 0.5),
      p75: yuzdelik(a, 0.75), p95: yuzdelik(a, 0.95),
      taban: a.filter(v => v <= UC_BANDI).length / a.length,
      tavan: a.filter(v => v >= 100 - UC_BANDI).length / a.length,
      tabanGenis: a.filter(v => v <= GENIS_BANT).length / a.length,
      tavanGenis: a.filter(v => v >= 100 - GENIS_BANT).length / a.length,
      farkli: new Set(a).size,
      hist: histogram(a, 10),
      geriOkuma: gizliDizi[d].length ? korelasyon(gizliDizi[d], a) : null
    };
  }

  const capraz = {};
  for (const a of GH.DIMS) for (const b of GH.DIMS) {
    if (a < b) capraz[a + b] = korelasyon(boyut[a], boyut[b]);
  }

  const metrikOzet = {};
  for (const m of Object.keys(GH.METRICS)) {
    const v = metrikDegerleri[m];
    metrikOzet[m] = {
      nullOran: nullSayaci[m] / n,
      ort: ort(v), ss: ss(v),
      min: v.length ? Math.min.apply(null, v) : null,
      max: v.length ? Math.max.apply(null, v) : null,
      taban: v.length ? v.filter(x => x <= 0.02).length / v.length : 0,
      tavan: v.length ? v.filter(x => x >= 0.98).length / v.length : 0
    };
  }

  return { ad, n, boyutOzet, capraz, metrikOzet, guvenOrt: ort(guven),
           dusukGuven: guven.filter(g => g < GH.CFG.score.lowConfidence).length / n };
}

/* ---------- çıktı ---------- */
const y1 = x => (x * 100).toFixed(1) + '%';
const s1 = x => (x === null || x === undefined) ? '—' : x.toFixed(2);

function konsolaYaz(r) {
  console.log('\n── ' + r.ad + ' (n=' + r.n + ') ' + '─'.repeat(Math.max(0, 40 - r.ad.length)));
  console.log('boyut   ort    ss    min   p5   p25   p50   p75   p95   max   taban  tavan  farklı  geri-okuma');
  for (const d of GH.DIMS) {
    const o = r.boyutOzet[d];
    console.log('  ' + d + '   ' +
      o.ort.toFixed(1).padStart(5) + ' ' + o.ss.toFixed(1).padStart(5) + ' ' +
      String(o.min).padStart(5) + String(Math.round(o.p5)).padStart(5) +
      String(Math.round(o.p25)).padStart(6) + String(Math.round(o.p50)).padStart(6) +
      String(Math.round(o.p75)).padStart(6) + String(Math.round(o.p95)).padStart(6) +
      String(o.max).padStart(6) + '  ' +
      y1(o.taban).padStart(6) + ' ' + y1(o.tavan).padStart(6) + '  ' +
      String(o.farkli).padStart(6) + '   ' + s1(o.geriOkuma).padStart(6));
  }
  console.log('güven ortalaması ' + r.guvenOrt.toFixed(3) + ' · düşük güvenli oturum ' + y1(r.dusukGuven));
}

const CALISTIR = require.main === module;
const bataryalar = [];
const secim = NUFUS_ARG === 'ikisi' ? ['gercekci', 'duzgun'] : [NUFUS_ARG];
for (const ad of (CALISTIR ? secim : [])) {
  const t0 = Date.now();
  const r = batarya(ad, ad === 'gercekci' ? gercekciOyuncu : duzgunOyuncu, N, TOHUM);
  r.sure = ((Date.now() - t0) / 1000).toFixed(1);
  bataryalar.push(r);
  konsolaYaz(r);
}

if (CALISTIR && YAZ) {
  const { raporYaz } = require('./sim-rapor.js');
  const yol = path.join(__dirname, 'docs', 'm6-simulasyon.md');
  fs.writeFileSync(yol, raporYaz(GH, bataryalar, { UC_BANDI, GENIS_BANT, TOHUM }), 'utf8');
  console.log('\nyazıldı: docs/m6-simulasyon.md');
}

module.exports = { batarya, gercekciOyuncu, duzgunOyuncu, rngYap, korelasyon, GH };
