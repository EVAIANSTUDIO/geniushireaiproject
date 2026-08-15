#!/usr/bin/env node
/* ornek-veri.js — 100 örnek aday + 100 sonuç (görev 12).

   ── NE İŞE YARAR ────────────────────────────────────────────────────────────
   Kurum paneli boş bir veritabanının üzerine kurulamaz: filtreleme, sıralama ve
   karşılaştırma ancak içinde insan varken tasarlanabilir. Bu betik o havuzu
   üretir.

   ── DÜRÜSTLÜK ───────────────────────────────────────────────────────────────
   Buradaki hiçbir kayıt bir insana ait DEĞİLDİR. Adaylar sentetiktir; oturumlar
   `sim-oyuncu.js` ile GERÇEK oyun mantığından geçirilerek üretilir — metrikler
   uydurulmaz, oynanır. Her kayıt `ornek=1` ile işaretlenir; gerçek veriyle
   karışması şemada engellenir, sorgularla ayıklanabilir.

   ── TUTARLILIK ──────────────────────────────────────────────────────────────
   Kimlik ile davranış rastgele eşleşmez. Önce gizli altı özellik çekilir;
   davranış ondan türetilir (M6 üreticisi), rol ailesi tercihi de ondan
   etkilenir. Yani "titiz olduğu için kalite rolü arayan" birileri havuzda
   gerçekten vardır. Rastgele eşleştirilseydi kurum paneli anlamsız bir
   gürültünün üzerine kurulurdu.

   Kullanım:
     node ornek-veri.js              100 aday ekler (varsa üstüne eklemez)
     node ornek-veri.js 250          farklı sayı
     node ornek-veri.js --sil        yalnız ÖRNEK kayıtları siler
     GH_DB=/yol/x.db node ornek-veri.js
*/

'use strict';

const CFG = require('./server/config.js');
const veri = require('./server/db');
const { motoruYukle } = require('./bot-oyuncu.js');
const { simOyun } = require('./sim-oyuncu.js');
const { gercekciOyuncu, rngYap } = require('./sim.js');

const GH = motoruYukle();

const argv = process.argv.slice(2);
const SIL = argv.includes('--sil');
const N = Number(argv.find(a => /^\d+$/.test(a))) || 100;
const TOHUM = Number((argv.find(a => a.startsWith('--tohum=')) || '').split('=')[1]) || 31071923;

/* ---------- kimlik parçaları ---------- */
/* Adlar ve şehirler yaygın olanlardan seçildi; hiçbiri gerçek bir kişiye
   işaret etmiyor. E-postalar `ornek.gh` alanında — var olmayan bir alan adı,
   yanlışlıkla posta gitmesin. */
const ADLAR = ['Ayşe', 'Mehmet', 'Elif', 'Mustafa', 'Zeynep', 'Ahmet', 'Fatma', 'Emre',
  'Merve', 'Burak', 'Selin', 'Can', 'Ece', 'Kerem', 'Deniz', 'Berk', 'İrem', 'Onur',
  'Nihan', 'Serkan', 'Gizem', 'Tolga', 'Pınar', 'Umut', 'Sibel', 'Barış', 'Esra',
  'Cem', 'Melis', 'Volkan', 'Buse', 'Kaan', 'Duygu', 'Sinan', 'Aslı', 'Ozan'];
const SOYADLAR = ['Yılmaz', 'Kaya', 'Demir', 'Çelik', 'Şahin', 'Yıldız', 'Aydın', 'Öztürk',
  'Arslan', 'Doğan', 'Kılıç', 'Aslan', 'Çetin', 'Kara', 'Koç', 'Kurt', 'Özdemir',
  'Şimşek', 'Polat', 'Erdoğan', 'Güneş', 'Bulut', 'Tekin', 'Acar'];
/* Nüfusa kabaca orantılı: İstanbul ağır bassın, Anadolu da temsil edilsin. */
const SEHIRLER = [
  ['İstanbul', 22], ['Ankara', 10], ['İzmir', 8], ['Bursa', 5], ['Antalya', 5],
  ['Konya', 3], ['Adana', 3], ['Gaziantep', 3], ['Kocaeli', 3], ['Kayseri', 2],
  ['Eskişehir', 2], ['Samsun', 2], ['Trabzon', 2], ['Denizli', 2], ['Diyarbakır', 2],
  ['Mersin', 2], ['Sakarya', 2], ['Muğla', 2], ['Erzurum', 1], ['Van', 1]
];
const EGITIM = [['hs', 18], ['assoc', 17], ['ba', 42], ['ma', 20], ['phd', 3]];
const DURUM = [['active', 45], ['open', 40], ['no', 15]];
const YAS = [['u25', 22], ['2534', 38], ['3544', 24], ['4554', 12], ['55p', 4]];
const SEKTORLER = ['bank', 'tech', 'retail', 'mfg', 'health', 'edu', 'logi',
  'constr', 'tour', 'media', 'energy', 'public', 'consult', 'other'];

/* ---------- yardımcılar ---------- */
function agirlikliSec(liste, u) {
  const toplam = liste.reduce((s, x) => s + x[1], 0);
  let esik = u * toplam;
  for (const [deger, agirlik] of liste) { esik -= agirlik; if (esik <= 0) return deger; }
  return liste[liste.length - 1][0];
}
const sec = (dizi, u) => dizi[Math.min(dizi.length - 1, Math.floor(u * dizi.length))];

/* Rol ailesi tercihi gizli özelliklerden etkilensin: rastgele eşleştirilirse
   kurum paneli anlamsız bir gürültünün üzerine kurulur. */
function rolleriSec(gizli, rng) {
  const puan = GH.Report.ROLES.map(rol => {
    const p = rol.p;
    /* Rolün profiline yakınlık + gürültü. Yakınlık tercih yaratır, gürültü
       "herkes kendine en uygun rolü arıyor" varsayımını kırar — gerçekte
       insanlar kendi örüntülerini bilmez. */
    let fark = 0;
    for (const d of GH.DIMS) fark += Math.abs(gizli[d] * 100 - p[d]);
    return { id: rol.id, skor: -fark / 6 + rng.duzgun() * 45 };
  });
  puan.sort((a, b) => b.skor - a.skor);
  const kac = 1 + Math.floor(rng.duzgun() * 3);          // 1-3 aile
  return puan.slice(0, kac).map(x => x.id);
}

/* ---------- havuzu kur ----------
   Ayrı bir fonksiyon: testler bunu bellekteki bir veritabanıyla çağırıyor.
   CLI yalnızca dosyayı açıp bunu çağırır. */
function kur(db, n, tohum, sessiz) {

  const N = n, TOHUM = tohum;
  const rng = rngYap(TOHUM);
  const t0 = Date.now();
  let yazilan = 0, gecersizSayisi = 0;
  const dagilim = { sehir: {}, egitim: {}, durum: {}, rol: {}, yas: {} };
  const boyutlar = {};
  for (const d of GH.DIMS) boyutlar[d] = [];

db.islem(() => {
  for (let i = 0; i < N; i++) {
    const { gizli, profil } = gercekciOyuncu(rng);

    const ad = sec(ADLAR, rng.duzgun()) + ' ' + sec(SOYADLAR, rng.duzgun());
    const eposta = 'ornek' + String(i + 1).padStart(3, '0') + '@ornek.gh';
    const sehir = agirlikliSec(SEHIRLER, rng.duzgun());
    const egitim = agirlikliSec(EGITIM, rng.duzgun());
    const durum = agirlikliSec(DURUM, rng.duzgun());
    const yas = agirlikliSec(YAS, rng.duzgun());
    const roller = rolleriSec(gizli, rng);
    const sektorler = rng.duzgun() < 0.7
      ? [sec(SEKTORLER, rng.duzgun())].concat(rng.duzgun() < 0.4 ? [sec(SEKTORLER, rng.duzgun())] : [])
      : [];
    /* Telefonların çoğu var ama hepsi değil — alan isteğe bağlı, panel bunu
       görmeli. Numaralar 5xx aralığında ama gerçek bir aboneye ait değil. */
    const telefon = rng.duzgun() < 0.72
      ? '0' + (500 + Math.floor(rng.duzgun() * 60)) + String(Math.floor(rng.duzgun() * 9999999)).padStart(7, '0')
      : null;

    const aday = db.aday.olustur(eposta, { ornek: true });
    db.aday.profilGuncelle(aday.id, {
      ad, sehir, egitim, durum, yasAraligi: yas, telefon,
      roller, sektorler: [...new Set(sektorler)],
      /* Havuzdakilerin çoğu doğrulanmış olsun ama hepsi değil: kuruma sunulan
         "aktif aday" sayımının doğrulanmamışları dışarıda bıraktığı görülsün. */
      epostaDogrulandi: rng.duzgun() < 0.82
    });
    db.riza.kaydet(aday.id, 'havuz', rng.duzgun() < 0.88, CFG.rizaMetinSurumu);

    /* Oturum: metrikler UYDURULMAZ, gerçek oyun mantığından geçer. */
    const tohum = (TOHUM + i * 2654435761) >>> 0;
    const metrikler = simOyun(GH, profil, tohum);
    const basladi = Date.now() - Math.floor(rng.duzgun() * 120 * 24 * 3600 * 1000);
    const oyunlar = {};
    for (const g of GH.GAMES_ORDER) {
      oyunlar[g] = Math.round(GH.Dikkat.tasarlananSure(g) * (0.55 + rng.duzgun() * 0.5));
    }

    const oturum = db.oturum.kaydet(aday.id, {
      metrikler, oyunlar, tohum,
      basladiAt: basladi,
      bittiAt: basladi + 20 * 60 * 1000,
      ornek: true,
      istemciAnahtari: 'ornek-' + tohum
    });
    if (oturum.gecersiz) gecersizSayisi++;

    db.oturum.raporOlustur(oturum.id, {
      /* Arketip anahtarı raporun kendi mantığından gelir — burada
         uydurulmaz ki panel gerçek raporla aynı şeyi göstersin. */
      arketip: GH.Report.build(metrikler, { roles: roller }).archetypeKey,
      dusukGuven: Object.values(oturum.guven).some(g => g < GH.KAL.score.minDimConfidence)
    });

    for (const d of GH.DIMS) boyutlar[d].push(oturum.boyutlar[d]);
    dagilim.sehir[sehir] = (dagilim.sehir[sehir] || 0) + 1;
    dagilim.egitim[egitim] = (dagilim.egitim[egitim] || 0) + 1;
    dagilim.durum[durum] = (dagilim.durum[durum] || 0) + 1;
    dagilim.yas[yas] = (dagilim.yas[yas] || 0) + 1;
    for (const r of roller) dagilim.rol[r] = (dagilim.rol[r] || 0) + 1;
    yazilan++;
  }
});

  /* Örnek kurum + kullanıcı: panel boş bir girişle karşılamasın.
     Kurum da `ornek=1` — gerçek kurumlarla karışmaz. */
  const kurum = db.kurum.olustur('Örnek Teknoloji A.Ş.', { ornek: true });
  const kullanici = db.kurum.kullaniciEkle(kurum.id, 'panel@ornek.gh', 'Örnek Kurum Kullanıcısı');

  return { yazilan, gecersizSayisi, dagilim, boyutlar, kurum, kullanici,
           sure: (Date.now() - t0) / 1000 };
}

/* Yalnız ÖRNEK kayıtları siler; gerçek kayıtlara dokunmaz. */
function sil(db) {
  return db.islem(() => {
    const adaylar = db.ham.hepsi('SELECT id FROM aday WHERE ornek=1');
    for (const a of adaylar) db.ham.yaz('DELETE FROM aday WHERE id=?', a.id);
    return adaylar.length;
  });
}

module.exports = { kur, sil, ADLAR, SEHIRLER, EGITIM, DURUM, YAS, SEKTORLER };

/* ---------- CLI ---------- */
if (require.main === module) {
  let db;
  try {
    db = veri.ac(CFG.dbPath, { log: m => console.log('  ' + m) });
  } catch (e) {
    console.error('HATA: ' + e.message);
    process.exit(1);
  }

  if (SIL) {
    console.log('silinen örnek aday: ' + sil(db) + ' (gerçek kayıtlara dokunulmadı)');
    db.kapat();
    process.exit(0);
  }

  const varolan = db.ham.tek('SELECT COUNT(*) c FROM aday WHERE ornek=1').c;
  if (varolan > 0) {
    console.log('veritabanında zaten ' + varolan + ' örnek aday var.');
    console.log('yeniden kurmak için: node ornek-veri.js --sil && node ornek-veri.js');
    db.kapat();
    process.exit(0);
  }

  const r = kur(db, N, TOHUM);
  const { dagilim, boyutlar, yazilan, gecersizSayisi } = r;

  const ort = a => a.reduce((x, y) => x + y, 0) / a.length;
  const ss = a => {
    const m = ort(a);
    return Math.sqrt(a.reduce((s2, v) => s2 + (v - m) * (v - m), 0) / (a.length - 1));
  };

  console.log('\n' + yazilan + ' örnek aday + ' + yazilan + ' oturum yazıldı (' + r.sure.toFixed(1) + ' sn)');
  console.log('veritabanı: ' + CFG.dbPath);
  console.log('hepsi ornek=1 ile işaretli — gerçek kayıtlarla karışmaz\n');

  console.log('boyut dağılımı (uçlar var mı):');
  for (const d of GH.DIMS) {
    const a = boyutlar[d];
    console.log('  ' + d + '  ort ' + ort(a).toFixed(1).padStart(5) + '  ss ' + ss(a).toFixed(1).padStart(4) +
      '  min ' + String(Math.min.apply(null, a)).padStart(3) + '  max ' + String(Math.max.apply(null, a)).padStart(3));
  }

  const yaz = (baslik, o) => console.log('\n' + baslik + ': ' +
    Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(' · '));
  yaz('durum', dagilim.durum);
  yaz('eğitim', dagilim.egitim);
  yaz('yaş', dagilim.yas);
  yaz('rol ailesi', dagilim.rol);
  yaz('şehir', dagilim.sehir);

  console.log('\ngeçersiz işaretli oturum: ' + gecersizSayisi + ' (M9)');
  console.log('havuz rızası veren: ' + db.ham.tek(
    "SELECT COUNT(DISTINCT aday_id) c FROM riza WHERE tur='havuz' AND verildi=1").c);
  console.log('e-postası doğrulanmış: ' + db.ham.tek('SELECT COUNT(*) c FROM aday WHERE eposta_dogrulandi=1').c);
  console.log('kurum havuzunda görünen: ' + db.kurum.havuzSayisi() +
    '  (rıza + doğrulama + geçerli oturum şartını sağlayanlar)');
  console.log('\nkurum paneli: ' + (CFG.tabanAdres || 'http://127.0.0.1:' + CFG.port) + '/panel.html');
  console.log('kurum girişi : ' + r.kullanici.eposta);

  db.kapat();
}
