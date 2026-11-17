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
const { createGuvenlik, safeLogPath } = require('./guvenlik.js');

function createRoutes() {
  const router = createRouter();
  router.get('/api/health', health);
  require('./routes/kayit.js')(router);
  require('./routes/profil.js')(router);
  require('./routes/oturum.js')(router);
  require('./routes/giris.js')(router);
  require('./routes/tercihler.js')(router);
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

/* Canli ortama cikis kilidi: lokal demo ayarlari internete acilamaz.
   Ters proxy 127.0.0.1'e baglansa bile GH_ENV=production bunu tetikler.
   Gercek e-posta entegrasyonu su an YOK: varsayilan durumda yayin engellenir. */
function canliYayinDenetimi(cfg, opts) {
  const o = opts || {};
  const ortam = o.ortam === undefined ? process.env.GH_ENV : o.ortam;
  const agda = !loopbackMi(cfg.host);
  if (ortam !== 'production' && !agda) return;

  const sorunlar = [];
  if (ortam !== 'production') sorunlar.push('agda yayina cikmak icin GH_ENV=production gerekli');
  if (cfg.girisBagiCevaptaDonsun !== false) {
    sorunlar.push('giris baglantisini API cevabinda dondurme: GH_GIRIS_BAGI_DONSUN=0');
  }
  if (cfg.guvenliCerez !== true) sorunlar.push('HTTPS cerezleri zorunlu: GH_GUVENLI_CEREZ=1');
  let adres;
  try { adres = new URL(cfg.tabanAdres); } catch { /* eksik veya gecersiz URL */ }
  if (!adres || adres.protocol !== 'https:' ||
      loopbackMi(adres.hostname)) {
    sorunlar.push('gecerli herkese acik HTTPS taban adresi gerekli: GH_TABAN_ADRES');
  }
  if (o.gercekPosta !== true) sorunlar.push('sahte posta gondericisi canli ortamda kullanilamaz (A8)');
  if (cfg.trustLocalProxy !== true || !loopbackMi(cfg.host))
    sorunlar.push('canli Node sadece loopback Nginx proxy arkasinda acilmali: GH_PROXY_LOCAL=1, GH_HOST=127.0.0.1');
  if (!cfg.backupDir || !cfg.backupReadyRecord)
    sorunlar.push('dogrulanmis yedek/restore provasi ve konumu gerekli: GH_BACKUP_DIR, GH_BACKUP_HAZIR_KAYDI');
  if (cfg.kvkkKati !== true) sorunlar.push('guncel aydinlatma/riza korumasi gerekli: GH_KVKK_KATI=1');
  if (!cfg.hukukOnayiKaydi) sorunlar.push('KVKK metinleri hukuk onay kaydi gerekli: GH_HUKUK_ONAY_KAYDI');
  if (sorunlar.length) throw new Error('GeniusHire canli yayin engellendi:\n - ' + sorunlar.join('\n - '));
}

function createApp(opts) {
  const o = opts || {};
  if (!o.db) throw new Error('createApp: veritabanı bağlantısı zorunlu (opts.db)');
  const router = createRoutes();
  const guard = createGuvenlik(o.guvenlikCfg || CFG, o.guvenlikOpts);

  const server = http.createServer((req, res) => {
    try {
      /* URL base must not derive from untrusted Host header. */
      const url = new URL(req.url, 'http://localhost');
      req.gh = { path: url.pathname, query: url.searchParams, params: {}, db: o.db };
      if (!guard.check(req, res, url.pathname)) return;
      if (router.handle(req, res)) return;
      if (staticFiles.serve(req, res)) return;
      respond.notFound(res, req.gh.path.startsWith('/api/') ? 'bilinmeyen uç' : 'dosya yok');
    } catch (err) {
      const safe = safeLogPath(req.gh && req.gh.path || '/unknown');
      if (CFG.production) console.error('[gh] beklenmeyen istek hatasi ' + req.method + ' ' + safe);
      else console.error('[gh] istek hatasi ' + req.method + ' ' + safe, err);
      respond.serverError(res);
    }
  });

  server.requestTimeout = CFG.requestTimeoutMs;
  server.gh = { db: o.db, guard };
  return server;
}

module.exports = { createApp, createRoutes, acikOkumaDenetimi, loopbackMi, canliYayinDenetimi };
