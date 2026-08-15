#!/usr/bin/env node
/* kal-test.js — M7: kalibrasyon hedefleri tutuyor mu.

   `sim-test.js` bataryanın ÇALIŞTIĞINI denetler; bu test dağılımın MAKUL
   olduğunu. İkisi ayrı sorular: batarya bozulmadan da kalibrasyon kayabilir
   (bir metriğin normalizasyonu değişir, bir boyut sıkışır) ve bunu kimse fark
   etmez — rapor okunur, makul görünür, ayırt etmez.

   Tohum sabit: test kararlıdır, "bazen geçer" diye bir şey yok. */

'use strict';

const { motoruYukle } = require('./bot-oyuncu.js');
const { batarya, gercekciOyuncu, duzgunOyuncu } = require('./sim.js');

const N = 400;
const TOHUM = 20260808;

/* ── HEDEFLER ────────────────────────────────────────────────────────────────
   Neden bu sayılar:
   · ort 45-55  — ölçek merkezde otursun; kayması bir boyutun sistematik olarak
                  yüksek/düşük okunduğu anlamına gelir
   · ss ≥ 12    — 100 puanlık ölçekte anlamlı ayrım için asgari yayılım
   · uç ≤ %5    — tavana/tabana yapışan kişiler birbirinden ayırt edilemez
   · p95−p5 ≥ 35— nüfusun %90'ı en az bu kadar geniş bir aralığa yayılmalı
   · çözünürlük — kişi sayısının en az %10'u kadar farklı değer
   · erişim ≥ 65— düzgün nüfusta motorun fiilen kullanabildiği puan aralığı
   · geri okuma ≥ 0.30 — kurguya konan özelliği geri bulabilme (aşağıdaki nota bak)
   ─────────────────────────────────────────────────────────────────────────── */
const HEDEF = {
  ortAlt: 45, ortUst: 55,
  ssEnAz: 12,
  ucEnFazla: 0.05,
  aralikEnAz: 35,
  cozunurlukOran: 0.10,
  erisimEnAz: 65,
  geriOkumaEnAz: 0.30
};

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } }

const GH = motoruYukle();
const K = GH.CFG.score;

console.log('\nM7 — kalibrasyon hedefleri (n=' + N + ', tohum ' + TOHUM + ')');

/* ---------- 1. sabitler tek yerde mi ---------- */
console.log('\n1) Kalibrasyon tek kaynakta');
ok(!!GH.KAL, 'GH.KAL yok — kalibrasyon dosyası yüklenmemiş');
ok(GH.CFG.score === GH.KAL.score, 'motor GH.KAL.score kullanmıyor');
for (const d of GH.DIMS) {
  ok(K.merkez && typeof K.merkez[d] === 'number', d + ': merkez tanımlı değil');
  ok(K.boyutKazanci && typeof K.boyutKazanci[d] === 'number', d + ': boyut kazancı tanımlı değil');
}
for (const oyun of GH.GAMES_ORDER) {
  ok(!!GH.KAL[oyun], oyun + ': kalibrasyon bloğu yok');
}
/* Oyun dosyaları kendi normalizasyon sabitlerini tutmamalı. */
ok(GH.Host.games.kalabalik.cfg.crowdGain === GH.KAL.kalabalik.crowdGain,
   'kalabalik kendi crowdGain değerini tutuyor — kalibrasyon iki yerde');
ok(GH.Host.games.sira.cfg.hasteFactor === GH.KAL.sira.hasteFactor,
   'sira kendi hasteFactor değerini tutuyor — kalibrasyon iki yerde');

/* ---------- 2. gerçekçi nüfus dağılımı ---------- */
console.log('\n2) Gerçekçi nüfus');
const r = batarya('gercekci', gercekciOyuncu, N, TOHUM);
console.log('boyut   ort    ss    p5-p95   uç      farklı  geri-okuma');
for (const d of GH.DIMS) {
  const o = r.boyutOzet[d];
  const uc = o.taban + o.tavan;
  console.log('  ' + d + '   ' + o.ort.toFixed(1).padStart(5) + ' ' + o.ss.toFixed(1).padStart(5) +
    '   ' + (Math.round(o.p5) + '-' + Math.round(o.p95)).padStart(7) +
    '  ' + (uc * 100).toFixed(1).padStart(5) + '%  ' + String(o.farkli).padStart(5) +
    '   ' + (o.geriOkuma === null ? '—' : o.geriOkuma.toFixed(2)).padStart(6));

  ok(o.ort >= HEDEF.ortAlt && o.ort <= HEDEF.ortUst,
     d + ': ortalama merkezde değil (' + o.ort.toFixed(1) + ')');
  ok(o.ss >= HEDEF.ssEnAz, d + ': yayılım dar (ss ' + o.ss.toFixed(1) + ')');
  ok(uc <= HEDEF.ucEnFazla,
     d + ': uçlarda kümelenme (' + (uc * 100).toFixed(1) + '%) — bu kişiler ayırt edilemiyor');
  ok(o.p95 - o.p5 >= HEDEF.aralikEnAz,
     d + ': nüfusun %90\'ı ' + Math.round(o.p95 - o.p5) + ' puana sıkışıyor');
  ok(o.farkli >= N * HEDEF.cozunurlukOran,
     d + ': düşük çözünürlük (' + o.farkli + ' farklı değer / ' + N + ' kişi)');
  ok(o.geriOkuma !== null && o.geriOkuma >= HEDEF.geriOkumaEnAz,
     d + ': kurguya konan özellik geri okunamıyor (r = ' + (o.geriOkuma || 0).toFixed(2) + ')');
}

/* ---------- 3. erişilebilir aralık ---------- */
console.log('\n3) Erişilebilir aralık (düzgün nüfus)');
const d2 = batarya('duzgun', duzgunOyuncu, N, TOHUM);
for (const d of GH.DIMS) {
  const o = d2.boyutOzet[d];
  const genislik = o.max - o.min;
  console.log('  ' + d + '   ' + String(o.min).padStart(3) + '–' + String(o.max).padStart(3) +
    '   ' + String(genislik).padStart(3) + ' puan');
  ok(genislik >= HEDEF.erisimEnAz,
     d + ': motor yalnızca ' + genislik + ' puanlık aralığı kullanıyor — rapor olmayan bir ölçekle konuşuyor');
}

/* ---------- 4. boyutlar ayrışıyor mu ---------- */
console.log('\n4) Boyutlar birbirinden ayrı');
for (const [cift, v] of Object.entries(r.capraz)) {
  ok(v === null || Math.abs(v) < 0.75,
     cift[0] + '–' + cift[1] + ': çok yüksek korelasyon (r = ' + (v || 0).toFixed(2) + ') — aynı şeyi ölçüyor olabilirler');
}

console.log('\n' + (fails ? '✗ kal-test: ' + fails + '/' + checks + ' kontrol başarısız'
                          : '✓ kal-test: ' + checks + ' kontrol, hepsi geçti'));
process.exit(fails ? 1 : 0);
