#!/usr/bin/env node
/* privacy-test.js — erisim, aydinlatma, bagimsiz izinler, geri cekme,
   tarihli denetim izi, dogrulanmis veri haklari ve tam silme. */

'use strict';
process.env.GH_GONDERICI_SESSIZ = '1';

const { createApp, canliYayinDenetimi } = require('./server/app.js');
const CFG = require('./server/config.js');
const veri = require('./server/db');
const gonderici = require('./server/gonderici.js');

let checks = 0, failures = 0;
function ok(x, n) {
  checks++;
  if (!x) { failures++; console.log('  x ' + n); }
}
function cookieJar() {
  let c = '';
  return {
    get: () => c,
    set(res) {
      const all = res.headers.getSetCookie ? res.headers.getSetCookie() : [res.headers.get('set-cookie')].filter(Boolean);
      for (const s of all) if (s.startsWith('gh_jeton=')) {
        c = s.split(';')[0]; break;
      }
    }
  };
}
(async function run() {
  const oldStrict = CFG.kvkkKati;
  CFG.kvkkKati = true;
  gonderici.temizle();
  const db = veri.ac(':memory:');
  const server = createApp({ db });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const jar = cookieJar();
  async function call(method, path, body, jar2 = jar) {
    const headers = {};
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (jar2 && jar2.get()) headers.cookie = jar2.get();
    const r = await fetch(base + path, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body)
    });
    if (jar2) jar2.set(r);
    const payload = await r.json().catch(() => null);
    return { code: r.status, payload, headers: r.headers };
  }
  try {
    const html = await fetch(base + '/gizlilik.html');
    ok(html.status === 200 && (await html.text()).includes(CFG.aydinlatmaSurumu),
      'aydinlatma sayfasi surumuyle servis edilmiyor');

    let x = await call('POST', '/api/kayit', { eposta:'privacy@example.com' });
    ok(x.code === 400 && x.payload?.error?.code === 'aydinlatma_gerekli',
      'strict kayit aydinlatma bilgisi olmadan kabul edildi');
    ok(db.aday.sayi() === 0, 'reddedilen istek e-posta depoladi');

    x = await call('POST', '/api/kayit', {
      eposta:'privacy@example.com', aydinlatmaSurumu:'eskisi'
    });
    ok(x.code === 400 && db.aday.sayi() === 0,
      'eski aydinlatma surumu kabul edildi');

    x = await call('POST', '/api/kayit', {
      eposta:'privacy@example.com', aydinlatmaSurumu:CFG.aydinlatmaSurumu, havuz:true
    });
    ok(x.code === 400 && db.aday.sayi() === 0,
      'kayit esnasinda kombine/rizali onay kabul edildi');

    x = await call('POST', '/api/kayit', {
      eposta:'privacy@example.com', aydinlatmaSurumu:CFG.aydinlatmaSurumu
    });
    ok(x.code === 201, 'guncel aydinlatmayla kayit olmadi');
    const id = x.payload.adayId;
    ok(db.aday.sayi() === 1, 'kayit veritabanina gecmedi');
    const notes = db.aydinlatma.gecmis(id);
    ok(notes.length === 1 && notes[0].metinSurumu === CFG.aydinlatmaSurumu,
      'aydinlatma sunum izi tarihlenmedi');
    ok(typeof notes[0].at === 'number', 'aydinlatma zamani yok');

    x = await call('GET', '/api/tercihlerim');
    ok(x.code === 200 && x.payload.havuz === false && x.payload.arastirma === false,
      'istege bagli izinler varsayilan kapali degil');
    ok(x.headers.get('cache-control') === 'no-store',
      'ozel tercihler cache edilebilir');

    const yabanciTercihi = await call('POST', '/api/tercihlerim', {
      adayId: 'Z'.repeat(26), havuz:true, arastirma:true,
      metinSurumu: CFG.rizaMetinSurumu
    });
    ok(yabanciTercihi.code === 403 && db.riza.gecmis(id).length === 0,
      'bir baska aday adina izin kaydi olustu');

    x = await call('POST', '/api/tercihlerim', {
      havuz:true, arastirma:false, metinSurumu:CFG.rizaMetinSurumu
    });
    ok(x.code === 200 && x.payload.havuz && !x.payload.arastirma,
      'bagimsiz izinler ayni istekte saklanmadi');
    ok(db.riza.gecmis(id).length === 2,
      'iki bagimsiz izin icin iki tarihli kayit olmadi');

    x = await call('POST', '/api/tercihlerim', {
      havuz:false, arastirma:true, metinSurumu:'old'
    });
    ok(x.code === 400 && db.riza.gecmis(id).length === 2,
      'eski metin surumu tercihi degistirdi');

    x = await call('POST', '/api/tercihlerim', {
      havuz:false, arastirma:true, metinSurumu:CFG.rizaMetinSurumu
    });
    ok(x.code === 200 && !x.payload.havuz && x.payload.arastirma,
      'havuz rizasi geri cekilmedi veya arastirma bagimsiz degil');
    ok(db.riza.gecmis(id).length === 4,
      'eski izin kayitlari uzerine yazildi');
    ok(db.riza.verdiMi(id,'havuz') === false && db.riza.verdiMi(id,'arastirma') === true,
      'son izinler dogru okunmuyor');

    x = await call('GET', '/api/tercihlerim', undefined, null);
    ok(x.code === 401, 'oturumsuz tercihler sizdi');
    x = await call('GET', '/api/verilerim');
    ok(x.code === 403, 'oyun jetonuyla tam veri alindi');
    x = await call('POST', '/api/hesabimi-sil', { onay:'HESABIMI SIL' });
    ok(x.code === 403, 'dogrulanmamis oyun jetonuyla hesap silindi');

    x = await call('POST', '/api/giris-iste', { eposta:'privacy@example.com' }, null);
    ok(x.code === 200, 'eposta dogrulama linki istenemedi');
    const mail = gonderici.sonuncu('privacy@example.com');
    ok(!!mail?.bag, 'test posta kutusunda dogrulama baglantisi yok');
    const token = decodeURIComponent(/#giris=(.+)$/.exec(mail.bag)[1]);
    x = await call('POST', '/api/giris', { anahtar: token });
    ok(x.code === 200, 'dogrulanmis oturum olusmadi');

    x = await call('GET', '/api/verilerim');
    ok(x.code === 200 && x.payload.veri.aday.id === id,
      'kisi verileri dogrulanmis hesapla alinmadi');
    ok(x.payload.veri.aydinlatma?.length === 1 && x.payload.veri.riza?.length === 4,
      'veri dis aktariminda notice veya riza gecmisi eksik');
    ok(x.headers.get('cache-control') === 'no-store', 'tam veri cevabi cache edilebilir');
    x = await call('GET', '/api/verilerim', undefined, null);
    ok(x.code === 401, 'kimliksiz tam veri sizdi');

    x = await call('POST', '/api/hesabimi-sil', { onay:'hayir' });
    ok(x.code === 400 && db.aday.sayi() === 1, 'yanlis onayla hesap silindi');
    const once = db.silme.anonimSayi();
    x = await call('POST', '/api/hesabimi-sil', { onay:'HESABIMI SIL' });
    ok(x.code === 200 && x.payload.silindi && db.aday.sayi() === 0,
      'dogrulanmis tam silme basarisiz');
    ok(db.riza.gecmis(id).length === 0 && db.aydinlatma.gecmis(id).length === 0,
      'silmeden sonra riza/aydinlatma kaydi bagli kaldi');
    ok(db.silme.anonimSayi() === once,
      'tam silme istenmeden anonim veri kopyalandi');
    x = await call('GET', '/api/verilerim');
    ok(x.code === 401, 'silinen aday eski jetonuyla erisebiliyor');

    const baseline = {
      ...CFG, host:'127.0.0.1', tabanAdres:'https://geniushire.example',
      girisBagiCevaptaDonsun:false, guvenliCerez:true,
      kvkkKati:false, hukukOnayiKaydi:'',
      trustLocalProxy:true, backupDir:'/private/gh-backups',
      backupReadyRecord:'backup-drill-tested'
    };
    function blocked(c) {
      try { canliYayinDenetimi(c,{ortam:'production',gercekPosta:true}); return false; }
      catch { return true; }
    }
    ok(blocked(baseline), 'hukuk ve kvkk olmadan canliya cikildi');
    ok(blocked({ ...baseline,kvkkKati:true }), 'hukuk onay kaydi olmadan canliya cikildi');
    ok(!blocked({ ...baseline,kvkkKati:true,hukukOnayiKaydi:'legal-review-id' }),
      'konfigurasyon kosullari karsilansa bile canli on-kontrol acilmadi');
  } finally {
    CFG.kvkkKati = oldStrict;
    await new Promise(resolve => server.close(resolve));
    db.kapat();
  }
  console.log(failures ? 'x ' + failures + '/' + checks + ' privacy kontrolleri hatali'
                       : 'ok ' + checks + ' privacy kontrolu gecti');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
