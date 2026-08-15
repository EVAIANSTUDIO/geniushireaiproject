#!/usr/bin/env node
/* db-test.js — şema ve veri modeli testi.
   Her şey bellekte çalışır (':memory:'): diske dokunmaz, sıra bağımlılığı yok.

   Sınananlar, veri modeli ilkeleriyle birebir:
     1. göç düzeni      — tek komutla kurulum, ikinci kez uygulanmaz
     2. kimlik          — iç ID anahtar, e-posta değiştirilebilir alan
     3. ölçüm           — metrikler oturuma bağlı, null korunur, sözleşme denetimi
     4. skor            — ham metrikten yeniden üretilebilir
     5. rıza            — tarihli, sürümlü, yalnızca ekleme
     6. silme           — bağ koparılıyor, geri dönüş yok
     7. bütünlük        — yabancı anahtarlar, kısıtlar */

'use strict';

const db = require('./server/db');
const motor = require('./server/motor.js');
const goc = require('./server/db/goc.js');

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } }
function head(s) { console.log('\n' + s); }
function atar(fn, msg) {
  checks++;
  try { fn(); fails++; console.log('  ✗ ' + msg); } catch { /* beklenen */ }
}

const yeni = () => db.ac(':memory:');

/* ---------- 0. motor sunucuda tam yükleniyor mu ---------- */
head('0) Sunucu motoru');
{
  ok(motor.metrikAdlari.length === 33, '33 metrik yüklenmedi (' + motor.metrikAdlari.length + ')');
  /* Kalibrasyon eksik yüklenirse skorlama sessizce yanlış çalışır. */
  const bos = motor.skorla({});
  for (const b of motor.boyutlar) {
    ok(bos.dims[b] === 50, b + ': ölçüm yokken nötr (50) değil — kalibrasyon eksik olabilir');
  }
  const tam = {}; for (const a of motor.metrikAdlari) tam[a] = 0.5;
  const s2 = motor.skorla(tam);
  for (const b of motor.boyutlar) {
    ok(s2.dims[b] >= 0 && s2.dims[b] <= 100, b + ': skor 0-100 dışında');
  }
}

/* ---------- 1. göç düzeni ---------- */
head('1) Göç düzeni');
{
  const bag = yeni();
  const gocSayisi = goc.gocleriOku().length;
  ok(bag.semaSurumu() === gocSayisi, 'şema sürümü göç sayısına eşit değil (' +
     bag.semaSurumu() + ' / ' + gocSayisi + ')');
  const tablolar = bag.ham.hepsi(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").map(r => r.name);
  for (const t of ['aday','aday_rol','aday_sektor','riza','oturum','ham_metrik',
                   'oyun_suresi','boyut_skoru','cihaz_bilgisi','rapor','anonim_olcum','sema_surumu']) {
    ok(tablolar.includes(t), 'tablo yok: ' + t);
  }
  const tekrar = goc.uygula(bag.ham);
  ok(tekrar.length === 0, 'göç ikinci kez uygulandı');
  ok(bag.ham.tek('SELECT COUNT(*) c FROM sema_surumu').c === gocSayisi, 'sema_surumu mükerrer');
  ok(goc.gocleriOku().every((g, i) => g.surum === i + 1), 'göç numaraları 1..n sırasında değil');
  bag.kapat();
}

/* ---------- 2. kimlik ---------- */
head('2) Kimlik');
{
  const bag = yeni();
  const a = bag.aday.olustur('  Bugi@Example.COM  ');
  ok(a.eposta === 'bugi@example.com', 'e-posta küçültülüp kırpılmadı: ' + a.eposta);
  ok(a.id && a.id.length === 26, 'iç ID biçimi bozuk: ' + a.id);
  ok(a.epostaDogrulandi === false, 'yeni kayıt doğrulanmış geldi');

  const tekrar = bag.aday.olustur('bugi@example.com');
  ok(tekrar.id === a.id, 'aynı e-posta ikinci kayıt açtı');
  ok(bag.aday.sayi() === 1, 'aday sayısı 1 değil');

  /* E-posta ANAHTAR DEĞİL: değişince kişinin geçmişi kopmamalı. */
  const o = bag.oturum.kaydet(a.id, { metrikler: {}, basladiAt: 1 });
  bag.aday.profilGuncelle(a.id, { eposta: 'yeni@example.com' });
  ok(bag.aday.bul(a.id).eposta === 'yeni@example.com', 'e-posta değişmedi');
  ok(bag.oturum.adayinkiler(a.id).length === 1, 'e-posta değişince oturum koptu');
  ok(bag.oturum.bul(o.id).adayId === a.id, 'oturum-aday bağı bozuldu');

  const p = bag.aday.profilGuncelle(a.id, {
    ad: 'Buğra', sehir: 'İstanbul', egitim: 'ba', durum: 'active', yasAraligi: '2534',
    telefon: '0532 111 22 33', roller: ['pm','eng'], sektorler: ['tech']
  });
  ok(p.telefon === '+905321112233', 'telefon normalleşmedi: ' + p.telefon);
  ok(p.roller.length === 2 && p.roller[0] === 'pm', 'roller sırasıyla yazılmadı');
  ok(p.sektorler.join() === 'tech', 'sektör yazılmadı');

  atar(() => bag.aday.profilGuncelle(a.id, { egitim: 'yokboyle' }), 'geçersiz eğitim kabul edildi');
  atar(() => bag.aday.profilGuncelle(a.id, { durum: 'belki' }), 'geçersiz durum kabul edildi');
  atar(() => bag.aday.profilGuncelle(a.id, { roller: ['a','b','c','d'] }), 'üçten fazla rol kabul edildi');

  /* Sınır aşan güncelleme geri alınmalı — yarım yazma olmamalı. */
  ok(bag.aday.bul(a.id).roller.length === 2, 'başarısız güncelleme yarım yazdı');
  bag.kapat();
}

/* ---------- 3. ölçüm ---------- */
head('3) Ölçüm oturuma bağlı');
{
  const bag = yeni();
  const a = bag.aday.olustur('a@b.co');

  const m1 = {}; for (const ad of motor.metrikAdlari) m1[ad] = 0.7;
  m1.k_honest = null;                      // gözlenmemiş davranış
  delete m1.n_push;                        // hiç gönderilmemiş

  const o1 = bag.oturum.kaydet(a.id, { metrikler: m1, basladiAt: 1000, bittiAt: 2000,
    tohum: 42, oyunlar: { kasa: { ms: 1234 } },
    cihaz: { pointer: 'fine', w: 1920, h: 1080, dpr: 2, touch: false, ua: 'x'.repeat(200) } });

  ok(o1.metrikler.k_honest === null, 'null metrik 0.5\'e çevrildi');
  ok(o1.metrikler.n_push === null, 'gönderilmeyen metrik NULL yazılmadı');
  ok(Object.keys(o1.metrikler).length === motor.metrikAdlari.length,
     'sözleşmedeki 30 metriğin tamamı yazılmadı');
  ok(o1.oyunlar.kasa === 1234, 'oyun süresi yazılmadı');
  ok(o1.cihaz.ua.length === 120, 'UA 120 karaktere kırpılmadı');
  ok(o1.motorSurumu === motor.surum, 'motor sürümü oturuma yazılmadı');

  /* İkinci oturum birincisini EZMEMELİ (test-tekrar güvenilirliği). */
  const m2 = {}; for (const ad of motor.metrikAdlari) m2[ad] = 0.2;
  const o2 = bag.oturum.kaydet(a.id, { metrikler: m2, basladiAt: 9000 });
  ok(bag.oturum.adayinkiler(a.id).length === 2, 'ikinci oturum birincisini ezdi');
  ok(bag.oturum.bul(o1.id).metrikler.o_explore === 0.7, 'ilk oturumun metriği değişti');
  ok(o1.boyutlar.H !== o2.boyutlar.H, 'iki farklı oturum aynı skoru verdi');

  atar(() => bag.oturum.kaydet(a.id, { metrikler: { yok_boyle_metrik: 0.5 } }),
       'sözleşmede olmayan metrik kabul edildi');
  atar(() => bag.oturum.kaydet('olmayan-aday', { metrikler: {} }),
       'olmayan adaya oturum yazıldı');

  /* Tekrar gönderim mükerrer oturum açmamalı (görev 4: yerel kuyruk). */
  const anahtar = 'istemci-anahtari-1';
  const t1 = bag.oturum.kaydet(a.id, { metrikler: m2, istemciAnahtari: anahtar });
  const t2 = bag.oturum.kaydet(a.id, { metrikler: m2, istemciAnahtari: anahtar });
  ok(t1.id === t2.id, 'aynı istemci anahtarı ikinci oturum açtı');
  ok(bag.oturum.adayinkiler(a.id).length === 3, 'tekrar gönderim havuzu şişirdi');
  bag.kapat();
}

/* ---------- 4. skor türevdir ---------- */
head('4) Skor ham metrikten türer');
{
  const bag = yeni();
  const a = bag.aday.olustur('a@b.co');
  const m = {}; for (const ad of motor.metrikAdlari) m[ad] = 0.8;
  const o = bag.oturum.kaydet(a.id, { metrikler: m });

  const beklenen = motor.skorla(m);
  ok(o.boyutlar.H === beklenen.dims.H, 'yazılan skor motorunkiyle uyuşmuyor');
  ok(Object.keys(o.boyutlar).length === 6, 'altı boyut yazılmadı');

  bag.ham.yaz('UPDATE boyut_skoru SET skor=1 WHERE oturum_id=?', o.id);
  ok(bag.oturum.bul(o.id).boyutlar.H === 1, 'bozma işlemedi');
  bag.oturum.yenidenSkorla(o.id);
  ok(bag.oturum.bul(o.id).boyutlar.H === beklenen.dims.H, 'yeniden skorlama ham metrikten kurtaramadı');

  /* M10: tutarlılık skorla birlikte yazılmalı ve güvenden ayrı durmalı. */
  const okunan = bag.oturum.bul(o.id);
  ok(okunan.tutarlilik && Object.keys(okunan.tutarlilik).length === 6, 'tutarlılık altı boyut için yazılmadı');
  for (const b3 of motor.boyutlar) {
    const t = okunan.tutarlilik[b3];
    ok(t === null || (t >= 0 && t <= 1), b3 + ': tutarlılık 0-1 dışında (' + t + ')');
    ok(okunan.kaynakSayisi[b3] === null || okunan.kaynakSayisi[b3] >= 0, b3 + ': kaynak sayısı bozuk');
  }

  const r = bag.oturum.raporOlustur(o.id, { arketip: 'kasif', guven: 0.81 });
  ok(/^[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(r.dogrulamaKodu), 'doğrulama kodu biçimi bozuk: ' + r.dogrulamaKodu);
  ok(bag.oturum.raporKodla(r.dogrulamaKodu).oturumId === o.id, 'kodla rapor bulunamadı');

  /* Rapor bir kez üretilir: tekrar çağrı yayımlanmış kodu değiştirmemeli. */
  const r2 = bag.oturum.raporOlustur(o.id, { arketip: 'baska', guven: 0.2 });
  ok(r2.dogrulamaKodu === r.dogrulamaKodu, 'tekrar çağrı doğrulama kodunu değiştirdi');
  ok(r2.arketip === 'kasif', 'tekrar çağrı raporu ezdi');
  bag.kapat();
}

/* ---------- 5. rıza ---------- */
head('5) Rıza tarihli ve sürümlü');
{
  const bag = yeni();
  const a = bag.aday.olustur('a@b.co');
  ok(bag.riza.verdiMi(a.id, 'havuz') === false, 'rıza yokken verilmiş sayıldı');

  bag.riza.kaydet(a.id, 'havuz', true, '1', 1000);
  ok(bag.riza.verdiMi(a.id, 'havuz') === true, 'rıza kaydedilmedi');

  bag.riza.kaydet(a.id, 'havuz', false, '1', 2000);      // geri çekme
  ok(bag.riza.verdiMi(a.id, 'havuz') === false, 'geri çekme işlemedi');
  ok(bag.riza.gecmis(a.id, 'havuz').length === 2, 'eski rıza satırı ezildi — ispat kayboldu');
  ok(bag.riza.gecmis(a.id, 'havuz')[0].metinSurumu === '1', 'metin sürümü saklanmadı');

  atar(() => bag.riza.kaydet(a.id, 'havuz', true, ''), 'sürümsüz rıza kabul edildi');
  atar(() => bag.riza.kaydet(a.id, 'baskabirsey', true, '1'), 'bilinmeyen rıza türü kabul edildi');
  bag.kapat();
}

/* ---------- 6. silme = bağı koparmak ---------- */
head('6) Silme bağı koparıyor');
{
  const bag = yeni();
  const a = bag.aday.olustur('silinecek@example.com');
  bag.aday.profilGuncelle(a.id, { ad: 'Buğra', sehir: 'İzmir', egitim: 'ma',
                                  yasAraligi: '2534', telefon: '05321112233' });
  bag.riza.kaydet(a.id, 'havuz', true, '1');
  const m = {}; for (const ad of motor.metrikAdlari) m[ad] = 0.6;
  const o = bag.oturum.kaydet(a.id, { metrikler: m, basladiAt: Date.UTC(2026, 2, 15) });
  bag.oturum.raporOlustur(o.id, { arketip: 'x', guven: 0.7 });

  const disa = bag.silme.disaAktar(a.id);
  ok(disa && disa.oturumlar.length === 1 && disa.riza.length === 1, 'KVKK dışa aktarma eksik');

  const sonuc = bag.silme.adayiSil(a.id);
  ok(sonuc.silindi && sonuc.anonimlestirilen === 1, 'silme raporu yanlış');

  /* Kimlik tarafında hiçbir iz kalmamalı. */
  ok(bag.aday.bul(a.id) === null, 'aday satırı kaldı');
  ok(bag.aday.epostayla('silinecek@example.com') === null, 'e-posta hâlâ bulunuyor');
  for (const t of ['oturum','ham_metrik','boyut_skoru','rapor','riza','cihaz_bilgisi','aday_rol']) {
    ok(bag.ham.tek('SELECT COUNT(*) c FROM ' + t).c === 0, t + ' tablosunda kalıntı var');
  }

  /* Ölçüm anonim olarak duruyor ama kişiye geri dönülemiyor. */
  const an = bag.ham.hepsi('SELECT * FROM anonim_olcum');
  ok(an.length === 1, 'anonim ölçüm yazılmadı');
  const kayit = an[0];
  ok(kayit.id !== o.id && kayit.id !== a.id, 'anonim kayıt eski id\'yi taşıyor');
  ok(kayit.bolge === 'ege' && !/izmir/i.test(JSON.stringify(kayit)), 'tam şehir anonim kayda sızdı');
  ok(kayit.ay === '2026-03', 'ay yerine tam zaman damgası saklandı: ' + kayit.ay);
  ok(kayit.yas_araligi === '2534' && kayit.egitim === 'ma', 'kaba kovalar kaybolmuş');
  const metin = JSON.stringify(kayit);
  for (const iz of ['Buğra', 'silinecek@example.com', '+905321112233', a.id, o.id]) {
    ok(metin.indexOf(iz) < 0, 'anonim kayıtta kimlik izi: ' + iz);
  }
  ok(Object.keys(JSON.parse(kayit.metrikler)).length === motor.metrikAdlari.length, 'anonim metrikler eksik');

  /* Anonim tablonun kimliğe giden hiçbir yabancı anahtarı olmamalı. */
  ok(bag.ham.hepsi('PRAGMA foreign_key_list(anonim_olcum)').length === 0,
     'anonim_olcum bir tabloya bağlı — anonim değil');
  bag.kapat();
}

/* ---------- 7. bütünlük ---------- */
head('7) Bütünlük kısıtları');
{
  const bag = yeni();
  ok(bag.ham.tek('PRAGMA foreign_keys').foreign_keys === 1, 'yabancı anahtarlar kapalı');

  const a = bag.aday.olustur('a@b.co');
  const o = bag.oturum.kaydet(a.id, { metrikler: {} });

  atar(() => bag.ham.yaz('INSERT INTO ham_metrik (oturum_id, ad, deger) VALUES (?,?,?)', 'yok', 'k_honest', 0.5),
       'olmayan oturuma metrik yazıldı');
  atar(() => bag.ham.yaz('INSERT INTO ham_metrik (oturum_id, ad, deger) VALUES (?,?,?)', o.id, 'x', 5),
       '0-1 dışındaki metrik kabul edildi');
  atar(() => bag.ham.yaz('INSERT INTO boyut_skoru (oturum_id, boyut, skor, ham, guven) VALUES (?,?,?,?,?)',
       o.id, 'Z', 50, 0.5, 1), 'geçersiz boyut kabul edildi');
  atar(() => bag.ham.yaz('INSERT INTO aday (id, eposta, olusturuldu_at, guncellendi_at) VALUES (?,?,?,?)',
       'x', 'a@b.co', 1, 1), 'mükerrer e-posta kabul edildi');

  /* Hiçbir yabancı anahtar e-postaya bağlı olmamalı (B1 bitti kriteri). */
  for (const t of ['oturum','aday_rol','aday_sektor','riza']) {
    for (const fk of bag.ham.hepsi('PRAGMA foreign_key_list(' + t + ')')) {
      ok(fk.to === 'id', t + '.' + fk.from + ' -> ' + fk.table + '.' + fk.to + ' (id olmalı)');
    }
  }
  ok(bag.ham.tek("SELECT COUNT(*) c FROM pragma_table_info('anonim_olcum') WHERE name LIKE '%eposta%' OR name LIKE '%aday%'").c === 0,
     'anonim_olcum kimlik sütunu taşıyor');
  bag.kapat();
}

console.log('\n' + (fails ? '✗ db-test: ' + fails + '/' + checks + ' kontrol başarısız'
                          : '✓ db-test: ' + checks + ' kontrol, hepsi geçti'));
process.exit(fails ? 1 : 0);
