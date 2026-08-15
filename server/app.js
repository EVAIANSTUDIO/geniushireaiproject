/* server/app.js — istek hattını kurar: API rotaları -> statik dosyalar -> 404.
   Dinlemeyi başlatmaz; bunu server.js (ve testler) yapar.

   Veritabanı bağlantısı DIŞARIDAN verilir (`createApp({ db })`). Böylece
   testler ':memory:' ile çalışır ve app.js dosya yolu bilmez. */

'use strict';

const http = require('node:http');
const CFG = require('./config.js');
const respond = require('./respond.js');
const staticFiles = require('./static.js');
const { createRouter } = require('./router.js');
const health = require('./routes/health.js');

function createRoutes() {
  const router = createRouter();
  router.get('/api/health', health);
  require('./routes/kayit.js')(router);
  require('./routes/profil.js')(router);
  require('./routes/oturum.js')(router);
  require('./routes/giris.js')(router);
  require('./routes/kurum.js')(router);
  return router;
}

/* ── Açık okuma kilidi ──────────────────────────────────────────────────────
   Okuma uçlarında kimlik doğrulaması yoksa sunucu ağa açılamaz. Görev 5 ile
   jeton geldi ve `CFG.kimlikDogrulamaVar` true oldu, yani kilit şu an açık.

   Kontrol SİLİNMEDİ bilerek: kimlik katmanı bir gün geri alınırsa ya da yeni
   bir uç doğrulamasız eklenirse, bayrağı false yapmak sunucuyu tekrar
   loopback'e hapseder. Kapıyı açık unutmanın bedeli sessiz olmasın. */
function loopbackMi(host) {
  return host === '127.0.0.1' || host === '::1' || host === 'localhost';
}

function acikOkumaDenetimi(host, kimlikVar) {
  const var_ = kimlikVar === undefined ? CFG.kimlikDogrulamaVar : kimlikVar;
  if (var_ || loopbackMi(host)) return;
  throw new Error(
    'sunucu ' + host + ' üzerinde açılamaz: okuma uçlarında kimlik doğrulaması yok.\n' +
    '  /api/aday/:id ve /api/oturum/:id şu an herkese açık (görev 5 bunu kapatacak).\n' +
    '  Yerel geliştirme için GH_HOST=127.0.0.1 kullan.');
}

function createApp(opts) {
  const o = opts || {};
  if (!o.db) throw new Error('createApp: veritabanı bağlantısı zorunlu (opts.db)');
  const router = createRoutes();

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
    req.gh = { path: url.pathname, query: url.searchParams, params: {}, db: o.db };

    try {
      if (router.handle(req, res)) return;
      if (staticFiles.serve(req, res)) return;
      respond.notFound(res, req.gh.path.startsWith('/api/') ? 'bilinmeyen uç' : 'dosya yok');
    } catch (err) {
      console.error('[gh] istek hatası ' + req.method + ' ' + req.url, err);
      respond.serverError(res);
    }
  });

  server.requestTimeout = CFG.requestTimeoutMs;
  server.gh = { db: o.db };
  return server;
}

module.exports = { createApp, createRoutes, acikOkumaDenetimi, loopbackMi };
