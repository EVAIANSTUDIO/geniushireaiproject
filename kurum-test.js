#!/usr/bin/env node
/* kurum-test.js — kurum raporu, paneli, filtreleri ve sıralaması (görev 13-17).

   İki şeyi birden sınıyor:
     · kurum raporu aday raporundan GERÇEKTEN farklı bir belge mi
     · panel uçları yalnız kuruma açık mı, havuz kuralı tutuyor mu

   En kritik kontroller sızıntı kontrolleridir: yaş aralığı kuruma gitmemeli,
   rızasız aday havuzda görünmemeli, aday jetonu kurum uçlarını açmamalı. */

'use strict';

process.env.GH_GONDERICI_SESSIZ = process.env.GH_GONDERICI_SESSIZ || '1';

const { createApp } = require('./server/app.js');
const veri = require('./server/db');
const motor = require('./server/motor.js');
const gonderici = require('./server/gonderici.js');
const kurumRapor = require('./server/kurum-rapor.js');
const { kur } = require('./ornek-veri.js');

const DIMS = ['H', 'E', 'X', 'A', 'C', 'O'];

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

(async function run() {
  gonderici.temizle();
  const db = veri.ac(':memory:');
  const kurulum = kur(db, 60, 4242);
  const server = createApp({ db });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;

  const kurumKap = kavanoz();
  const cagir = async (yontem, yol, govde, kap) => {
    const istek = { method: yontem, headers: {} };
    const k = kap === undefined ? kurumKap : kap;
    if (k && k.basliK()) istek.headers.cookie = k.basliK();
    if (govde !== undefined) {
      istek.headers['content-type'] = 'application/json';
      istek.body = JSON.stringify(govde);
    }
    const r = await fetch(base + yol, istek);
    if (k) k.yut(r);
    let j = null; try { j = await r.json(); } catch { /* gövdesiz */ }
    return { durum: r.status, govde: j };
  };

  try {
    /* ---------- 1. havuz kuralı ---------- */
    head('1) Havuz kuralı');
    const havuz = db.kurum.havuzSayisi();
    const toplam = db.aday.sayi();
    ok(havuz > 0, 'havuz boş');
    ok(havuz < toplam, 'havuz filtresi hiçbir adayı elemedi (' + havuz + '/' + toplam + ') — rıza şartı çalışmıyor olabilir');
    console.log('   havuzda ' + havuz + ' / toplam ' + toplam + ' aday');

    /* Rızası olmayan biri havuzda görünmemeli. */
    const rizasiz = db.ham.hepsi(`
      SELECT a.id FROM aday a WHERE a.eposta_dogrulandi=1 AND NOT EXISTS (
        SELECT 1 FROM riza r WHERE r.aday_id=a.id AND r.tur='havuz' AND r.verildi=1
          AND r.at=(SELECT MAX(r2.at) FROM riza r2 WHERE r2.aday_id=a.id AND r2.tur='havuz'))
      LIMIT 3`);
    for (const a of rizasiz) ok(db.kurum.havuzdaMi(a.id) === false, 'rızası olmayan aday havuzda görünüyor');

    /* Doğrulanmamış aday havuzda görünmemeli. */
    const dogrulanmamis = db.ham.hepsi('SELECT id FROM aday WHERE eposta_dogrulandi=0 LIMIT 3');
    for (const a of dogrulanmamis) ok(db.kurum.havuzdaMi(a.id) === false, 'doğrulanmamış aday havuzda görünüyor');

    /* Rıza geri çekilince havuzdan düşmeli. */
    const ilk = db.kurum.havuz({ adet: 1 }).adaylar[0];
    db.riza.kaydet(ilk.adayId, 'havuz', false, '1');
    ok(db.kurum.havuzdaMi(ilk.adayId) === false, 'rıza geri çekilince aday havuzdan düşmedi');
    ok(db.kurum.havuzSayisi() === havuz - 1, 'sayım rıza geri çekmeyi görmedi');
    db.riza.kaydet(ilk.adayId, 'havuz', true, '1');

    /* ---------- 2. yetki ---------- */
    head('2) Yetki');
    const bos = kavanoz();
    ok((await cagir('GET', '/api/kurum/adaylar', undefined, bos)).durum === 401, 'jetonsuz havuz okundu');
    ok((await cagir('GET', '/api/kurum/aday/' + ilk.adayId, undefined, bos)).durum === 401, 'jetonsuz kurum raporu okundu');
    ok((await cagir('GET', '/api/kurum/ben', undefined, bos)).govde.girisli === false, 'jetonsuz /ben girişli dedi');

    /* ADAY jetonu kurum uçlarını AÇMAMALI — ayrı kimlik zinciri. */
    const adayKap = kavanoz();
    const ka = await cagir('POST', '/api/kayit', { eposta: 'sizinti@ornek.gh' }, adayKap);
    ok(ka.durum === 201 && adayKap.var_(), 'aday jetonu alınamadı (kurgu bozuk)');
    ok((await cagir('GET', '/api/kurum/adaylar', undefined, adayKap)).durum === 401,
       'ADAY jetonuyla kurum havuzu okundu — kimlik zincirleri karışmış');
    ok((await cagir('GET', '/api/kurum/aday/' + ilk.adayId, undefined, adayKap)).durum === 401,
       'ADAY jetonuyla kurum raporu okundu');

    /* ---------- 3. kurum girişi ---------- */
    head('3) Kurum girişi');
    gonderici.temizle();
    const iste = await cagir('POST', '/api/kurum/giris-iste', { eposta: kurulum.kullanici.eposta });
    ok(iste.durum === 200 && iste.govde.gonderildi === true, 'giriş isteği başarısız');
    const posta = gonderici.sonuncu(kurulum.kullanici.eposta);
    ok(!!posta && /\/panel\.html#giris=/.test(posta.bag), 'giriş bağlantısı panele işaret etmiyor');

    /* Kayıtlı olmayan e-posta AYNI cevabı almalı — kurum listesi sızmasın. */
    const yok = await cagir('POST', '/api/kurum/giris-iste', { eposta: 'hicyok@baska.gh' }, null);
    ok(yok.durum === 200 && yok.govde.gonderildi === true, 'olmayan kurum e-postası farklı cevap verdi');

    const anahtar = decodeURIComponent(/#giris=(.+)$/.exec(posta.bag)[1]);
    ok(!db.ham.tek('SELECT 1 v FROM kurum_anahtari WHERE ozet=?', anahtar),
       'kurum anahtarının kendisi veritabanına yazılmış — özet olmalı');

    const gir = await cagir('POST', '/api/kurum/giris', { anahtar });
    ok(gir.durum === 200, 'kurum girişi başarısız (' + gir.durum + ')');
    ok(gir.govde.kullanici.kurumAdi === 'Örnek Teknoloji A.Ş.', 'kurum adı dönmedi');
    ok(kurumKap.var_(), 'kurum jetonu verilmedi');
    ok((await cagir('POST', '/api/kurum/giris', { anahtar }, kavanoz())).durum === 401,
       'kurum anahtarı ikinci kez kullanıldı');

    /* ---------- 4. aday listesi ve sayfalama ---------- */
    head('4) Aday listesi');
    const s1 = await cagir('GET', '/api/kurum/adaylar?sayfa=1&adet=25');
    ok(s1.durum === 200, 'liste okunamadı');
    ok(s1.govde.adaylar.length === 25, '25 aday dönmedi (' + s1.govde.adaylar.length + ')');
    ok(s1.govde.toplam === db.kurum.havuzSayisi(), 'toplam sayı havuz sayımıyla uyuşmuyor');

    const s2 = await cagir('GET', '/api/kurum/adaylar?sayfa=2&adet=25');
    const id1 = s1.govde.adaylar.map(a => a.adayId);
    const id2 = s2.govde.adaylar.map(a => a.adayId);
    ok(id2.every(x => id1.indexOf(x) < 0), 'sayfalar arasında tekrar eden aday var');
    ok(s1.govde.adaylar.every(a => a.ad && a.boyutlar && Object.keys(a.boyutlar).length === 6),
       'liste satırında ad ya da boyutlar eksik');

    /* Liste satırında da yaş olmamalı. */
    ok(JSON.stringify(s1.govde).indexOf('yasAralig') < 0, 'liste satırında yaş aralığı sızıyor');

    /* ---------- 5. kurum raporu ---------- */
    head('5) Kurum raporu');
    const hedef = s1.govde.adaylar[0];
    const rp = await cagir('GET', '/api/kurum/aday/' + hedef.adayId);
    ok(rp.durum === 200, 'kurum raporu açılmadı');
    const r = rp.govde.rapor;

    ok(r.boyutlar.length === 6, 'altı boyut dönmedi');
    for (const b of r.boyutlar) {
      ok(typeof b.skor === 'number' && b.skor >= 0 && b.skor <= 100, b.boyut + ': skor bozuk');
      ok(typeof b.bedel === 'string' && b.bedel.length > 10, b.boyut + ': bedel dili yok');
      ok(typeof b.olcer === 'string' && b.olcer.length > 10, b.boyut + ': ne ölçtüğü yazılmamış');
      ok('guven' in b && 'tutarlilik' in b, b.boyut + ': güven/tutarlılık yok');
    }
    ok(r.savunulabilirlik.neDegil.length >= 3, 'savunulabilirlik "ne değildir" eksik');
    ok(r.savunulabilirlik.bilinenSinirlar.length >= 3, 'bilinen sınırlar eksik');
    ok(r.olcumKalitesi.toplamOlcum === motor.metrikAdlari.length, 'ölçüm sayısı yanlış');

    /* --- ADAY RAPORUNDAN FARKLI OLMALI --- */
    ok(!('archetype' in r) && !('strengths' in r), 'kurum raporu aday raporunun alanlarını taşıyor');
    ok(r.boyutlar.some(b => b.ad.length > 3), 'kurum raporunda boyut adı yok — aday raporuyla aynı olmuş');

    /* --- "işe alınmalı" DEMEZ ---
       Yasak, tavsiyenin geçebileceği yerlerde aranır: boyut okumaları ve
       bedel dili. `savunulabilirlik` bloğu bilerek DIŞARIDA — orada bu
       kelimelerin geçmesi gerekiyor ("bu rapor işe alınmalı demez"), ve
       ham metin araması uyarının kendisini ihlal sanardı. */
    const kararAlanlari = r.boyutlar
      .map(b2 => [b2.okuma, b2.bedel, b2.olcer, b2.ad].join(' '))
      .concat(r.boyutlar.map(b2 => b2.uyarilar.map(u => u.metin).join(' ')))
      .join(' ').toLowerCase();
    for (const yasak of ['işe alın', 'ise alin', 'tavsiye ed', 'uygun değil', 'uygun deg',
                         'reddet', 'öneriyoruz', 'oneriyoruz', 'tercih edilmeli']) {
      ok(kararAlanlari.indexOf(yasak) < 0, 'boyut metninde karar dili: "' + yasak + '"');
    }
    /* Savunulabilirlik bloğu ise bu reddi AÇIKÇA yapmak ZORUNDA. */
    const savunMetin = JSON.stringify(r.savunulabilirlik).toLowerCase();
    ok(/işe alın|ise alin/.test(savunMetin),
       'savunulabilirlik bölümü "işe alınmalı demez" reddini yapmıyor');
    ok(/karar vermek kurumun/.test(savunMetin), 'kararın kurumda olduğu söylenmiyor');

    /* Yüzdelik kelimesi geçiyorsa mutlaka reddiyle geçmeli. */
    const tumMetin = JSON.stringify(r).toLowerCase();
    ok(tumMetin.indexOf('yüzdelik') < 0 || /yüzdeliği değildir|yüzdelik değildir/.test(tumMetin),
       'yüzdelik ifadesi uyarısız kullanılmış');

    /* --- YAŞ ARALIĞI SIZMAMALI --- */
    const adayKaydi = db.aday.bul(hedef.adayId);
    ok(!!adayKaydi.yasAraligi, 'kurgu bozuk: örnek adayın yaş aralığı yok');
    ok(tumMetin.indexOf('yasaralig') < 0, 'kurum raporunda yaş aralığı alanı var');
    const yasDegerleri = ['u25', '2534', '3544', '4554', '55p'];
    for (const y of yasDegerleri) {
      ok(!new RegExp('"' + y + '"').test(JSON.stringify(r)), 'kurum raporunda yaş aralığı değeri sızıyor: ' + y);
    }

    /* --- görüntüleme kayda geçiyor --- */
    ok(db.ham.tek('SELECT COUNT(*) c FROM kurum_goruntuleme WHERE aday_id=?', hedef.adayId).c === 1,
       'kurum raporu görüntülemesi kayda geçmedi');

    /* --- havuzda olmayan aday: var değil --- */
    const disari = db.ham.tek('SELECT id FROM aday WHERE eposta_dogrulandi=0 LIMIT 1');
    if (disari) {
      const d = await cagir('GET', '/api/kurum/aday/' + disari.id);
      ok(d.durum === 404, 'havuzda olmayan aday için 404 dönmedi (' + d.durum + ')');
    }

    /* ---------- 6. havuz konumu ---------- */
    head('6) Havuz konumu');
    const konumlu = r.boyutlar.filter(b => b.havuzKonumu);
    ok(konumlu.length === 6, 'havuz konumu hesaplanmamış');
    for (const b of konumlu) {
      ok(b.havuzKonumu.pay >= 0 && b.havuzKonumu.pay <= 100, b.boyut + ': havuz payı bozuk');
      ok(b.havuzKonumu.n === db.kurum.havuzDagilimi()[b.boyut].length, b.boyut + ': havuz n yanlış');
    }
    /* Az örnekte konum söylenmemeli. */
    ok(kurumRapor.havuzKonumu({ H: [50, 60] }, 'H', 55) === null, 'az örnekte havuz konumu söyleniyor');

    /* ---------- 8. filtreleme (görev 15) ---------- */
    head('8) Filtreleme');
    const hepsi = await cagir('GET', '/api/kurum/adaylar?adet=100');
    const havuzToplam = hepsi.govde.toplam;

    /* Seçenekler havuzda FİİLEN bulunan değerlerden gelmeli. */
    const sec = await cagir('GET', '/api/kurum/secenekler');
    ok(sec.durum === 200, 'seçenekler okunamadı');
    ok(sec.govde.sehir.length > 3 && sec.govde.rol.length > 3, 'seçenek listesi boş');
    const sayimToplam = sec.govde.durum.reduce((s2, x) => s2 + x.adet, 0);
    ok(sayimToplam === havuzToplam, 'durum sayımları havuz toplamıyla uyuşmuyor (' + sayimToplam + '/' + havuzToplam + ')');

    /* Tek filtre: sonuç sayısı da satırlar da tutmalı. */
    const aktif = await cagir('GET', '/api/kurum/adaylar?adet=100&durum=active');
    const aktifSayim = (sec.govde.durum.find(x => x.deger === 'active') || {}).adet || 0;
    ok(aktif.govde.toplam === aktifSayim, 'durum filtresi sayımla uyuşmuyor (' +
       aktif.govde.toplam + '/' + aktifSayim + ')');
    ok(aktif.govde.adaylar.every(a2 => a2.durum === 'active'), 'filtreye uymayan aday döndü');
    ok(aktif.govde.havuzToplami === havuzToplam, 'filtresiz havuz sayısı kayboldu');

    /* Bir alan içinde VEYA. */
    const ilkSehir = sec.govde.sehir[0], ikinciSehir = sec.govde.sehir[1];
    const ikiSehir = await cagir('GET', '/api/kurum/adaylar?adet=100&sehir=' +
      encodeURIComponent(ilkSehir.deger + ',' + ikinciSehir.deger));
    ok(ikiSehir.govde.toplam === ilkSehir.adet + ikinciSehir.adet,
       'iki şehir VEYA olarak birleşmedi (' + ikiSehir.govde.toplam + ' vs ' +
       (ilkSehir.adet + ikinciSehir.adet) + ')');

    /* Alanlar arasında VE — birleşik filtre tek tek filtrelerden geniş olamaz. */
    const birlesik = await cagir('GET', '/api/kurum/adaylar?adet=100&durum=active&sehir=' +
      encodeURIComponent(ilkSehir.deger));
    ok(birlesik.govde.toplam <= Math.min(aktif.govde.toplam, ilkSehir.adet),
       'birleşik filtre tek filtreden geniş sonuç verdi — VE değil VEYA olmuş');
    ok(birlesik.govde.adaylar.every(a2 => a2.durum === 'active' && a2.sehir === ilkSehir.deger),
       'birleşik filtreye uymayan aday döndü');

    /* Boyut bandı: son geçerli oturumun skoruna bakmalı. */
    const bant = await cagir('GET', '/api/kurum/adaylar?adet=100&boyut=C:60-100');
    ok(bant.durum === 200, 'boyut bandı filtresi çalışmadı');
    ok(bant.govde.adaylar.every(a2 => a2.boyutlar.C >= 60),
       'boyut bandı dışında aday döndü — filtre ile kart farklı oturuma bakıyor olabilir');
    const bantDisi = await cagir('GET', '/api/kurum/adaylar?adet=100&boyut=C:0-59');
    ok(bant.govde.toplam + bantDisi.govde.toplam === havuzToplam,
       'iki bant havuzu tam bölmüyor (' + bant.govde.toplam + '+' + bantDisi.govde.toplam + '/' + havuzToplam + ')');

    /* İki boyut bandı birden. */
    const ikiBant = await cagir('GET', '/api/kurum/adaylar?adet=100&boyut=C:60-100,H:60-100');
    ok(ikiBant.govde.toplam <= bant.govde.toplam, 'ikinci bant sonucu daraltmadı');
    ok(ikiBant.govde.adaylar.every(a2 => a2.boyutlar.C >= 60 && a2.boyutlar.H >= 60),
       'iki bant birlikte uygulanmadı');

    /* Hepsi birden. */
    const tumu = await cagir('GET', '/api/kurum/adaylar?adet=100&durum=active&sehir=' +
      encodeURIComponent(ilkSehir.deger) + '&boyut=C:40-100');
    ok(tumu.durum === 200, 'çoklu filtre hata verdi');
    ok(tumu.govde.adaylar.every(a2 =>
      a2.durum === 'active' && a2.sehir === ilkSehir.deger && a2.boyutlar.C >= 40),
      'çoklu filtre birlikte uygulanmadı');

    /* Sayfalama filtreyle birlikte doğru çalışmalı. */
    const sayfali = await cagir('GET', '/api/kurum/adaylar?adet=3&sayfa=1&durum=active');
    ok(sayfali.govde.toplam === aktif.govde.toplam, 'sayfalama toplam sayıyı bozdu');
    ok(sayfali.govde.adaylar.length <= 3, 'sayfa boyutu aşıldı');

    /* Bozuk bant sessizce yok sayılmalı, sonucu bozmamalı. */
    const bozuk = await cagir('GET', '/api/kurum/adaylar?adet=100&boyut=Z:9-9,C:abc');
    ok(bozuk.durum === 200 && bozuk.govde.toplam === havuzToplam, 'bozuk bant filtresi sonucu bozdu');

    /* ---------- 9. kısa liste (görev 16) ---------- */
    head('9) Kısa liste');
    const adaylar5 = hepsi.govde.adaylar.slice(0, 5).map(a2 => a2.adayId);

    ok((await cagir('GET', '/api/kurum/kisa-liste')).govde.adaylar.length === 0, 'kısa liste boş başlamadı');

    const ek1 = await cagir('POST', '/api/kurum/kisa-liste', { adayId: adaylar5[0] });
    ok(ek1.durum === 200 && ek1.govde.adaylar.length === 1, 'kısa listeye eklenemedi');

    /* Tekrar ekleme hata değil, aynı satır. */
    const ek2 = await cagir('POST', '/api/kurum/kisa-liste', { adayId: adaylar5[0] });
    ok(ek2.govde.adaylar.length === 1, 'aynı aday listeye iki kez girdi');

    await cagir('POST', '/api/kurum/kisa-liste', { adayId: adaylar5[1] });
    const liste2 = await cagir('GET', '/api/kurum/kisa-liste');
    ok(liste2.govde.adaylar.length === 2, 'ikinci aday eklenmedi');
    ok(liste2.govde.adaylar.every(a2 => a2.eklendiAt > 0), 'eklenme zamanı yazılmadı');

    /* Liste KURUMA ait: aynı kurumdan ikinci kullanıcı da görmeli. */
    const ikinciKul = db.kurum.kullaniciEkle(kurulum.kurum.id, 'ikinci@ornek.gh', 'İkinci');
    const jeton2 = db.kurum.jetonUret(ikinciKul.id, 60000);
    const kap2 = { basliK: () => 'gh_kurum=' + jeton2, yut: () => {} };
    const baskaninGorusu = await cagir('GET', '/api/kurum/kisa-liste', undefined, kap2);
    ok(baskaninGorusu.govde.adaylar.length === 2,
       'kısa liste kullanıcıya bağlanmış — meslektaş göremiyor');

    /* Çıkarma. */
    const cik = await cagir('POST', '/api/kurum/kisa-liste', { adayId: adaylar5[0], cikar: true });
    ok(cik.govde.adaylar.length === 1, 'kısa listeden çıkarılamadı');

    /* Havuzdan düşen aday kısa listede GÖRÜNMEMELİ (kayıt silinmez). */
    db.riza.kaydet(adaylar5[1], 'havuz', false, '1');
    ok((await cagir('GET', '/api/kurum/kisa-liste')).govde.adaylar.length === 0,
       'rızasını geri çeken aday kısa listede görünüyor');
    ok(db.ham.tek('SELECT COUNT(*) c FROM kisa_liste').c === 1,
       'kısa liste kaydı silinmiş — kurumun geçmişi kaybolmamalı');
    db.riza.kaydet(adaylar5[1], 'havuz', true, '1');

    /* Havuzda olmayan aday eklenemez. */
    const disaridaki = db.ham.tek('SELECT id FROM aday WHERE eposta_dogrulandi=0 LIMIT 1');
    if (disaridaki) {
      ok((await cagir('POST', '/api/kurum/kisa-liste', { adayId: disaridaki.id })).durum === 404,
         'havuzda olmayan aday kısa listeye eklendi');
    }

    /* ---------- 10. karşılaştırma (görev 16) ---------- */
    head('10) Karşılaştırma');
    ok((await cagir('GET', '/api/kurum/karsilastir?ids=' + adaylar5[0])).durum === 400,
       'tek adayla karşılaştırma kabul edildi');
    ok((await cagir('GET', '/api/kurum/karsilastir?ids=' +
       hepsi.govde.adaylar.slice(0, 6).map(a2 => a2.adayId).join(','))).durum === 400,
       'altı adayla karşılaştırma kabul edildi');

    const kars = await cagir('GET', '/api/kurum/karsilastir?ids=' + adaylar5.slice(0, 3).join(','));
    ok(kars.durum === 200, 'karşılaştırma açılmadı');
    const K = kars.govde;
    ok(K.adaylar.length === 3, 'üç aday dönmedi');
    ok(K.adaylar.map(a2 => a2.adayId).join() === adaylar5.slice(0, 3).join(),
       'karşılaştırma verilen sırayı değiştirdi — sıralama yapmış olabilir');
    ok(K.boyutlar.length === 6, 'altı boyut dönmedi');

    for (const b2 of K.boyutlar) {
      ok(b2.enDusuk <= b2.enYuksek, b2.boyut + ': aralık ters');
      ok(b2.fark === b2.enYuksek - b2.enDusuk, b2.boyut + ': fark yanlış');
      ok(typeof b2.guvenilir === 'boolean', b2.boyut + ': güvenilirlik bayrağı yok');
      if (b2.fark < motor.GH.KAL.karsilastirma.enAzFark) {
        ok(b2.anlamliFark === false, b2.boyut + ': gürültü kadar fark anlamlı sayıldı');
        ok(b2.guvenilir === false, b2.boyut + ': anlamsız fark güvenilir sayıldı');
      }
    }

    /* Karşılaştırma SIRALAMA DEĞİLDİR: havuzToplam puan / kazanan üretmemeli. */
    const kMetin = JSON.stringify(K).toLowerCase();
    for (const yasak of ['kazanan', 'toplampuan', 'siralama:', 'enuygun', 'puan:']) {
      ok(kMetin.indexOf(yasak) < 0, 'karşılaştırmada sıralama izi: "' + yasak + '"');
    }
    ok(/sıralama değildir/.test(K.not), 'karşılaştırmanın sıralama olmadığı yazılmıyor');

    /* Karşılaştırmada da yaş sızmamalı. */
    for (const y of ['u25', '2534', '3544', '4554', '55p']) {
      ok(!new RegExp('"' + y + '"').test(JSON.stringify(K)), 'karşılaştırmada yaş aralığı sızıyor: ' + y);
    }

    /* Havuzda olmayan aday karşılaştırmaya girmemeli. */
    if (disaridaki) {
      ok((await cagir('GET', '/api/kurum/karsilastir?ids=' + adaylar5[0] + ',' + disaridaki.id)).durum === 404,
         'havuzda olmayan aday karşılaştırmaya girdi');
    }

    /* Jetonsuz erişim. */
    ok((await cagir('GET', '/api/kurum/karsilastir?ids=' + adaylar5.slice(0, 2).join(','), undefined, bos)).durum === 401,
       'jetonsuz karşılaştırma açıldı');
    ok((await cagir('POST', '/api/kurum/kisa-liste', { adayId: adaylar5[0] }, bos)).durum === 401,
       'jetonsuz kısa liste değiştirildi');

    /* ---------- 11. pozisyon profili ve öneri sıralaması (görev 17) ---------- */
    head('11) Pozisyon profili ve sıralama');

    /* Tercih yoksa sıralama da yok — ölçütsüz sıra, keyfî sırayı otorite
       gibi gösterir. */
    ok((await cagir('POST', '/api/kurum/oneri', { tercihler: [] })).durum === 400,
       'tercihsiz sıralama üretildi');
    ok((await cagir('POST', '/api/kurum/oneri', {
      tercihler: DIMS.map(d => ({ boyut: d, yon: 'yuksek', agirlik: 2 }))
    })).durum === 400, 'altı boyutun hepsiyle sıralama kabul edildi — bu bir toplam puandır');
    ok((await cagir('POST', '/api/kurum/oneri', {
      tercihler: [{ boyut: 'Z', yon: 'yuksek', agirlik: 2 }]
    })).durum === 400, 'bilinmeyen boyut kabul edildi');
    ok((await cagir('POST', '/api/kurum/oneri', {
      tercihler: [{ boyut: 'C', yon: 'yuksek', agirlik: 1 }, { boyut: 'C', yon: 'dusuk', agirlik: 3 }]
    })).durum === 400, 'aynı boyut iki kez tercih edilebildi');
    ok((await cagir('POST', '/api/kurum/oneri', {
      tercihler: [{ boyut: 'C', yon: 'yanlamasina', agirlik: 2 }]
    })).durum === 400, 'geçersiz yön kabul edildi');

    const TERCIH = [
      { boyut: 'C', yon: 'yuksek', agirlik: 3 },
      { boyut: 'H', yon: 'yuksek', agirlik: 2 },
      { boyut: 'X', yon: 'dusuk',  agirlik: 1 }
    ];
    const sr = await cagir('POST', '/api/kurum/oneri', { ad: 'Kalite Mühendisi', tercihler: TERCIH });
    ok(sr.durum === 200, 'sıralama üretilemedi');
    const o1 = sr.govde;
    ok(o1.toplam > 0, 'sıralama boş döndü');
    ok(o1.adaylar.length === o1.toplam, 'toplam ile liste uzunluğu tutmuyor');
    console.log('   ' + o1.toplam + ' aday · ' + o1.kademeSayisi + ' kademe · ' +
      'en yüksek uyum ' + (o1.adaylar[0] ? o1.adaylar[0].uyum : '—'));

    /* Sıra gerçekten azalan mı. */
    let azalan = true;
    for (let i = 1; i < o1.adaylar.length; i++) {
      if (o1.adaylar[i].uyum > o1.adaylar[i - 1].uyum) azalan = false;
    }
    ok(azalan, 'sıralama azalan değil');

    /* GEREKÇE OLMADAN SIRA YOK. */
    ok(o1.adaylar.every(a => Array.isArray(a.gerekce) && a.gerekce.length > 0),
       'gerekçesiz aday var — sıralamanın en temel kuralı bu');
    ok(o1.adaylar.every(a => a.gerekce.length === TERCIH.length),
       'gerekçe tercih sayısıyla uyuşmuyor');
    ok(o1.adaylar.every(a => a.gerekce.every(g => typeof g.metin === 'string' && g.metin.length > 10)),
       'gerekçe metni boş');

    /* Uyum puanı gerçekten tercihlerden çıkıyor mu — elle yeniden hesapla. */
    let uyumSapmasi = 0;
    for (const a of o1.adaylar) {
      let pay = 0, payda = 0;
      for (const t of TERCIH) {
        const s2 = a.boyutlar[t.boyut];
        pay += (t.yon === 'dusuk' ? 100 - s2 : s2) * t.agirlik;
        payda += t.agirlik;
      }
      uyumSapmasi = Math.max(uyumSapmasi, Math.abs(Math.round(pay / payda) - a.uyum));
    }
    ok(uyumSapmasi === 0, 'uyum puanı tercihlerden yeniden hesaplanamadı (sapma ' + uyumSapmasi + ')');

    /* "dusuk" yönü gerçekten tersine çeviriyor mu. */
    const ters = (await cagir('POST', '/api/kurum/oneri', {
      tercihler: [{ boyut: 'C', yon: 'dusuk', agirlik: 3 }]
    })).govde;
    const duz = (await cagir('POST', '/api/kurum/oneri', {
      tercihler: [{ boyut: 'C', yon: 'yuksek', agirlik: 3 }]
    })).govde;
    ok(ters.adaylar[0].adayId !== duz.adaylar[0].adayId,
       '"düşük C" ile "yüksek C" aynı adayı başa koydu');
    const duzIlk = duz.adaylar[0];
    const tersAyni = ters.adaylar.find(a => a.adayId === duzIlk.adayId);
    ok(tersAyni && tersAyni.uyum === 100 - duzIlk.uyum, 'ters yön uyumu aynanın karşılığı değil');

    /* GÜRÜLTÜ KADAR FARK SIRA DEĞİLDİR: aynı kademedeki iki adayın uyum
       farkı eşikten küçük olmalı. */
    const esik = motor.GH.KAL.siralama.kademeFarki;
    ok(esik === motor.GH.KAL.karsilastirma.enAzFark,
       'kademe eşiği ile karşılaştırma eşiği ayrıştı — aynı ekranda çelişirler');
    let kademeIhlali = 0;
    for (const k of o1.kademeler) {
      if (k.enYuksek - k.enDusuk >= esik) kademeIhlali++;
    }
    ok(kademeIhlali === 0, kademeIhlali + ' kademe eşikten geniş — kademe anlamını yitirdi');
    /* Ve iki komşu kademe gerçekten ayrılmış olmalı. */
    let ayrik = true;
    for (let i = 1; i < o1.kademeler.length; i++) {
      if (o1.kademeler[i - 1].enYuksek - o1.kademeler[i].enYuksek < esik) ayrik = false;
    }
    ok(ayrik, 'komşu kademeler eşik kadar ayrılmamış');

    /* KARARLILIK: aynı sorgu iki kez aynı sırayı vermeli. */
    const tekrar = (await cagir('POST', '/api/kurum/oneri', { tercihler: TERCIH })).govde;
    ok(tekrar.adaylar.map(a => a.adayId).join(',') === o1.adaylar.map(a => a.adayId).join(','),
       'aynı sorgu iki farklı sıra üretti');

    /* TOPLAM PUAN / KAZANAN DİLİ YOK. */
    const oneriMetni = JSON.stringify(o1);
    for (const yasak of ['işe alınmalı', 'işe alınmamalı', 'tavsiye ediyoruz', 'en iyi aday',
                         'kazanan', 'elenmeli', 'yüzdelik']) {
      ok(oneriMetni.indexOf(yasak) < 0, 'sıralama çıktısında yasak dil: "' + yasak + '"');
    }
    ok(/karar değildir/.test(o1.not), 'sıralamanın "karar değildir" notu yok');
    ok(o1.adaylar.every(a => a.puan === undefined && a.toplamPuan === undefined),
       'adayda toplam puan alanı var');

    /* ZAYIF ÖLÇÜM AŞAĞI İTİLMEZ, İŞARETLENİR. */
    const zayifli = o1.adaylar.filter(a => !a.guvenilir);
    ok(zayifli.length === 0 || zayifli.every(a => a.zayifOlculenler.length > 0 || a.olculmeyenTercih > 0),
       'güvenilir=false ama sebebi görünmüyor');
    /* Cezalandırılmadığını doğrula: uyum yalnız skorlardan geliyor (yukarıda
       sapma 0 çıktı), yani güven puanı hesaba hiç girmiyor. */
    ok(uyumSapmasi === 0, 'zayıf ölçüm uyum puanını sessizce düşürmüş olabilir');

    /* Yaş aralığı buradan da sızmamalı. */
    for (const alan of ['yasAraligi', 'yas_araligi', 'yas']) {
      ok(oneriMetni.indexOf('"' + alan + '"') < 0, 'sıralama çıktısında yaş alanı: ' + alan);
    }

    /* Rol bir filtredir: rol verilince sonuç daralmalı, kimseye puan katmamalı. */
    const rolDeger = (await cagir('GET', '/api/kurum/secenekler')).govde.rol[0].deger;
    const rolluSonuc = (await cagir('POST', '/api/kurum/oneri', { rol: rolDeger, tercihler: TERCIH })).govde;
    ok(rolluSonuc.toplam <= o1.toplam, 'rol filtresi havuzu daraltmadı');
    ok(rolluSonuc.adaylar.every(a => (a.roller || []).indexOf(rolDeger) >= 0),
       'rol filtresine uymayan aday sıralamaya girdi');
    const ortak = rolluSonuc.adaylar[0];
    const ayniAdayFiltresiz = o1.adaylar.find(a => a.adayId === ortak.adayId);
    ok(ayniAdayFiltresiz && ayniAdayFiltresiz.uyum === ortak.uyum,
       'rol eşleşmesi uyum puanını değiştirdi — rol bir filtredir, puan değil');

    /* Filtre sıralamayla birlikte çalışıyor mu. */
    const sehirDeger = (await cagir('GET', '/api/kurum/secenekler')).govde.sehir[0].deger;
    const filtreliSonuc = (await cagir('POST', '/api/kurum/oneri',
      { filtre: { sehir: [sehirDeger] }, tercihler: TERCIH })).govde;
    ok(filtreliSonuc.toplam <= o1.toplam, 'şehir filtresi sıralamayı daraltmadı');
    ok(filtreliSonuc.adaylar.every(a => a.sehir === sehirDeger), 'filtre dışı aday sıralamaya girdi');

    /* Sıralama SAYFAYA değil havuzun tamamına bakmalı. */
    ok(o1.toplam > 25, 'sıralama sayfa boyutuyla sınırlanmış olabilir (' + o1.toplam + ')');

    /* ---------- 11b. profil kaydı ---------- */
    const kaydet = await cagir('POST', '/api/kurum/pozisyon',
      { ad: 'Kalite Mühendisi', rol: rolDeger, tercihler: TERCIH });
    ok(kaydet.durum === 200, 'pozisyon kaydedilemedi');
    const pid = kaydet.govde.pozisyon.id;
    ok(kaydet.govde.pozisyonlar.length === 1, 'kayıtlı pozisyon listede yok');

    /* Aynı ad ikinci kez: UNIQUE kısıt tutmalı (500 değil, kontrollü hata). */
    const ikinci = await cagir('POST', '/api/kurum/pozisyon', { ad: 'Kalite Mühendisi', tercihler: TERCIH });
    ok(ikinci.durum === 409, 'aynı adla ikinci pozisyon 409 vermedi (' + ikinci.durum + ')');

    /* Kayıtlı profille sıralama, tek seferlik sıralamayla AYNI sonucu vermeli —
       iki yol iki cevap verirse hangisinin doğru olduğu tartışılamaz. */
    const kayitliSonuc = (await cagir('POST', '/api/kurum/oneri', { pozisyonId: pid })).govde;
    ok(kayitliSonuc.adaylar.map(a => a.adayId).join(',') === rolluSonuc.adaylar.map(a => a.adayId).join(','),
       'kayıtlı profil ile tek seferlik sıralama farklı sonuç verdi');
    ok(kayitliSonuc.pozisyon.id === pid, 'sonuçta pozisyon kimliği yok');

    /* Güncelleme ve silme. */
    const guncel = await cagir('POST', '/api/kurum/pozisyon',
      { id: pid, ad: 'Kalite Mühendisi (kıdemli)', tercihler: [{ boyut: 'C', yon: 'yuksek', agirlik: 3 }] });
    ok(guncel.durum === 200 && guncel.govde.pozisyon.ad === 'Kalite Mühendisi (kıdemli)',
       'pozisyon güncellenemedi');
    ok(guncel.govde.pozisyon.tercihler.length === 1, 'güncelleme tercihleri değiştirmedi');

    /* Bozuk tercih kayıt anında reddedilmeli — okuma anında değil. */
    ok((await cagir('POST', '/api/kurum/pozisyon', { ad: 'Bozuk', tercihler: [] })).durum === 400,
       'tercihsiz pozisyon kaydedildi');

    /* Jetonsuz erişim. */
    ok((await cagir('GET', '/api/kurum/pozisyonlar', undefined, bos)).durum === 401,
       'jetonsuz pozisyon listesi okundu');
    ok((await cagir('POST', '/api/kurum/oneri', { tercihler: TERCIH }, bos)).durum === 401,
       'jetonsuz sıralama üretildi');

    ok((await cagir('POST', '/api/kurum/pozisyon', { id: pid, sil: true })).durum === 200,
       'pozisyon silinemedi');
    ok((await cagir('POST', '/api/kurum/oneri', { pozisyonId: pid })).durum === 404,
       'silinen pozisyonla sıralama üretildi');

    /* ---------- 7. çıkış ---------- */
    head('12) Çıkış');
    await cagir('POST', '/api/kurum/cikis', {});
    ok((await cagir('GET', '/api/kurum/adaylar')).durum === 401, 'çıkıştan sonra jeton hâlâ geçerli');

  } catch (err) {
    fails++;
    console.log('  ✗ beklenmeyen hata: ' + (err && err.stack || err));
  } finally {
    await new Promise(r => server.close(r));
    db.kapat();
  }

  console.log('\n' + (fails ? '✗ kurum-test: ' + fails + '/' + checks + ' kontrol başarısız'
                            : '✓ kurum-test: ' + checks + ' kontrol, hepsi geçti'));
  process.exit(fails ? 1 : 0);
})();
