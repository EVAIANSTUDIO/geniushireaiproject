#!/usr/bin/env node
/* GeniusHire build — kaynak klasörlerini tek dosyalık sayfalara birleştirir.

     src/    -> dist/index.html   aday arayüzü
     panel/  -> dist/panel.html   kurum paneli

   İki ayrı sayfa, bilerek: aday ile kurum farklı izleyicilerdir, farklı
   görsel register kullanırlar ve birinin kodu diğerine yüklenmemelidir.
   Panelin JavaScript'i adayın tarayıcısına hiç inmez.

   Bağımlılık yok. Dosyalar isim sırasına göre birleştirilir:
   .html olduğu gibi, .js <script> içine sarılarak. */

const fs = require('fs');
const path = require('path');

const DIST = path.join(__dirname, 'dist');

function derle(kaynakAd, cikti) {
  const SRC = path.join(__dirname, kaynakAd);
  if (!fs.existsSync(SRC)) {
    console.error('HATA: ' + kaynakAd + '/ klasörü yok.');
    process.exit(1);
  }

  const files = fs.readdirSync(SRC)
    .filter(f => f.endsWith('.js') || f.endsWith('.html'))
    .sort();

  if (!files.length) {
    console.error('HATA: ' + kaynakAd + '/ boş.');
    process.exit(1);
  }

  const parts = [];
  const scripts = [];

  for (const f of files) {
    const body = fs.readFileSync(path.join(SRC, f), 'utf8');
    if (f.endsWith('.html')) parts.push(body);
    else scripts.push('/* ---- ' + f + ' ---- */\n' + body);
  }

  const html = parts.join('\n')
    + '\n<script>\n(function(){"use strict";\n'
    + scripts.join('\n\n')
    + '\n})();\n</script>\n</body>\n</html>\n';

  if (!fs.existsSync(DIST)) fs.mkdirSync(DIST, { recursive: true });
  const OUT = path.join(DIST, cikti);
  fs.writeFileSync(OUT, html, 'utf8');

  const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log('build: ' + kaynakAd + '/ ' + files.length + ' dosya -> dist/' + cikti + ' (' + kb + ' KB)');
  return files;
}

const a = derle('src', 'index.html');
for (const f of a) console.log('  · ' + f);
derle('panel', 'panel.html');

/* Aydinlatma, JS yuklenmeden de acilabilen ayri sayfadir. */
fs.copyFileSync(path.join(__dirname, 'legal', 'gizlilik.html'),
                path.join(DIST, 'gizlilik.html'));
console.log('build: legal/gizlilik.html -> dist/gizlilik.html');

/* MVP3 oyun pilotu eski HEXACO demosundan fiziksel olarak da ayridir.
   Yalniz whitelist'teki statik ESM dosyalari dist/pilot'a tasinir:
   `assessment-v2` icerisindeki gelistirici testleri veya server.cjs
   KESINLIKLE web kokune acilmaz. */
const PILOT_ASSETS = [
  'pilot.html', 'pilot.js', 'pilot-model.js',
  'play-core.js', 'play-scene.js', 'scene.js',
  'suite.css', 'world.css', 'retro.css', 'play.css',
  /* Facilitated UX protocol: no PII endpoints, no measurement scoring. */
  'study.html', 'study.js', 'study-model.js', 'study.css'
];
const pilotOut = path.join(DIST, 'pilot');
fs.mkdirSync(pilotOut, { recursive: true });
for (const name of PILOT_ASSETS) {
  fs.copyFileSync(path.join(__dirname, 'assessment-v2', name), path.join(pilotOut, name));
}
console.log('build: 3 oyunluk pilot -> dist/pilot/ (' + PILOT_ASSETS.length + ' asset)');

