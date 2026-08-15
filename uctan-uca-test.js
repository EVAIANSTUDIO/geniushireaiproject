#!/usr/bin/env node
/* uctan-uca-test.js — UÇTAN UCA AKIŞ (görev 18).

   ── NİYE AYRI BİR TEST ──────────────────────────────────────────────────────
   Diğer testler parçaları tek tek sınıyor: api-test API sözleşmesini, kurum-test
   kurum tarafını, akis-test çevrimdışı kuyruğu. Hepsi yeşilken bile sistemin
   BAŞTAN SONA yürüdüğünü kimse denetlemiyordu — ve demo günü yürümesi gereken
   şey tam olarak bu: boş bir veritabanından başlayıp kurumun kısa listesine
   kadar giden tek bir hat.

   Bu test o hattı, gerçek HTTP üzerinden, TEMİZ bir veritabanında yürütür.
   Metrikler uydurulmaz: `bot-oyuncu.js` altı oyunu gerçekten oynar.

   ── SIRALAMA (demo senaryosunun da sırası) ──────────────────────────────────
     1. Boş veritabanı — göçler uygulanır
     2. Aday kaydolur, havuz rızası verir
     3. Sihirli bağlantıyla e-postasını doğrular
     4. Altı oyunu oynar, oturum sunucuya gider, SKORU SUNUCU HESAPLAR
     5. Kısa formu doldurur, raporunu üretir, doğrulama kodunu alır
     6. Üçüncü bir taraf kodu doğrular — profili görmeden
     7. Kurum açılır, kurum kullanıcısı şifresiz giriş yapar
     8. Kurum havuzu görür, filtreler, kurum raporunu açar
     9. Kısa listeye ekler, adayları karşılaştırır
    10. Pozisyon profili tanımlar, havuzu sıralar, gerekçeyi görür
    11. Aday rızasını geri çeker — havuzdan ve kısa listeden düşer
    12. Aday silinme ister — kimlik gider, anonim ölçüm kalır, geri dönülemez

   Son iki adım demonun en önemli parçasıdır: sistemin ne yaptığını değil,
   NE YAPMADIĞINI gösterir. */

'use strict';

process.env.GH_GONDERICI_SESSIZ = process.env.GH_GONDERICI_SESSIZ || '1';

const { createApp } = require('./server/app.js');
const veri = require('./server/db');
const motor = require('./server/motor.js');
const gonderici = require('./server/gonderici.js');
const CFG = require('./server/config.js');
const { motoruYukle, tamOyun, PROFILLER } = require('./bot-oyuncu.js');

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } }
function head(s) { console.log('\n' + s); }

function kavanoz() {
  const c = {};
  return {
    yut(cevap) {
      const ham = cevap.headers.getSetCookie ? cevap.headers.getSetCookie() : [];
      for (const s of ham) {
        const [ad, ...rest] = s.split(';')[0].split('=');
        const d = rest.join('=');
        if (d === '') delete c[ad]; else c[ad] = d;
      }
    },
    basliK() { const k = Object.entries(c).map(([a, d]) => a + '=' + d).join('; '); return k || null; },
    var_() { return Object.keys(c).length > 0; }
  };
}

/* Demo kadrosu: dört farklı bot profili, dört farklı insan. Profiller
   birbirinden ayrıştığı için sıralama gerçekten bir şey ayırt etmek zorunda
   kalır — hepsi aynı olsaydı test sıralamayı sınamış olmazdı. */
const KADRO = [
  { ad: 'Deniz Yılmaz', eposta: 'deniz@ornek.gh', profil: 'temkinli', sehir: 'İstanbul', rol: 'quality' },
  { ad: 'Ozan Kaya',    eposta: 'ozan@ornek.gh',  profil: 'cesur',    sehir: 'İzmir',    rol: 'sales' },
  { ad: 'Elif Demir',   eposta: 'elif@ornek.gh',  profil: 'acelesiz', sehir: 'İstanbul', rol: 'quality' },
  { ad: 'Kerem Şahin',  eposta: 'kerem@ornek.gh', profil: 'dengeli',  sehir: 'Ankara',   rol: 'dev' }
];

(async function run() {
  gonderici.temizle();
  const GH = motoruYukle();
  const db = veri.ac(':memory:');
  const server = createApp({ db });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;

  const cagir = async (yontem, yol, govde, kap) => {
    const istek = { method: yontem, headers: {} };
    if (kap && kap.basliK()) istek.headers.cookie = kap.basliK();
    if (govde !== undefined) {
      istek.headers['content-type'] = 'application/json';
      istek.body = JSON.stringify(govde);
    }
    const r = await fetch(base + yol, istek);
    if (kap) kap.yut(r);
    let j = null; try { j = await r.json(); } catch { /* gövdesiz */ }
    return { durum: r.status, govde: j };
  };

  const kayitlar = [];

  try {
    /* ---------- 1. temiz veritabanı ---------- */
    head('1) Temiz veritabanı');
    ok(db.semaSurumu() >= 7, 'göçler uygulanmadı (şema sürümü ' + db.semaSurumu() + ')');
    ok(db.aday.sayi() === 0, 'temiz başlamadı: içeride aday var');
    ok(db.kurum.havuzSayisi() === 0, 'boş veritabanında havuz dolu görünüyor');

    /* ---------- 2-5. dört aday: kayıt -> doğrulama -> oyun -> rapor ---------- */
    head('2-5) Adaylar: kayıt, doğrulama, altı oyun, rapor');
    for (const kisi of KADRO) {
      const tarayici = kavanoz();

      /* 2. kayıt + havuz rızası */
      const k = await cagir('POST', '/api/kayit', { eposta: kisi.eposta, havuz: true }, tarayici);
      ok(k.durum === 201, kisi.ad + ': kayıt 201 değil (' + k.durum + ')');
      ok(k.govde.havuzRizasi === true, kisi.ad + ': havuz rızası kaydedilmedi');
      ok(k.govde.dogrulanmis === false, kisi.ad + ': yeni kayıt doğrulanmış geldi');
      const adayId = k.govde.adayId;

      /* Doğrulanmamış aday havuzda GÖRÜNMEZ — rıza tek başına yetmez. */
      ok(db.kurum.havuzdaMi(adayId) === false,
         kisi.ad + ': e-postası doğrulanmadan havuzda göründü');

      /* 3. sihirli bağlantı */
      await cagir('POST', '/api/giris-iste', { eposta: kisi.eposta }, tarayici);
      const posta = gonderici.sonuncu(kisi.eposta);
      ok(!!(posta && posta.bag), kisi.ad + ': giriş bağlantısı gönderilmedi');
      const anahtar = decodeURIComponent(/[#&]giris=([^&]+)/.exec(posta.bag)[1]);
      const gir = await cagir('POST', '/api/giris', { anahtar }, tarayici);
      ok(gir.durum === 200 && gir.govde.dogrulanmis === true, kisi.ad + ': doğrulama başarısız');

      /* 4. altı oyun — metrikler oynanarak üretiliyor, uydurulmuyor */
      const metrikler = tamOyun(GH, PROFILLER[kisi.profil], 0, 4242);
      ok(Object.keys(metrikler).length === motor.metrikAdlari.length,
         kisi.ad + ': bot ' + Object.keys(metrikler).length + ' metrik üretti, ' +
         motor.metrikAdlari.length + ' bekleniyordu');

      const beklenen = motor.skorla(metrikler);
      const o = await cagir('POST', '/api/oturum', {
        adayId, metrikler, tohum: 4242, basladiAt: Date.now() - 600000, bittiAt: Date.now(),
        /* Ön yüz kendi hesabını da gönderir; sunucu onu doğrulama olarak kullanır. */
        skor: { dims: beklenen.dims }
      }, tarayici);
      ok(o.durum === 201, kisi.ad + ': oturum 201 değil (' + o.durum + ')');
      ok(o.govde.skorUyusmazligi === false,
         kisi.ad + ': tarayıcı ile sunucu motoru ayrıştı — aynı dosya olmalıydı');
      ok(o.govde.gecersiz === false, kisi.ad + ': oturum geçersiz işaretlendi');
      ok(motor.boyutlar.every(b => o.govde.boyutlar[b] === beklenen.dims[b]),
         kisi.ad + ': sunucunun döndürdüğü skor motorunkiyle aynı değil');

      /* 5. kısa form + rapor */
      const p = await cagir('POST', '/api/profil', {
        adayId, ad: kisi.ad, sehir: kisi.sehir, egitim: 'ba', durum: 'active',
        roller: [kisi.rol], yasAraligi: '2534'
      }, tarayici);
      ok(p.durum === 200, kisi.ad + ': profil kaydedilemedi (' + p.durum + ')');

      const r = await cagir('POST', '/api/rapor',
        { oturumId: o.govde.oturumId, arketip: 'kasif' }, tarayici);
      ok(r.durum === 200 || r.durum === 201, kisi.ad + ': rapor üretilemedi (' + r.durum + ')');
      const kod = r.govde.rapor.dogrulamaKodu;
      ok(/^[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(kod || ''), kisi.ad + ': doğrulama kodu biçimi bozuk');

      /* 6. üçüncü taraf doğrulaması — profili AÇMADAN */
      const d = await cagir('GET', '/api/dogrula/' + kod, undefined, null);
      ok(d.durum === 200 && d.govde.gecerli === true, kisi.ad + ': kod doğrulanamadı');
      const dMetni = JSON.stringify(d.govde);
      ok(dMetni.indexOf(kisi.ad) < 0, kisi.ad + ': doğrulama ucu adı sızdırdı');
      ok(dMetni.indexOf(kisi.eposta) < 0, kisi.ad + ': doğrulama ucu e-postayı sızdırdı');

      /* Artık havuzda olmalı: rıza + doğrulama + geçerli oturum. */
      ok(db.kurum.havuzdaMi(adayId) === true, kisi.ad + ': üç şart tamken havuzda görünmüyor');
      kayitlar.push(Object.assign({}, kisi, { adayId, tarayici, kod, oturumId: o.govde.oturumId }));
    }
    console.log('   ' + kayitlar.length + ' aday havuzda · ' + motor.metrikAdlari.length + ' metrik/oturum');

    /* ---------- 6b. istemcinin uydurduğu skor ---------- */
    head('6b) Sunucu istemcinin skoruna güvenmiyor');
    console.log('   (aşağıdaki "skor uyuşmazlığı" uyarısı BEKLENEN çıktıdır)');
    const kurban = kayitlar[3];
    const sahteMetrik = tamOyun(GH, PROFILLER.dengeli, 0, 99);
    const sahte = await cagir('POST', '/api/oturum', {
      adayId: kurban.adayId, metrikler: sahteMetrik, basladiAt: Date.now(), bittiAt: Date.now(),
      skor: { dims: { H: 99, E: 99, X: 99, A: 99, C: 99, O: 99 } }
    }, kurban.tarayici);
    ok(sahte.durum === 201, 'uydurma skorlu oturum reddedildi — kayıt tutulmalı, işaretlenmeli');
    ok(sahte.govde.skorUyusmazligi === true, 'uydurma skor fark edilmedi');
    ok(sahte.govde.gecersiz === true, 'uydurma skorlu oturum geçerli sayıldı');
    ok(sahte.govde.boyutlar.H !== 99, 'istemcinin uydurduğu skor kaydedildi');
    /* Geçersiz oturum havuzu bozmamalı: aday hâlâ ÖNCEKİ geçerli oturumuyla görünür. */
    ok(db.kurum.havuzdaMi(kurban.adayId) === true, 'geçersiz bir oturum adayı havuzdan düşürdü');
    const kart = db.kurum.ozet(db.aday.bul(kurban.adayId));
    ok(kart.oturumId === kurban.oturumId, 'kart geçersiz oturumu gösteriyor');

    /* ---------- 7. kurum girişi ---------- */
    head('7) Kurum girişi (aday kimliğinden ayrı)');
    const kurum = db.kurum.olustur('Demo Teknoloji A.Ş.');
    const kul = db.kurum.kullaniciEkle(kurum.id, 'ik@demo.gh', 'İK Ekibi');
    const panel = kavanoz();

    ok((await cagir('GET', '/api/kurum/adaylar', undefined, panel)).durum === 401,
       'girişsiz havuz okundu');
    /* Adayın jetonu kurum ucunu AÇMAMALI. */
    ok((await cagir('GET', '/api/kurum/adaylar', undefined, kayitlar[0].tarayici)).durum === 401,
       'aday jetonu kurum ucunu açtı');

    await cagir('POST', '/api/kurum/giris-iste', { eposta: 'ik@demo.gh' }, panel);
    const kPosta = gonderici.sonuncu('ik@demo.gh');
    const kAnahtar = decodeURIComponent(/[#&]giris=([^&]+)/.exec(kPosta.bag)[1]);
    const kGir = await cagir('POST', '/api/kurum/giris', { anahtar: kAnahtar }, panel);
    ok(kGir.durum === 200, 'kurum girişi başarısız (' + kGir.durum + ')');
    ok(kGir.govde.kullanici.kurumAdi === 'Demo Teknoloji A.Ş.', 'kurum adı gelmedi');

    /* ---------- 8. havuz, filtre, rapor ---------- */
    head('8) Havuz, filtre, kurum raporu');
    const havuz = (await cagir('GET', '/api/kurum/adaylar', undefined, panel)).govde;
    ok(havuz.toplam === KADRO.length, 'havuzda ' + havuz.toplam + ' aday, ' + KADRO.length + ' bekleniyordu');

    const istanbul = (await cagir('GET', '/api/kurum/adaylar?sehir=İstanbul', undefined, panel)).govde;
    ok(istanbul.toplam === 2, 'şehir filtresi 2 yerine ' + istanbul.toplam + ' döndü');
    ok(istanbul.havuzToplami === KADRO.length, 'filtresiz havuz sayısı kayboldu');
    const ikiFiltre = (await cagir('GET', '/api/kurum/adaylar?sehir=İstanbul,Ankara&rol=quality',
      undefined, panel)).govde;
    ok(ikiFiltre.toplam === 2, 'alan içi VEYA + alanlar arası VE beklendiği gibi çalışmadı');

    const rapor = (await cagir('GET', '/api/kurum/aday/' + kayitlar[0].adayId, undefined, panel)).govde.rapor;
    ok(rapor.boyutlar.length === 6, 'kurum raporunda altı boyut yok');
    ok(!!rapor.savunulabilirlik, 'savunulabilirlik bloğu yok');
    const raporMetni = JSON.stringify(rapor);
    ok(raporMetni.indexOf('2534') < 0, 'YAŞ ARALIĞI KURUMA SIZDI');
    ok(raporMetni.indexOf('"yasAraligi"') < 0, 'yaş alanı kurum raporunda');

    /* ---------- 9. kısa liste ve karşılaştırma ---------- */
    head('9) Kısa liste ve karşılaştırma');
    await cagir('POST', '/api/kurum/kisa-liste', { adayId: kayitlar[0].adayId }, panel);
    const kl = (await cagir('POST', '/api/kurum/kisa-liste', { adayId: kayitlar[2].adayId }, panel)).govde;
    ok(kl.adaylar.length === 2, 'kısa listede 2 aday yok (' + kl.adaylar.length + ')');
    /* Tekrar ekleme hata değil, aynı satır. */
    const tekrarEkle = (await cagir('POST', '/api/kurum/kisa-liste', { adayId: kayitlar[0].adayId }, panel));
    ok(tekrarEkle.durum === 200 && tekrarEkle.govde.adaylar.length === 2, 'tekrar ekleme listeyi bozdu');

    const kars = (await cagir('GET', '/api/kurum/karsilastir?ids=' +
      kayitlar.slice(0, 3).map(x => x.adayId).join(','), undefined, panel)).govde;
    ok(kars.adaylar.length === 3, 'karşılaştırma 3 aday döndürmedi');
    ok(kars.toplamPuan === undefined && kars.kazanan === undefined,
       'karşılaştırma toplam puan ya da kazanan üretti');
    ok(/sıralama değildir/.test(kars.not), 'karşılaştırmanın "sıralama değildir" notu yok');

    /* ---------- 10. pozisyon ve sıralama ---------- */
    head('10) Pozisyon profili ve öneri sıralaması');
    const poz = await cagir('POST', '/api/kurum/pozisyon', {
      ad: 'Kalite Mühendisi',
      tercihler: [{ boyut: 'C', yon: 'yuksek', agirlik: 3 }, { boyut: 'E', yon: 'yuksek', agirlik: 1 }]
    }, panel);
    ok(poz.durum === 200, 'pozisyon kaydedilemedi (' + poz.durum + ')');

    const oneri = (await cagir('POST', '/api/kurum/oneri', { pozisyonId: poz.govde.pozisyon.id }, panel)).govde;
    ok(oneri.toplam === KADRO.length, 'sıralamada ' + oneri.toplam + ' aday, ' + KADRO.length + ' bekleniyordu');
    ok(oneri.adaylar.every(a => a.gerekce.length === 2), 'gerekçesiz ya da eksik gerekçeli aday var');
    ok(/karar değildir/.test(oneri.not), 'sıralamanın "karar değildir" notu yok');
    /* Temkinli bot yüksek C üretir; sıralama bunu görebilmeli. */
    const temkinliKayit = kayitlar.find(x => x.profil === 'temkinli');
    const cesurKayit = kayitlar.find(x => x.profil === 'cesur');
    const sira = oneri.adaylar.map(a => a.adayId);
    ok(sira.indexOf(temkinliKayit.adayId) < sira.indexOf(cesurKayit.adayId),
       'yüksek C arayan sıralama temkinli botu cesur botun ARKASINA koydu — motor ya da sıralama bozuk');
    console.log('   sıra: ' + oneri.adaylar.map(a => a.ad + ' ' + a.uyum).join(' · '));

    /* ---------- 11. rıza geri çekilir ---------- */
    head('11) Rıza geri çekilince aday havuzdan düşer');
    const cikan = kayitlar[0];
    const geri = await cagir('POST', '/api/riza',
      { adayId: cikan.adayId, tur: 'havuz', verildi: false, metinSurumu: CFG.rizaMetinSurumu },
      cikan.tarayici);
    ok(geri.durum === 201, 'rıza geri çekilemedi (' + geri.durum + ')');

    const sonrasi = (await cagir('GET', '/api/kurum/adaylar', undefined, panel)).govde;
    ok(sonrasi.toplam === KADRO.length - 1, 'rızası çekilen aday havuzdan düşmedi');
    ok(!sonrasi.adaylar.some(a => a.adayId === cikan.adayId), 'rızasız aday listede duruyor');

    const klSonrasi = (await cagir('GET', '/api/kurum/kisa-liste', undefined, panel)).govde;
    ok(klSonrasi.adaylar.length === 1, 'rızasız aday KISA LİSTEDE kaldı — geri çekme işe yaramadı');

    const oneriSonrasi = (await cagir('POST', '/api/kurum/oneri',
      { pozisyonId: poz.govde.pozisyon.id }, panel)).govde;
    ok(!oneriSonrasi.adaylar.some(a => a.adayId === cikan.adayId), 'rızasız aday sıralamada duruyor');

    ok((await cagir('GET', '/api/kurum/aday/' + cikan.adayId, undefined, panel)).durum === 404,
       'rızasız adayın kurum raporu hâlâ açılıyor (404 olmalı — 403 bile varlığını sızdırır)');

    /* Rıza ispatı silinmedi, üstüne yazıldı. */
    ok(db.riza.gecmis(cikan.adayId, 'havuz').length === 2, 'eski rıza satırı ezildi — ispat kayboldu');

    /* ---------- 12. silme: kimlik gider, ölçüm anonim kalır ---------- */
    head('12) KVKK silme — geri dönülemez');
    const silinen = kayitlar[1];
    const oncekiAnonim = db.ham.tek('SELECT COUNT(*) c FROM anonim_olcum').c;
    const oncekiOturum = db.ham.tek('SELECT COUNT(*) c FROM oturum WHERE aday_id=?', silinen.adayId).c;
    db.silme.adayiSil(silinen.adayId);

    const kalan = db.aday.bul(silinen.adayId);
    ok(!kalan || !kalan.eposta, 'silmeden sonra e-posta duruyor');
    ok(!kalan || !kalan.ad, 'silmeden sonra ad duruyor');
    /* Ölçüm kaybolmuyor, KİMLİĞİNDEN KOPARILIYOR: anonim tarafa taşınıyor. */
    ok(db.ham.tek('SELECT COUNT(*) c FROM anonim_olcum').c === oncekiAnonim + oncekiOturum,
       'silmede ölçüm anonim tarafa taşınmadı — veri sessizce yok oldu');
    ok(db.ham.tek('SELECT COUNT(*) c FROM oturum WHERE aday_id=?', silinen.adayId).c === 0,
       'silmeden sonra kimliğe bağlı oturum duruyor');
    const anonimMetin = JSON.stringify(db.ham.hepsi('SELECT * FROM anonim_olcum'));
    ok(anonimMetin.indexOf(silinen.eposta) < 0, 'anonim kayıtta e-posta duruyor');
    ok(anonimMetin.indexOf(silinen.ad) < 0, 'anonim kayıtta ad duruyor');
    ok(anonimMetin.indexOf(silinen.adayId) < 0, 'anonim kayıt aday kimliğini taşıyor — geri dönülebilir');
    ok(db.kurum.havuzdaMi(silinen.adayId) === false, 'silinen aday havuzda görünüyor');
    ok(!JSON.stringify(kalan || {}).includes(silinen.eposta), 'silinen adayın e-postasına geri dönülebiliyor');

    const sonHavuz = (await cagir('GET', '/api/kurum/adaylar', undefined, panel)).govde;
    console.log('   havuzda kalan: ' + sonHavuz.toplam + ' aday (başlangıç ' + KADRO.length + ')');
    ok(sonHavuz.toplam === KADRO.length - 2, 'silme sonrası havuz sayısı beklenmedik');

  } catch (err) {
    fails++;
    console.log('  ✗ beklenmeyen hata: ' + (err && err.stack || err));
  } finally {
    await new Promise(r => server.close(r));
    db.kapat();
  }

  console.log('\n' + (fails ? '✗ uctan-uca-test: ' + fails + '/' + checks + ' kontrol başarısız'
                            : '✓ uctan-uca-test: ' + checks + ' kontrol, hepsi geçti'));
  process.exit(fails ? 1 : 0);
})();
