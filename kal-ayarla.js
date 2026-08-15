#!/usr/bin/env node
/* kal-ayarla.js — M7: kalibrasyon sabitlerini sentetik dağılımdan TÜRETİR.

   Ne yapar: bataryayı koşar, her boyutun HAM ortalamasını ve ham standart
   sapmasını ölçer, sonra `merkez` ve `boyutKazanci` için önerilen değerleri
   yazar. Değerleri kendisi YAZMAZ — `src/35-kalibrasyon.js` elle güncellenir.

   Neden elle: kalibrasyon sabiti ürünün en sessiz kararıdır. Otomatik
   yazılırsa kimse bakmaz; gözden geçirilmeden değişir ve neden değiştiği
   kaybolur.

   Kullanım: node kal-ayarla.js [n]
*/

'use strict';

const { motoruYukle } = require('./bot-oyuncu.js');
const { simOyun } = require('./sim-oyuncu.js');
const { gercekciOyuncu, rngYap } = require('./sim.js');

const GH = motoruYukle();
const N = Number(process.argv[2]) || 800;
const TOHUM = 20260808;

/* Hedef yayılım: 0-1 ölçeğinde standart sapma. 0.15 -> skorda ~15 puan;
   0 ve 100'e 3+ standart sapma uzaklık kalır, yani uçlarda kümelenme olmaz. */
const HEDEF_SS = 0.15;

const rng = rngYap(TOHUM);
const ham = {};
for (const d of GH.DIMS) ham[d] = [];

for (let i = 0; i < N; i++) {
  const { profil } = gercekciOyuncu(rng);
  const m = simOyun(GH, profil, (TOHUM + i * 2654435761) >>> 0);
  const sk = GH.Hexaco.score(m);
  for (const d of GH.DIMS) ham[d].push(sk.raw[d]);
}

const ort = a => a.reduce((x, y) => x + y, 0) / a.length;
const ss = a => { const m = ort(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / (a.length - 1)); };

console.log('\nM7 — ham dağılımdan türetilen kalibrasyon (n=' + N + ', tohum ' + TOHUM + ')\n');
console.log('boyut   ham ort   ham ss   -> merkez   boyutKazanci');
const merkez = {}, kazanc = {};
for (const d of GH.DIMS) {
  const m = ort(ham[d]), s = ss(ham[d]);
  merkez[d] = Number(m.toFixed(3));
  kazanc[d] = Number(Math.min(6, HEDEF_SS / Math.max(s, 0.005)).toFixed(2));
  console.log('  ' + d + '    ' + m.toFixed(3).padStart(6) + '   ' + s.toFixed(3).padStart(6) +
    '      ' + merkez[d].toFixed(3).padStart(6) + '        ' + kazanc[d].toFixed(2).padStart(5));
}

console.log('\nsrc/35-kalibrasyon.js içine (score bloğuna):\n');
console.log('    merkez: { ' + GH.DIMS.map(d => d + ': ' + merkez[d].toFixed(3)).join(', ') + ' },');
console.log('    boyutKazanci: { ' + GH.DIMS.map(d => d + ': ' + kazanc[d].toFixed(2)).join(', ') + ' },');
console.log('');
