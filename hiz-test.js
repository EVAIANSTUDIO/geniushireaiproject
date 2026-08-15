#!/usr/bin/env node
/* hiz-test.js — M5: hızdan bağımsızlık denetimi.

   ── SORU ────────────────────────────────────────────────────────────────────
   Aynı kararları veren iki kişi, biri hızlı biri yavaş elle oynadığında aynı
   skoru alıyor mu? Almıyorsa o metrik kişiliği değil TEPKİ HIZINI ölçüyordur —
   ve tepki hızı yaşa, cihaza, bağlantıya ve motor beceriye bağlıdır. Bu,
   ürünün savunulabilirliğini doğrudan vuran bir yanlılık kaynağıdır.

   ── YÖNTEM ──────────────────────────────────────────────────────────────────
   Bot ikizleri: kararları BİREBİR aynı, elleri farklı. Yavaş ikizde her eylem
   sabit sayıda tik geciktirilir; aynı tohum kullanılır, başka hiçbir şey
   değişmez. Aradaki fark ne kadar büyükse metrik o kadar hıza duyarlıdır.

   Beklenen: her metrik için |hızlı − yavaş| <= SINIR. */

'use strict';

const { motoruYukle, tamOyun, PROFILLER } = require('./bot-oyuncu.js');

const SINIR = 0.05;          // 0-1 ölçeğinde kabul edilebilir sapma
const GECIKMELER = [4, 8, 14];  // tik (1 tik = 50 ms) -> 200 / 400 / 700 ms
const TOHUM = 987654321;

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } }

const GH = motoruYukle();
const ADLAR = Object.keys(GH.METRICS);

console.log('\nM5 — hızdan bağımsızlık denetimi');
console.log('sınır: ' + SINIR + ' · gecikmeler: ' + GECIKMELER.map(g => g * 50 + 'ms').join(', '));

/* profil -> metrik -> en büyük sapma */
const enBuyuk = {};
for (const ad of ADLAR) enBuyuk[ad] = { fark: 0, nerede: '' };

for (const pAd in PROFILLER) {
  const p = PROFILLER[pAd];
  const hizli = tamOyun(GH, p, 0, TOHUM);

  for (const g of GECIKMELER) {
    const yavas = tamOyun(GH, p, g, TOHUM);
    for (const ad of ADLAR) {
      const h = hizli[ad], y = yavas[ad];

      /* Biri null biri sayıysa bu da bir duyarlılıktır: yavaş oyuncuda ölçüm
         hiç oluşmuyor demektir ve o boyutun güveni sessizce düşer. */
      if ((h === null || h === undefined) !== (y === null || y === undefined)) {
        ok(false, ad + ': ' + pAd + '/' + (g * 50) + 'ms — birinde ölçüm oluştu, diğerinde oluşmadı');
        continue;
      }
      if (h === null || h === undefined) continue;

      const fark = Math.abs(h - y);
      if (fark > enBuyuk[ad].fark) {
        enBuyuk[ad] = { fark, nerede: pAd + '/' + (g * 50) + 'ms', h, y };
      }
    }
  }
}

console.log('\nmetrik           en büyük sapma   nerede');
const duyarli = [];
for (const ad of ADLAR) {
  const e = enBuyuk[ad];
  const gecti = e.fark <= SINIR;
  if (!gecti) duyarli.push(ad);
  console.log('  ' + (gecti ? '·' : '✗') + ' ' + ad.padEnd(16) +
    e.fark.toFixed(3).padStart(6) + '   ' + (e.nerede || '—') +
    (e.h !== undefined ? '  (' + e.h.toFixed(3) + ' -> ' + e.y.toFixed(3) + ')' : ''));
  ok(gecti, ad + ': hıza duyarlı, sapma ' + e.fark.toFixed(3) + ' @ ' + e.nerede);
}

/* Boyut skorları da kaymamalı — asıl rapora giren onlar. */
console.log('\nboyut skorları (0-100)');
for (const pAd in PROFILLER) {
  const p = PROFILLER[pAd];
  const h = GH.Hexaco.score(tamOyun(GH, p, 0, TOHUM)).dims;
  const y = GH.Hexaco.score(tamOyun(GH, p, GECIKMELER[GECIKMELER.length - 1], TOHUM)).dims;
  const farklar = GH.DIMS.map(d => Math.abs(h[d] - y[d]));
  const enb = Math.max.apply(null, farklar);
  console.log('  ' + (enb <= 5 ? '·' : '✗') + ' ' + pAd.padEnd(10) +
    GH.DIMS.map(d => d + (h[d] + '/' + y[d]).padStart(8)).join(' ') + '   en büyük fark ' + enb);
  ok(enb <= 5, pAd + ': boyut skoru hızla ' + enb + ' puan kaydı');
}

console.log('\n' + (fails
  ? '✗ hiz-test: ' + fails + '/' + checks + ' kontrol başarısız — duyarlı metrikler: ' + duyarli.join(', ')
  : '✓ hiz-test: ' + checks + ' kontrol, hepsi geçti — hıza duyarlı metrik yok'));
process.exit(fails ? 1 : 0);
