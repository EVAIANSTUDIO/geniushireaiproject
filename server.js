#!/usr/bin/env node
/* GeniusHire yerel sunucusu — giriş noktası.
   Bağımlılık yok: yalnız node: yerleşikleri.
   Çalıştırma:  node server.js          (varsayılan http://127.0.0.1:8787)
                GH_PORT=9000 node server.js
   Önce `node build.js` ve `node db-kur.js` çalışmış olmalı. */

'use strict';

const fs = require('fs');
const path = require('path');
const CFG = require('./server/config.js');
const { createApp, acikOkumaDenetimi, canliYayinDenetimi } = require('./server/app.js');
const veri = require('./server/db');

const indexPath = path.join(CFG.root, CFG.index);
if (!fs.existsSync(indexPath)) {
  console.error('HATA: ' + indexPath + ' yok — önce `node build.js` çalıştır.');
  process.exit(1);
}

try {
  acikOkumaDenetimi(CFG.host);
  canliYayinDenetimi(CFG, {
    ortam: process.env.GH_ENV,
    gercekPosta: require('./server/gonderici.js').gercekPosta === true
  });
} catch (e) {
  console.error('HATA: ' + e.message);
  process.exit(1);
}

let db;
try {
  db = veri.ac(CFG.dbPath, { log: m => console.log('  ' + m) });
} catch (e) {
  console.error('HATA: ' + e.message);
  process.exit(1);
}

const server = createApp({ db });

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error('HATA: ' + CFG.port + ' portu dolu. GH_PORT=9000 node server.js dene.');
    process.exit(1);
  }
  throw err;
});

server.listen(CFG.port, CFG.host, () => {
  const base = 'http://' + CFG.host + ':' + server.address().port;
  console.log('GeniusHire sunucu: ' + base);
  console.log('  arayüz      ' + base + '/');
  console.log('  sağlık      ' + base + '/api/health');
  console.log('  veritabanı  ' + (CFG.production ? '[private]' : CFG.dbPath) + '  (şema ' + db.semaSurumu() + ')');
  console.log('durdurmak için Ctrl+C');
});

let kapaniyor = false;
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    if (kapaniyor) return;
    kapaniyor = true;
    console.log('\nkapanıyor...');
    server.close(() => { try { db.kapat(); } catch { /* yok say */ } process.exit(0); });
    setTimeout(() => process.exit(0), 2000).unref();
  });
}
