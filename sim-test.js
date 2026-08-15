#!/usr/bin/env node
/* sim-test.js — M6 bataryasının kendisi çalışıyor mu.

   Bu test bir KALİBRASYON testi DEĞİLDİR: "dağılım güzel mi" diye sormaz, o
   M7'nin işi. Sorduğu şey, bataryanın ölçebilir durumda kalıp kalmadığı —
   sentetik oyuncu üretiliyor mu, altı oyunu bitirebiliyor mu, 33 metrik
   geliyor mu, aynı tohum aynı sonucu veriyor mu.

   Batarya sessizce bozulursa (bir oyun bitmiyor, bir metrik hep null geliyor)
   M6 raporu "sorun yok" der ve kimse fark etmez. Bu testin varlık sebebi o. */

'use strict';

const { motoruYukle } = require('./bot-oyuncu.js');
const { simOyun } = require('./sim-oyuncu.js');
const { batarya, gercekciOyuncu, duzgunOyuncu, rngYap } = require('./sim.js');

const N = 120;
const TOHUM = 424242;

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } }
function head(s) { console.log('\n' + s); }

const GH = motoruYukle();
const ADLAR = Object.keys(GH.METRICS);

/* ---------- 1. tekrarlanabilirlik ---------- */
head('1) Tekrarlanabilirlik');
{
  const rng1 = rngYap(TOHUM), rng2 = rngYap(TOHUM);
  const a = gercekciOyuncu(rng1), b = gercekciOyuncu(rng2);
  ok(JSON.stringify(a.profil) === JSON.stringify(b.profil), 'aynı tohum farklı profil üretti');

  const m1 = simOyun(GH, a.profil, 999);
  const m2 = simOyun(GH, a.profil, 999);
  ok(JSON.stringify(m1) === JSON.stringify(m2), 'aynı tohum + aynı profil farklı metrik üretti');

  const m3 = simOyun(GH, a.profil, 1000);
  ok(JSON.stringify(m1) !== JSON.stringify(m3), 'farklı tohum aynı sonucu verdi — harita kişiye özel değil');
}

/* ---------- 2. tek oyuncu sağlığı ---------- */
head('2) Sentetik oyuncu altı oyunu bitiriyor');
{
  const rng = rngYap(TOHUM);
  for (let i = 0; i < 12; i++) {
    const { profil } = gercekciOyuncu(rng);
    const m = simOyun(GH, profil, (TOHUM + i * 7919) >>> 0);
    const eksik = ADLAR.filter(a => !(a in m));
    ok(eksik.length === 0, 'oyuncu ' + i + ': üretilmeyen metrik: ' + eksik.join(', '));
    for (const a of ADLAR) {
      const v = m[a];
      ok(v === null || (typeof v === 'number' && isFinite(v) && v >= 0 && v <= 1),
         'oyuncu ' + i + '/' + a + ': 0-1 ya da null olmalı (' + v + ')');
    }
  }
}

/* ---------- 3. bataryanın çıktısı ---------- */
head('3) Batarya çıktısı');
{
  const r = batarya('gercekci', gercekciOyuncu, N, TOHUM);
  ok(r.n === N, 'n yanlış');
  for (const d of GH.DIMS) {
    const o = r.boyutOzet[d];
    ok(o && typeof o.ort === 'number', d + ': özet üretilmedi');
    ok(o.min >= 0 && o.max <= 100, d + ': skor 0-100 dışında (' + o.min + '–' + o.max + ')');
    ok(o.p5 <= o.p50 && o.p50 <= o.p95, d + ': yüzdelikler sıralı değil');
    ok(o.taban >= 0 && o.tavan >= 0 && o.taban + o.tavan <= 1, d + ': kümelenme payı bozuk');
    ok(o.hist.length === 10 && o.hist.reduce((a, b) => a + b, 0) === N, d + ': histogram toplamı n değil');
    /* Batarya ölçemez hale gelmesin: her boyut en az birkaç farklı değer üretmeli. */
    ok(o.farkli >= 5, d + ': yalnızca ' + o.farkli + ' farklı değer — batarya ayırt etmiyor');
    ok(o.geriOkuma !== null, d + ': geri okuma hesaplanmadı');
  }
  ok(Object.keys(r.metrikOzet).length === ADLAR.length, 'metrik özeti eksik');

  /* Nüfus gerçekten değişken olmalı; hepsi aynı çıkıyorsa üretici bozulmuştur. */
  const ortSS = GH.DIMS.reduce((s, d) => s + r.boyutOzet[d].ss, 0) / GH.DIMS.length;
  ok(ortSS > 3, 'nüfus neredeyse tekdüze (ortalama ss ' + ortSS.toFixed(1) + ')');

  /* Düzgün nüfus gerçekçiden daha geniş yayılmalı — değilse üretici karışmış. */
  const rd = batarya('duzgun', duzgunOyuncu, N, TOHUM);
  const genisA = GH.DIMS.reduce((s, d) => s + (r.boyutOzet[d].max - r.boyutOzet[d].min), 0);
  const genisB = GH.DIMS.reduce((s, d) => s + (rd.boyutOzet[d].max - rd.boyutOzet[d].min), 0);
  ok(genisB >= genisA * 0.9, 'düzgün nüfus gerçekçiden dar yayıldı — üreticiler karışmış olabilir');
}

/* ---------- 4. sözleşme ile uyum ---------- */
head('4) İki bot aynı sözleşmeyi üretiyor');
{
  const { oyuncular, PROFILLER } = require('./bot-oyuncu.js');
  const oy = oyuncular(GH);
  GH.Session.reset();
  const sabit = {};
  for (const oyun of GH.GAMES_ORDER) Object.assign(sabit, oy[oyun](PROFILLER.dengeli, 0) || {});
  const zengin = simOyun(GH, PROFILLER.dengeli, 555);
  ok(Object.keys(sabit).sort().join() === Object.keys(zengin).sort().join(),
     'sabit bot ile nüfus botu farklı metrik kümesi üretiyor — dosyalar ayrışmış');
  ok(Object.keys(zengin).length === ADLAR.length, 'nüfus botu 33 metriği üretmiyor');
}

console.log('\n' + (fails ? '✗ sim-test: ' + fails + '/' + checks + ' kontrol başarısız'
                          : '✓ sim-test: ' + checks + ' kontrol, hepsi geçti'));
process.exit(fails ? 1 : 0);
