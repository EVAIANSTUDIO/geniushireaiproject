#!/usr/bin/env node
/* server-test.js — yerel sunucu duman testi.
   Sunucuyu rastgele bir portta ayağa kaldırır, uçlara gerçek HTTP isteği
   atar, kapatır. Bağımlılık yok (node:http + global fetch). */

'use strict';

const path = require('path');
const { createApp } = require('./server/app.js');
const veri = require('./server/db');
const staticFiles = require('./server/static.js');
const CFG = require('./server/config.js');

let fails = 0, checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) { fails++; console.log('  ✗ ' + msg); }
}
function head(s) { console.log('\n' + s); }

(async function run() {
  const db = veri.ac(':memory:');
  const server = createApp({ db });
  await new Promise(res => server.listen(0, '127.0.0.1', res));
  const base = 'http://127.0.0.1:' + server.address().port;

  try {
    /* ---------- 1. sağlık ucu ---------- */
    head('1) /api/health');
    const h = await fetch(base + '/api/health');
    ok(h.status === 200, 'durum 200 değil (' + h.status + ')');
    ok((h.headers.get('content-type') || '').includes('application/json'),
       'içerik türü JSON değil');
    const body = await h.json();
    ok(body.ok === true, 'ok:true yok');
    ok(body.service === CFG.service, 'servis adı yanlış (' + body.service + ')');
    ok(body.api === CFG.apiVersion, 'api sürümü yanlış');
    ok(typeof body.time === 'string' && !Number.isNaN(Date.parse(body.time)),
       'zaman damgası bozuk');

    /* ---------- 2. arayüz ---------- */
    head('2) Statik arayüz');
    const home = await fetch(base + '/');
    ok(home.status === 200, '/ durum 200 değil (' + home.status + ')');
    ok((home.headers.get('content-type') || '').includes('text/html'),
       '/ HTML dönmüyor');
    const html = await home.text();
    ok(html.includes('<html'), '/ gövdesi HTML değil');
    ok(html.includes('id="app"'), 'arayüz kabuğu (#app) yok — derleme eski olabilir');

    const direct = await fetch(base + '/index.html');
    ok(direct.status === 200, '/index.html açılmıyor');

    /* ---------- 3. dizin dışına çıkma ---------- */
    head('3) Güvenlik');
    // Doğrudan yol çözücüyü sınarız: fetch istemcisi '..' parçalarını kendisi
    // sadeleştirdiği için ağ üzerinden yapılan deneme yeterli kanıt değil.
    const root = path.resolve(CFG.root);
    for (const bad of ['/../package.json', '/..%2fpackage.json',
                       '/%2e%2e/SOZLESME.md', '/a/../../../etc/passwd',
                       '/./../../server.js']) {
      const full = staticFiles.resolvePath(decodeURIComponent(bad));
      ok(full === null || full.startsWith(root + path.sep),
         'kök dışına çıkıldı: ' + bad + ' -> ' + full);
    }
    ok(staticFiles.resolvePath('/x\u0000.html') === null, 'boş bayt reddedilmedi');
    ok(staticFiles.resolvePath('/%zz') === null, 'bozuk yüzde kodlaması reddedilmedi');

    for (const bad of ['/../package.json', '/%2e%2e/SOZLESME.md']) {
      const r = await fetch(base + bad, { redirect: 'manual' });
      ok(r.status === 404, 'ağ üzerinden kök dışı istek 404 değil: ' + bad + ' (' + r.status + ')');
    }
    const nosniff = await fetch(base + '/api/health');
    ok(nosniff.headers.get('x-content-type-options') === 'nosniff',
       'nosniff başlığı yok');

    /* ---------- 4. bulunamayan ve yanlış yöntem ---------- */
    head('4) Hatalar');
    const miss = await fetch(base + '/api/yok-boyle-bir-uc');
    ok(miss.status === 404, 'bilinmeyen API ucu 404 değil (' + miss.status + ')');
    const missBody = await miss.json();
    ok(missBody.error && missBody.error.code === 'not_found',
       'hata gövdesi { error: { code } } biçiminde değil');

    const wrong = await fetch(base + '/api/health', { method: 'POST' });
    ok(wrong.status === 405, 'POST /api/health 405 değil (' + wrong.status + ')');
    ok((wrong.headers.get('allow') || '').includes('GET'), 'Allow başlığı yok');

    const noFile = await fetch(base + '/yok.html');
    ok(noFile.status === 404, 'olmayan dosya 404 değil (' + noFile.status + ')');

    /* ---------- 5. HEAD ---------- */
    head('5) HEAD');
    const hd = await fetch(base + '/', { method: 'HEAD' });
    ok(hd.status === 200, 'HEAD / 200 değil');
    ok(Number(hd.headers.get('content-length')) > 0, 'HEAD içerik uzunluğu yok');

    /* ---------- 6. Canli yayin guvenlik kapisi ---------- */
    head('6) Canli yayin on-kontrolu');
    const { canliYayinDenetimi } = require('./server/app.js');
    const config = {
      ...CFG, host: '127.0.0.1', tabanAdres: null,
      girisBagiCevaptaDonsun: true, guvenliCerez: false
    };
    const hata = (cfg, opts) => {
      try { canliYayinDenetimi(cfg, opts); return ''; }
      catch (e) { return String(e.message); }
    };
    ok(!hata(config, { ortam: 'development' }),
       'yerel gelistirme guvenlik kilidine takildi');
    ok(hata({ ...config, host: '0.0.0.0' }, { ortam: 'development' }).includes('GH_ENV=production'),
       'agdan erisilebilir sunucu production bayragi olmadan reddedilmiyor');
    const canliHata = hata(config, { ortam: 'production', gercekPosta: false });
    ok(canliHata.includes('GH_GIRIS_BAGI_DONSUN=0'),
       'canli ortamda API yanitinda giris baglantisi acik kalabiliyor');
    ok(canliHata.includes('GH_GUVENLI_CEREZ=1'),
       'canli ortamda guvensiz cerez kabul ediliyor');
    ok(canliHata.includes('GH_TABAN_ADRES'),
       'canli ortamda HTTPS taban adres zorunlu degil');
    ok(canliHata.includes('sahte posta'),
       'canli ortamda sahte e-posta gondericisi kabul ediliyor');
    ok(!hata({
      ...config, girisBagiCevaptaDonsun: false, guvenliCerez: true,
      tabanAdres: 'https://geniushire.example',
      kvkkKati: true, hukukOnayiKaydi: 'test-approval',
      trustLocalProxy: true, backupDir: '/private/gh-backups',
      backupReadyRecord: 'backup-drill-tested'
    }, { ortam: 'production', gercekPosta: true }),
       'tum kosullar saglaninca canli yayin kilidi yanlis ret veriyor');

  } catch (err) {
    fails++;
    console.log('  ✗ beklenmeyen hata: ' + (err && err.stack || err));
  } finally {
    await new Promise(res => server.close(res));
    db.kapat();
  }

  console.log('\n' + (fails ? '✗ ' + fails + '/' + checks + ' kontrol başarısız'
                            : '✓ ' + checks + ' kontrol geçti'));
  process.exit(fails ? 1 : 0);
})();
