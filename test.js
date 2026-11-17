#!/usr/bin/env node
/* test.js — tüm testleri sırayla çalıştırır.

   Zincir uzadıkça tek tek yazmak hataya açık hale geldi; tek komut kaldı:

       node test.js

   Tek bir testi ayrı çalıştırmak hâlâ mümkün ve bozulduğunda doğru yol budur:
       node build.js · node dom-test.js · node bot-test.js
       node server-test.js · node db-test.js · node api-test.js
       node hiz-test.js · node sim-test.js
       node kal-test.js · node ornek-test.js
       node kurum-test.js · node akis-test.js · node uctan-uca-test.js
       node belge-test.js

   İlk kırılanda durur: sonraki testler zaten güvenilmez çıktı verir. */

'use strict';

const { spawnSync } = require('node:child_process');

const ADIMLAR = [
  ['build.js',       'derleme'],
  ['dom-test.js',    'akış + oyun döngüsü'],
  ['bot-test.js',    'metrik sözleşmesi'],
  ['hiz-test.js',    'M5 hızdan bağımsızlık'],
  ['sim-test.js',    'M6 simülasyon bataryası'],
  ['kal-test.js',    'M7 kalibrasyon hedefleri'],
  ['ornek-test.js',  '100 örnek aday havuzu'],
  ['kurum-test.js',  'kurum raporu + panel'],
  ['server-test.js', 'sunucu'],
  ['security-test.js', 'proxy/TLS ve rate-limit guvenligi'],
  ['backup-test.js', 'SQLite yedek ve restore provasi'],
  ['posta-test.js',  'gercek e-posta tasiyici kontrati'],
  ['privacy-test.js', 'aydinlatma / izin / haklar'],
  ['assessment-v2/test.mjs', 'v2 control center base engine'],
  ['assessment-v2/test-suite.mjs', 'v2 isolated assessment prototype'],
  ['assessment-v2/test-play.mjs', 'new six-game factual play engine'],
  ['assessment-v2/test-server.mjs', 'v2 loopback prototype asset smoke'],
  ['assessment-v2/test-pilot.mjs', 'three selected pilot games, replay and isolation'],
  ['assessment-v2/test-study.mjs', 'adult UX usability study, dropout and local-only export'],
  ['assessment-v2/test-study-ui.mjs', 'facilitated UX volunteer browser interface smoke'],
  ['db-test.js',     'şema + veri modeli'],
  ['api-test.js',    'API sözleşmesi'],
  ['akis-test.js',   'ön yüz + sunucu birlikte'],
  ['uctan-uca-test.js', 'uçtan uca akış (demo hattı)'],
  ['belge-test.js',   'belgeler koda uyuyor mu']
];

const sadece = process.argv.slice(2);
const secili = sadece.length
  ? ADIMLAR.filter(([d]) => sadece.some(s => d.includes(s)))
  : ADIMLAR;

if (!secili.length) {
  console.error('eşleşen test yok: ' + sadece.join(', '));
  process.exit(1);
}

const basla = Date.now();
const ozet = [];

for (const [dosya, ne] of secili) {
  process.stdout.write('── ' + dosya.padEnd(15) + ne + '\n');
  const t = Date.now();
  const r = spawnSync(process.execPath, [dosya], { stdio: 'inherit' });
  const sn = ((Date.now() - t) / 1000).toFixed(1);

  if (r.status !== 0) {
    ozet.push('✗ ' + dosya + ' (' + sn + ' sn)');
    console.log('\n' + ozet.join('\n'));
    console.log('\n✗ ' + dosya + ' kırıldı — burada duruldu.');
    process.exit(1);
  }
  ozet.push('✓ ' + dosya + ' (' + sn + ' sn)');
}

console.log('\n' + ozet.join('\n'));
console.log('\n✓ hepsi geçti — ' + ((Date.now() - basla) / 1000).toFixed(1) + ' sn');
