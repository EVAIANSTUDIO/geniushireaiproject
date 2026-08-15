#!/usr/bin/env node
/* ornek-test.js — 100 örnek aday havuzu (görev 12).

   Sınanan üç şey, görevin bitti kriteriyle birebir:
     1. tek komutla 100 aday + 100 sonuç kuruluyor mu
     2. dağılım gerçekçi mi — hepsi ortalama değil, uçlar var mı
     3. veriler açıkça "örnek" olarak işaretli mi (ve gerçekle karışmıyor mu)

   Üçüncüsü en kritiği: örnek veri gerçek veriden ayrılamazsa havuz sayısı,
   norm hesabı ve kuruma verilen söz sessizce yalan olur. */

'use strict';

const veri = require('./server/db');
const motor = require('./server/motor.js');
const { kur, sil } = require('./ornek-veri.js');

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } }
function head(s) { console.log('\n' + s); }

const N = 100;
const TOHUM = 31071923;

const db = veri.ac(':memory:');
try {
  /* ---------- 1. tek komutla kurulum ---------- */
  head('1) Kurulum');
  const r = kur(db, N, TOHUM);
  ok(r.yazilan === N, N + ' aday yazılmadı (' + r.yazilan + ')');
  ok(db.aday.sayi() === N, 'veritabanında ' + N + ' aday yok (' + db.aday.sayi() + ')');
  ok(db.oturum.sayi() === N, 'her adaya bir oturum yazılmadı (' + db.oturum.sayi() + ')');
  ok(db.ham.tek('SELECT COUNT(*) c FROM rapor').c === N, 'her oturuma rapor yazılmadı');

  /* ---------- 2. örnek işareti ---------- */
  head('2) Örnek işareti');
  ok(db.ham.tek('SELECT COUNT(*) c FROM aday WHERE ornek=1').c === N, 'adaylar örnek işaretli değil');
  ok(db.ham.tek('SELECT COUNT(*) c FROM oturum WHERE ornek=1').c === N, 'oturumlar örnek işaretli değil');
  ok(db.ham.tek('SELECT COUNT(*) c FROM aday WHERE ornek=0').c === 0, 'örnek olmayan aday sızmış');

  /* E-postalar var olmayan bir alan adında: yanlışlıkla posta gitmesin. */
  const yabanci = db.ham.tek("SELECT COUNT(*) c FROM aday WHERE eposta NOT LIKE '%@ornek.gh'").c;
  ok(yabanci === 0, yabanci + ' örnek adayın e-postası gerçek görünen bir alan adında');

  /* Örnek veri gerçek veriden ayrılabiliyor mu — asıl sınav bu. */
  const gercek = db.aday.olustur('gercek@insan.com');
  db.oturum.kaydet(gercek.id, { metrikler: {} });
  ok(db.ham.tek('SELECT COUNT(*) c FROM aday WHERE ornek=0').c === 1, 'gerçek aday ayırt edilemiyor');
  ok(db.ham.tek('SELECT COUNT(*) c FROM aday WHERE ornek=1').c === N, 'gerçek aday örnek sayısını bozdu');

  /* Silme yalnız örnekleri götürmeli. */
  const silinen = sil(db);
  ok(silinen === N, 'silme ' + N + ' örnek adayı götürmedi (' + silinen + ')');
  ok(db.aday.bul(gercek.id) !== null, 'silme gerçek adayı da götürdü — geri dönüşü olmayan hata');
  ok(db.ham.tek('SELECT COUNT(*) c FROM oturum WHERE ornek=1').c === 0, 'örnek oturumlar kalmış');

  /* ---------- 3. dağılım gerçekçi mi ---------- */
  head('3) Dağılım');
  const bag2 = veri.ac(':memory:');
  const r2 = kur(bag2, N, TOHUM);

  const ort = a => a.reduce((x, y) => x + y, 0) / a.length;
  const ss = a => {
    const m = ort(a);
    return Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / (a.length - 1));
  };

  for (const d of motor.boyutlar) {
    const a = r2.boyutlar[d];
    const enAz = Math.min.apply(null, a), enCok = Math.max.apply(null, a);
    console.log('   ' + d + '  ort ' + ort(a).toFixed(1).padStart(5) +
      '  ss ' + ss(a).toFixed(1).padStart(4) + '  ' + enAz + '–' + enCok);
    /* "Hepsi ortalama" bir havuz, kurum panelini tasarlamaya yaramaz:
       filtre hep aynı sonucu döndürür ve tasarım hatası görünmez. */
    ok(ss(a) >= 8, d + ': havuz tekdüze (ss ' + ss(a).toFixed(1) + ') — filtreleme sınanamaz');
    ok(enAz <= 30, d + ': havuzda düşük uç yok (en düşük ' + enAz + ')');
    ok(enCok >= 70, d + ': havuzda yüksek uç yok (en yüksek ' + enCok + ')');
  }

  /* Kimlik alanları da çeşitli olmalı — panel bunları filtreleyecek. */
  ok(Object.keys(r2.dagilim.sehir).length >= 10, 'şehir çeşitliliği az');
  ok(Object.keys(r2.dagilim.egitim).length === 5, 'beş eğitim seviyesi de temsil edilmemiş');
  ok(Object.keys(r2.dagilim.durum).length === 3, 'üç durum da temsil edilmemiş');
  ok(Object.keys(r2.dagilim.yas).length === 5, 'beş yaş aralığı da temsil edilmemiş');
  ok(Object.keys(r2.dagilim.rol).length >= 12, 'rol ailesi çeşitliliği az (' +
     Object.keys(r2.dagilim.rol).length + '/14)');

  /* Tek bir değer havuzu domine etmemeli. */
  for (const [alan, o] of Object.entries(r2.dagilim)) {
    const enBuyuk = Math.max.apply(null, Object.values(o));
    ok(enBuyuk <= N * 0.6, alan + ': tek değer havuzun %' + Math.round(enBuyuk / N * 100) + '\'ını kaplıyor');
  }

  /* ---------- 4. oturumlar gerçek oyun mantığından geçmiş mi ---------- */
  head('4) Oturumlar gerçek');
  const ornekAday = bag2.ham.hepsi('SELECT id FROM aday WHERE ornek=1 LIMIT 5');
  for (const a of ornekAday) {
    const o = bag2.oturum.adayinkiler(a.id)[0];
    ok(!!o, 'aday oturumsuz');
    ok(Object.keys(o.metrikler).length === motor.metrikAdlari.length,
       '33 metriğin tamamı yazılmamış');
    ok(o.motorSurumu === motor.surum, 'motor sürümü yazılmamış');
    ok(Object.keys(o.oyunlar).length === motor.boyutlar.length, 'altı oyunun süresi yazılmamış');
    ok(!!o.rapor && /^[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(o.rapor.dogrulamaKodu), 'rapor kodu yok');
    /* M10: tutarlılık da yazılmış olmalı — kurum raporu buna dayanacak. */
    ok(o.tutarlilik && Object.keys(o.tutarlilik).length === 6, 'tutarlılık yazılmamış');
  }

  /* Metrikler uydurulmuş değil, oynanmış: farklı adaylarda farklı olmalı. */
  const hepsi = bag2.ham.hepsi('SELECT id FROM aday WHERE ornek=1 LIMIT 20')
    .map(a => bag2.oturum.adayinkiler(a.id)[0].metrikler.o_explore)
    .filter(v => v !== null);
  ok(new Set(hepsi).size > 5, 'metrikler adaylar arasında neredeyse aynı — oynanmamış olabilir');

  /* ---------- 5. tekrarlanabilirlik ---------- */
  head('5) Tekrarlanabilirlik');
  const bag3 = veri.ac(':memory:');
  const r3 = kur(bag3, N, TOHUM);
  ok(JSON.stringify(r3.dagilim) === JSON.stringify(r2.dagilim),
     'aynı tohum farklı havuz üretti — demo tekrarlanabilir değil');
  bag3.kapat();
  bag2.kapat();

} catch (err) {
  fails++;
  console.log('  ✗ beklenmeyen hata: ' + (err && err.stack || err));
} finally {
  db.kapat();
}

console.log('\n' + (fails ? '✗ ornek-test: ' + fails + '/' + checks + ' kontrol başarısız'
                          : '✓ ornek-test: ' + checks + ' kontrol, hepsi geçti'));
process.exit(fails ? 1 : 0);
