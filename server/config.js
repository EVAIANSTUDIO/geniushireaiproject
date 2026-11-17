/* server/config.js — sunucunun tüm ayarlanabilir sayıları burada.
   SOZLESME.md: "Ayarlanabilir sayı koda gömülmez."
   Ortam değişkeniyle geçersiz kılınabilir; hiçbir sır bu dosyada durmaz. */

'use strict';

const path = require('path');

const num = (v, d) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? d : Number(v));

module.exports = {
  /* Ağ */
  host: process.env.GH_HOST || '127.0.0.1',   // lokalde yalnız bu makine
  port: num(process.env.GH_PORT, 8787),
  production: process.env.GH_ENV === 'production',
  trustLocalProxy: process.env.GH_PROXY_LOCAL === '1',
  /* Nginx is the public edge, Node binds to loopback only in production. */
  backupDir: process.env.GH_BACKUP_DIR || '',
  backupReadyRecord: process.env.GH_BACKUP_HAZIR_KAYDI || '',

  /* Statik sunum */
  root: process.env.GH_ROOT || path.join(__dirname, '..', 'dist'),
  index: 'index.html',

  /* Veritabanı — tek dosya. Yedek = bu dosyayı kopyalamak (A5).
     data/ .gitignore'dadır: aday verisi asla depoya girmez. */
  dbPath: process.env.GH_DB || path.join(__dirname, '..', 'data', 'geniushire.db'),

  /* Rıza metninin sürümü — her rıza kaydına yazılır, KVKK ispat yükü bizde. */
  rizaMetinSurumu: process.env.GH_RIZA_SURUM || '2026-11-beta-1',
  aydinlatmaSurumu: '2026-11-beta-1',
  kvkkKati: process.env.GH_KVKK_KATI === '1',
  hukukOnayiKaydi: process.env.GH_HUKUK_ONAY_KAYDI || '',

  /* Sınırlar */
  bodyLimitBytes: num(process.env.GH_BODY_LIMIT, 256 * 1024),
  requestTimeoutMs: num(process.env.GH_REQ_TIMEOUT, 15000),
  /* Per-process backstop. Real public IP enforcement happens at Nginx. */
  rateWindowMs: num(process.env.GH_RATE_WINDOW_MS, 60000),
  rateAuthMax: num(process.env.GH_RATE_AUTH_MAX, 30),
  rateApiMax: num(process.env.GH_RATE_API_MAX, 400),
  rateMaxKeys: num(process.env.GH_RATE_MAX_KEYS, 4096),

  /* Görev 5 tamamlandı: okuma uçları jeton istiyor, sunucu ağa açılabilir.
     (Ağa açmadan önce A7/A9 — TLS ve işletim sertleştirmesi — gerekir.) */
  kimlikDogrulamaVar: true,

  /* Kimlik ömürleri */
  girisAnahtariOmruMs: num(process.env.GH_ANAHTAR_OMRU, 15 * 60 * 1000),        // 15 dk
  oyunJetonuOmruMs:    num(process.env.GH_OYUN_JETON_OMRU, 24 * 60 * 60 * 1000), // 1 gün
  girisJetonuOmruMs:   num(process.env.GH_GIRIS_JETON_OMRU, 30 * 24 * 60 * 60 * 1000), // 30 gün

  /* Çerez yalnız https üzerinden gitsin mi. Lokalde http olduğu için kapalı. */
  guvenliCerez: process.env.GH_GUVENLI_CEREZ === '1',

  /* Lokalde e-posta gönderilmediği için giriş bağlantısı cevapta da döner.
     GERÇEK ORTAMDA KAPALI OLMALI — açık kalırsa e-postayı bilen herkes girer. */
  girisBagiCevaptaDonsun: process.env.GH_GIRIS_BAGI_DONSUN !== '0',

  /* Islem e-postasi. Lokalde sahte, canlida Resend REST kullanilir.
     API anahtari ve dogrulanmis gonderen adresi yalnizca ortamdan gelir. */
  postaSaglayici: process.env.GH_POSTA_SAGLAYICI || 'sahte',
  resendApiKey: process.env.GH_RESEND_API_KEY || '',
  postaGonderen: process.env.GH_POSTA_GONDEREN || '',
  postaTimeoutMs: num(process.env.GH_POSTA_TIMEOUT_MS, 8000),

  /* Sahte gönderici (yerel testler icin). */
  gondericiSessiz: process.env.GH_GONDERICI_SESSIZ === '1',
  sahteKutuSiniri: num(process.env.GH_SAHTE_KUTU, 50),

  /* Sihirli bağlantının işaret ettiği taban adres (e-postaya bunu yazarız). */
  tabanAdres: process.env.GH_TABAN_ADRES || null,

  /* Kimlik */
  service: 'geniushire',
  apiVersion: 1,

  /* Geliştirme sunucusu: tarayıcı eski derlemeyi göstermesin */
  cacheControl: process.env.GH_CACHE || 'no-store',

  /* Uzantı -> içerik türü. Listede olmayan uzantı sunulmaz. */
  mime: {
    '.html': 'text/html; charset=utf-8',
    '.js':   'text/javascript; charset=utf-8',
    '.css':  'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg':  'image/svg+xml',
    '.png':  'image/png',
    '.jpg':  'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.ico':  'image/x-icon',
    '.woff2':'font/woff2',
    '.mp3':  'audio/mpeg',
    '.wav':  'audio/wav',
    '.txt':  'text/plain; charset=utf-8'
  }
};
