#!/usr/bin/env node
/* api-test.js — API sözleşmesi ve şifresiz giriş testi.
   Sunucuyu rastgele portta kaldırır, ':memory:' veritabanıyla GERÇEK HTTP
   istekleri atar. Tarayıcı yok: sınanan şey API'nin kendisi.

   Omurga: kayıt -> rıza -> oyun sonucu -> kısa form -> rapor -> geri okuma.
   Ayrıca: jeton yetkisi, sihirli bağlantı, tek kullanımlık anahtar. */

'use strict';

/* Sahte gönderici testte konsolu doldurmasın (config env'i yüklenmeden okur). */
process.env.GH_GONDERICI_SESSIZ = process.env.GH_GONDERICI_SESSIZ || '1';

const { createApp } = require('./server/app.js');
const veri = require('./server/db');
const motor = require('./server/motor.js');
const gonderici = require('./server/gonderici.js');
const CFG = require('./server/config.js');

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } }
function head(s) { console.log('\n' + s); }

/* Basit çerez kavanozu: tarayıcı gibi davranmak için. */
function kavanoz() {
  const c = {};
  return {
    yut(cevap) {
      const ham = cevap.headers.getSetCookie ? cevap.headers.getSetCookie()
                                             : [cevap.headers.get('set-cookie')].filter(Boolean);
      for (const s of ham) {
        const [ad, ...rest] = s.split(';')[0].split('=');
        const deger = rest.join('=');
        if (deger === '') delete c[ad]; else c[ad] = deger;
      }
    },
    basliK() { const k = Object.entries(c).map(([a, d]) => a + '=' + d).join('; '); return k || null; },
    var_() { return Object.keys(c).length > 0; },
    bosalt() { for (const k in c) delete c[k]; }
  };
}

(async function run() {
  gonderici.temizle();
  const db = veri.ac(':memory:');
  const server = createApp({ db });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;

  const tarayici = kavanoz();

  const cagir = async (yontem, yol, govde, opts) => {
    const o = opts || {};
    const kap = o.kavanoz === undefined ? tarayici : o.kavanoz;
    const istek = { method: yontem, headers: {} };
    if (kap && kap.basliK()) istek.headers.cookie = kap.basliK();
    if (govde !== undefined) {
      if (o.tur !== false) istek.headers['content-type'] = o.tur || 'application/json';
      istek.body = typeof govde === 'string' ? govde : JSON.stringify(govde);
    }
    const r = await fetch(base + yol, istek);
    if (kap) kap.yut(r);
    let j = null;
    try { j = await r.json(); } catch { /* gövdesiz */ }
    return { durum: r.status, govde: j, cevap: r };
  };

  function metrikUret(taban) {
    const m = {};
    motor.metrikAdlari.forEach((ad, i) => { m[ad] = Math.min(1, Math.max(0, taban + (i % 7) * 0.05)); });
    m.n_reactivity = null;                 // oyuncu hiç kaybetmedi
    return m;
  }

  try {
    /* ---------- 1. kayıt ---------- */
    head('1) Kayıt (iki aşamalı kaydın birinci aşaması)');
    const k = await cagir('POST', '/api/kayit', { eposta: '  Bugi@Example.COM ', havuz: true });
    ok(k.durum === 201, 'kayıt 201 değil (' + k.durum + ')');
    ok(k.govde.yeniMi === true, 'yeniMi true değil');
    ok(/^[0-9A-Z]{26}$/.test(k.govde.adayId || ''), 'adayId biçimi bozuk');
    ok(k.govde.havuzRizasi === true, 'havuz rızası kaydedilmedi');
    ok(k.govde.dogrulanmis === false, 'yeni kayıt doğrulanmış geldi');
    ok(tarayici.var_(), 'kayıt jeton çerezi vermedi');
    const adayId = k.govde.adayId;

    /* Aynı tarayıcı (jetonu var) geri gelirse kimliği alır. */
    const tekrar = await cagir('POST', '/api/kayit', { eposta: 'bugi@example.com' });
    ok(tekrar.durum === 200, 'aynı e-posta 200 dönmedi (' + tekrar.durum + ')');
    ok(tekrar.govde.adayId === adayId, 'aynı e-posta yeni aday açtı');
    ok(tekrar.govde.yeniMi === false, 'ikinci kayıt yeniMi:true dedi');
    ok(tekrar.govde.havuzRizasi === true, 'rıza ikinci kayıtta kayboldu');

    /* ── E-POSTAYI BİLEN YABANCI KİMLİK ALAMAZ ── */
    head('1b) Kayıtlı e-posta yabancıya kimlik vermez');
    const yabanci = kavanoz();
    const y = await cagir('POST', '/api/kayit', { eposta: 'bugi@example.com' }, { kavanoz: yabanci });
    ok(y.durum === 200, 'yabancı kayıt 200 değil (' + y.durum + ')');
    ok(!y.govde.adayId, 'e-postayı bilen yabancıya adayId verildi');
    ok(y.govde.girisGerekli === true, 'giriş gerekli denmedi');
    ok(!yabanci.var_(), 'yabancıya jeton verildi');
    const posta = gonderici.sonuncu('bugi@example.com');
    ok(!!(posta && posta.bag), 'yabancı istekte giriş bağlantısı gönderilmedi');

    for (const kotu of ['yok', 'a@b', '', null, 'a b@c.co']) {
      const r = await cagir('POST', '/api/kayit', { eposta: kotu });
      ok(r.durum === 400, 'geçersiz e-posta kabul edildi: ' + JSON.stringify(kotu) + ' (' + r.durum + ')');
    }

    /* ---------- 2. rıza ---------- */
    head('2) Rıza');
    const geri = await cagir('POST', '/api/riza', { adayId, tur: 'havuz', verildi: false, metinSurumu: '1' });
    ok(geri.durum === 201, 'rıza geri çekme 201 değil (' + geri.durum + ')');
    ok(geri.govde.verildi === false, 'geri çekme işlemedi');
    ok(db.riza.gecmis(adayId, 'havuz').length === 2, 'eski rıza satırı ezildi — ispat kayboldu');
    await cagir('POST', '/api/riza', { adayId, tur: 'havuz', verildi: true, metinSurumu: '1' });

    ok((await cagir('POST', '/api/riza', { adayId, tur: 'reklam', verildi: true })).durum === 400,
       'bilinmeyen rıza türü kabul edildi');
    ok((await cagir('POST', '/api/riza', { adayId, tur: 'havuz' })).durum === 400,
       'verildi alanı olmadan rıza kabul edildi');

    /* ---------- 3. oturum ---------- */
    head('3) Oturum (30 metrik ve boyut skorları)');
    const metrikler = metrikUret(0.55);
    const o = await cagir('POST', '/api/oturum', {
      adayId, metrikler, tohum: 7, basladiAt: 1000, bittiAt: 2000,
      istemciAnahtari: 'io-test-1',
      oyunlar: { kasa: { ms: 12000 }, nabiz: 9000 },
      cihaz: { pointer: 'fine', w: 1920, h: 1080, dpr: 2, touch: false, ua: 'u'.repeat(300) }
    });
    ok(o.durum === 201, 'oturum 201 değil (' + o.durum + ')');
    ok(Object.keys(o.govde.boyutlar).length === 6, 'altı boyut dönmedi');
    ok(o.govde.motorSurumu === motor.surum, 'motor sürümü sunucununki değil');
    ok(o.govde.gecersiz === false, 'geçerli oturum geçersiz işaretlendi');
    const oturumId = o.govde.oturumId;

    const beklenen = motor.skorla(metrikler);
    ok(o.govde.boyutlar.H === beklenen.dims.H, 'sunucu skoru motorunkiyle uyuşmuyor');

    /* Tekrar gönderim (ağ hatasından sonra) mükerrer oturum açmamalı. */
    const yine = await cagir('POST', '/api/oturum', {
      adayId, metrikler, istemciAnahtari: 'io-test-1', basladiAt: 1000
    });
    ok(yine.govde.oturumId === oturumId, 'aynı istemci anahtarı ikinci oturum açtı');
    ok(db.oturum.adayinkiler(adayId).length === 1, 'tekrar gönderim havuzu şişirdi');

    /* İstemcinin gönderdiği skora güvenilmez. */
    const sahte = await cagir('POST', '/api/oturum', {
      adayId, metrikler, skor: { dims: { H: 99, E: 99, X: 99, A: 99, C: 99, O: 99 } }
    });
    ok(sahte.durum === 201, 'skor uyuşmazlığı oturumu reddetti — aday verisi kaybolur');
    ok(sahte.govde.skorUyusmazligi === true, 'sahte skor fark edilmedi');
    ok(sahte.govde.gecersiz === true, 'sahte skorlu oturum geçersiz işaretlenmedi');
    ok(sahte.govde.boyutlar.H === beklenen.dims.H, 'istemcinin gönderdiği skor yazıldı');

    ok((await cagir('POST', '/api/oturum', { adayId, metrikler: { yok_boyle: 0.5 } })).durum === 400,
       'sözleşmede olmayan metrik kabul edildi');
    ok((await cagir('POST', '/api/oturum', { adayId, metrikler: { k_honest: 5 } })).durum === 400,
       '0-1 dışındaki metrik kabul edildi');
    ok((await cagir('POST', '/api/oturum', { adayId, metrikler: { k_honest: 'yarim' } })).durum === 400,
       'metin metrik kabul edildi');

    /* ---------- 4. kısa form ---------- */
    head('4) Kısa form (ikinci aşama)');
    const p = await cagir('POST', '/api/profil', {
      adayId, ad: 'Buğra', sehir: 'İstanbul', egitim: 'ba', durum: 'active',
      yasAraligi: '2534', telefon: '0532 111 22 33', roller: ['pm', 'eng'], sektorler: ['tech']
    });
    ok(p.durum === 200, 'profil 200 değil (' + p.durum + ')');
    ok(p.govde.aday.telefon === '+905321112233', 'telefon normalleşmedi: ' + p.govde.aday.telefon);
    ok(p.govde.aday.roller.join() === 'pm,eng', 'roller sırasıyla dönmedi');

    ok((await cagir('POST', '/api/profil', { adayId, egitim: 'yokboyle' })).durum === 400,
       'geçersiz eğitim kabul edildi');
    ok((await cagir('POST', '/api/profil', { adayId, roller: ['a','b','c','d'] })).durum === 400,
       'üçten fazla rol kabul edildi');
    ok((await cagir('POST', '/api/profil', { adayId })).durum === 400, 'boş güncelleme kabul edildi');
    ok(db.aday.bul(adayId).roller.length === 2, 'başarısız güncelleme yarım yazdı');

    /* ---------- 5. rapor ---------- */
    head('5) Rapor ve halka açık doğrulama');
    const r = await cagir('POST', '/api/rapor', { oturumId, arketip: 'kasif', dogrulamaKodu: 'ABCD-1234' });
    ok(r.durum === 201, 'rapor 201 değil (' + r.durum + ')');
    const kod = r.govde.rapor.dogrulamaKodu;
    ok(kod === 'ABCD-1234', 'istemcinin önerdiği kod kullanılmadı: ' + kod);

    /* Rapor bir kez üretilir: tekrar gönderim yayımlanmış kodu değiştirmemeli. */
    const rTekrar = await cagir('POST', '/api/rapor', { oturumId, arketip: 'baska' });
    ok(rTekrar.govde.rapor.dogrulamaKodu === kod, 'tekrar gönderim kodu değiştirdi');
    ok(rTekrar.govde.rapor.arketip === 'kasif', 'tekrar gönderim raporu ezdi');

    const d = await cagir('GET', '/api/dogrula/' + kod);
    ok(d.durum === 200 && d.govde.gecerli === true, 'doğrulama başarısız');
    ok(d.govde.arketip === 'kasif', 'arketip dönmedi');
    const dMetin = JSON.stringify(d.govde);
    for (const s of ['Buğra', 'bugi@example.com', '+905321112233', adayId, oturumId, 'boyutlar', 'metrik']) {
      ok(dMetin.indexOf(s) < 0, 'doğrulama ucundan sızıntı: ' + s);
    }
    ok((await cagir('GET', '/api/dogrula/XXXX-XXXX')).durum === 404, 'sahte kod geçerli sayıldı');
    /* Doğrulama halka açıktır: jetonsuz da çalışmalı. */
    ok((await cagir('GET', '/api/dogrula/' + kod, undefined, { kavanoz: null })).durum === 200,
       'halka açık doğrulama jeton istiyor');

    /* ---------- 6. geri okuma ---------- */
    head('6) Geri okuma');
    const geriOku = await cagir('GET', '/api/oturum/' + oturumId);
    ok(geriOku.durum === 200, 'oturum okunamadı (' + geriOku.durum + ')');
    const okunan = geriOku.govde.oturum;
    ok(Object.keys(okunan.metrikler).length === motor.metrikAdlari.length,
       '30 metriğin tamamı geri gelmedi (' + Object.keys(okunan.metrikler).length + ')');
    ok(okunan.metrikler.n_reactivity === null, 'null metrik geri okunurken bozuldu');
    let sapma = 0;
    for (const ad of motor.metrikAdlari) {
      if (metrikler[ad] === null) continue;
      sapma = Math.max(sapma, Math.abs(okunan.metrikler[ad] - metrikler[ad]));
    }
    ok(sapma <= 0.001, 'metrik değerleri gidiş-dönüşte değişti (sapma ' + sapma + ')');
    ok(okunan.oyunlar.kasa === 12000 && okunan.oyunlar.nabiz === 9000, 'oyun süreleri geri gelmedi');
    ok(okunan.cihaz.ua.length === 120, 'UA 120 karaktere kırpılmadı');
    ok(okunan.rapor && okunan.rapor.dogrulamaKodu === kod, 'rapor oturuma bağlanmadı');

    const a = await cagir('GET', '/api/aday/' + adayId);
    ok(a.durum === 200, 'aday okunamadı');
    ok(a.govde.aday.ad === 'Buğra', 'ad geri gelmedi');
    ok(a.govde.havuzRizasi === true, 'rıza durumu dönmedi');
    ok(a.govde.oturumlar.length === 2, 'oturumlar listelenmedi (' + a.govde.oturumlar.length + ')');

    /* ---------- 7. yetki ---------- */
    head('7) Yetki');
    const bos = kavanoz();
    ok((await cagir('GET', '/api/aday/' + adayId, undefined, { kavanoz: bos })).durum === 401,
       'jetonsuz aday okuması geçti');
    ok((await cagir('GET', '/api/oturum/' + oturumId, undefined, { kavanoz: bos })).durum === 401,
       'jetonsuz oturum okuması geçti');
    ok((await cagir('POST', '/api/oturum', { adayId, metrikler: {} }, { kavanoz: bos })).durum === 401,
       'jetonsuz oturum yazması geçti');

    /* Başkasının jetonuyla gelen: 403, ve "yok mu yetkisiz mi" ayrımı sızmıyor. */
    const baskasi = kavanoz();
    const b2 = await cagir('POST', '/api/kayit', { eposta: 'baska@ornek.com' }, { kavanoz: baskasi });
    ok(b2.durum === 201, 'ikinci aday kaydı olmadı');
    const cevapA = await cagir('GET', '/api/aday/' + adayId, undefined, { kavanoz: baskasi });
    ok(cevapA.durum === 403, 'başkasının profili okundu (' + cevapA.durum + ')');
    const yokId = 'Z'.repeat(26);
    ok((await cagir('GET', '/api/aday/' + yokId, undefined, { kavanoz: baskasi })).durum === 403,
       'olmayan ID 403 dışında bir şey döndü — varlık bilgisi sızıyor');
    ok((await cagir('POST', '/api/profil', { adayId, ad: 'ele geçirildi' }, { kavanoz: baskasi })).durum === 403,
       'başkasının profili yazıldı');
    ok(db.aday.bul(adayId).ad === 'Buğra', 'başkasının adı değişti');

    /* ---------- 8. sihirli bağlantı ---------- */
    head('8) Şifresiz giriş');
    gonderici.temizle();
    const yeniKavanoz = kavanoz();
    const iste = await cagir('POST', '/api/giris-iste', { eposta: 'bugi@example.com' }, { kavanoz: yeniKavanoz });
    ok(iste.durum === 200 && iste.govde.gonderildi === true, 'giriş isteği başarısız');
    const mail = gonderici.sonuncu('bugi@example.com');
    ok(!!mail, 'giriş postası gönderilmedi');
    const anahtar = decodeURIComponent(/#giris=(.+)$/.exec(mail.bag)[1]);
    ok(anahtar.length >= 40, 'anahtar çok kısa: ' + anahtar.length);
    ok(!db.ham.tek('SELECT 1 v FROM giris_anahtari WHERE ozet=?', anahtar),
       'anahtarın kendisi veritabanına yazılmış — özet olmalı');

    /* Olmayan e-posta AYNI cevabı verir: e-posta sayımı sızmaz. */
    const yokEposta = await cagir('POST', '/api/giris-iste', { eposta: 'hicyok@ornek.com' }, { kavanoz: null });
    ok(yokEposta.durum === 200 && yokEposta.govde.gonderildi === true,
       'olmayan e-posta farklı cevap verdi — sayım sızıyor');

    const gir = await cagir('POST', '/api/giris', { anahtar }, { kavanoz: yeniKavanoz });
    ok(gir.durum === 200, 'giriş başarısız (' + gir.durum + ')');
    ok(gir.govde.adayId === adayId, 'giriş yanlış adaya bağladı');
    ok(gir.govde.dogrulanmis === true, 'giriş doğrulanmış demedi');
    ok(yeniKavanoz.var_(), 'giriş jetonu verilmedi');
    ok(db.aday.bul(adayId).epostaDogrulandi === true, 'aday doğrulanmış katmana geçmedi');

    /* Yeni jetonla geçmiş rapora ulaşılıyor. */
    const gecmis = await cagir('GET', '/api/aday/' + adayId, undefined, { kavanoz: yeniKavanoz });
    ok(gecmis.durum === 200 && gecmis.govde.oturumlar.length === 2, 'giriş sonrası geçmiş açılmadı');

    /* Anahtar TEK KULLANIMLIK. */
    const ikinci = await cagir('POST', '/api/giris', { anahtar }, { kavanoz: kavanoz() });
    ok(ikinci.durum === 401, 'anahtar ikinci kez kullanıldı (' + ikinci.durum + ')');
    ok((await cagir('POST', '/api/giris', { anahtar: 'uydurma-anahtar' }, { kavanoz: null })).durum === 401,
       'uydurma anahtar kabul edildi');

    /* Yeni anahtar istemek eskisini yakar. */
    gonderici.temizle();
    await cagir('POST', '/api/giris-iste', { eposta: 'baska@ornek.com' }, { kavanoz: null });
    const m1 = gonderici.sonuncu('baska@ornek.com');
    const a1 = decodeURIComponent(/#giris=(.+)$/.exec(m1.bag)[1]);
    await cagir('POST', '/api/giris-iste', { eposta: 'baska@ornek.com' }, { kavanoz: null });
    ok((await cagir('POST', '/api/giris', { anahtar: a1 }, { kavanoz: null })).durum === 401,
       'yeni anahtar istendiğinde eski anahtar yanmadı');

    /* Süresi dolan anahtar. */
    const sureli = db.kimlik.girisAnahtariUret(adayId, -1000);
    ok((await cagir('POST', '/api/giris', { anahtar: sureli }, { kavanoz: null })).durum === 401,
       'süresi dolmuş anahtar kabul edildi');

    /* Rapor doğrulama kodu giriş anahtarı DEĞİLDİR. */
    ok((await cagir('POST', '/api/giris', { anahtar: kod }, { kavanoz: null })).durum === 401,
       'rapor doğrulama kodu ile giriş yapıldı — iki kod karışmış');

    /* ben / çıkış */
    const ben = await cagir('GET', '/api/ben', undefined, { kavanoz: yeniKavanoz });
    ok(ben.govde.girisli === true && ben.govde.dogrulanmis === true, '/api/ben yanlış cevap verdi');
    ok((await cagir('GET', '/api/ben', undefined, { kavanoz: null })).govde.girisli === false,
       'jetonsuz /api/ben girişli dedi');
    await cagir('POST', '/api/cikis', {}, { kavanoz: yeniKavanoz });
    ok((await cagir('GET', '/api/aday/' + adayId, undefined, { kavanoz: yeniKavanoz })).durum === 401,
       'çıkıştan sonra jeton hâlâ geçerli');

    /* Gercek posta transport'u yanit veremezse basari denemez. */
    head("8b) Posta saglayici hatasi API\u0027de gorunur");
    const gonderEski = gonderici.gonder;
    try {
      gonderici.gonder = async () => {
        const e = new Error('E-posta baglantisi su anda gonderilemedi.');
        e.ghDurum = 503;
        e.ghKod = 'posta_gecici_hata';
        throw e;
      };
      const hata = await cagir('POST', '/api/giris-iste',
        { eposta: 'bugi@example.com' }, { kavanoz: null });
      ok(hata.durum === 503, 'posta hatasinda API basari dondu');
      ok(hata.govde?.error?.code === 'posta_gecici_hata',
         'posta hatasinin API kodu eksik');
      ok(hata.govde.gonderildi !== true && !hata.govde.bag,
         'posta reddine ragmen baglanti gonderildi denildi');
      const tekrarHata = await cagir('POST', '/api/kayit',
        { eposta: 'bugi@example.com' }, { kavanoz: kavanoz() });
      ok(tekrarHata.durum === 503 && !tekrarHata.govde?.adayId,
         'mevcut aday kaydi posta reddinde sahte basari bildirdi');
    } finally {
      gonderici.gonder = gonderEski;
    }

    /* ---------- 9. gövde ve yöntem ---------- */
    head('9) Gövde ve yöntem');
    ok((await cagir('POST', '/api/kayit', '{bozuk')).durum === 400, 'bozuk JSON kabul edildi');
    ok((await cagir('POST', '/api/kayit', '[1,2]')).durum === 400, 'dizi gövde kabul edildi');
    ok((await cagir('POST', '/api/kayit', { eposta: 'a@b.co' }, { tur: 'text/plain' })).durum === 415,
       'yanlış içerik türü kabul edildi');
    const buyuk = await cagir('POST', '/api/kayit', JSON.stringify({ eposta: 'a@b.co', dolgu: 'x'.repeat(400000) }));
    ok(buyuk.durum === 413, 'sınırı aşan gövde 413 dönmedi (' + buyuk.durum + ')');
    ok(buyuk.govde && buyuk.govde.error && buyuk.govde.error.code === 'govde_buyuk',
       'istemci neden reddedildiğini öğrenemedi');

    const yanlisYontem = await fetch(base + '/api/kayit');
    ok(yanlisYontem.status === 405, 'GET /api/kayit 405 değil (' + yanlisYontem.status + ')');
    ok((yanlisYontem.headers.get('allow') || '').includes('POST'), 'Allow başlığı yok');
    ok((await cagir('GET', '/api/yok')).durum === 404, 'bilinmeyen uç 404 değil');

    /* ---------- 10. açık okuma kilidi ---------- */
    head('10) Açık okuma kilidi');
    const { acikOkumaDenetimi, loopbackMi } = require('./server/app.js');
    ok(loopbackMi('127.0.0.1') === true, 'loopback tanınmadı');
    ok(CFG.kimlikDogrulamaVar === true, 'kimlik doğrulama bayrağı açılmadı (görev 5 bitti)');
    checks++;
    try { acikOkumaDenetimi('0.0.0.0', false); fails++; console.log('  ✗ doğrulamasız sunucu ağa açıldı'); }
    catch { /* beklenen */ }
    checks++;
    try { acikOkumaDenetimi('0.0.0.0', true); } catch { fails++; console.log('  ✗ doğrulamalı sunucu engellendi'); }

  } catch (err) {
    fails++;
    console.log('  ✗ beklenmeyen hata: ' + (err && err.stack || err));
  } finally {
    await new Promise(r => server.close(r));
    db.kapat();
  }

  console.log('\n' + (fails ? '✗ api-test: ' + fails + '/' + checks + ' kontrol başarısız'
                            : '✓ api-test: ' + checks + ' kontrol, hepsi geçti'));
  process.exit(fails ? 1 : 0);
})();
