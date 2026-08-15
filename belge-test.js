#!/usr/bin/env node
/* belge-test.js — BELGELER KODA UYUYOR MU (görev 19).

   ── NİYE BİR TEST ───────────────────────────────────────────────────────────
   Görev 19 "belgeleri güncelle" diyordu. Bir kez güncellemek işe yaramaz:
   belgeler her oturumda biraz daha eskir ve eskidiklerini kimse fark etmez.
   Görev 18'de tam da bu çıktı — README üç yerde "29 sayı" diyordu, gerçek sayı
   33'tü; ROADMAP "sunucu skorlama yapmaz" diyordu, sunucu skorluyordu.

   Yanlış belge yalnız zaman kaybettirmez: bir sonraki oturum ona GÜVENEREK
   karar verir. "Sunucu skorlamıyor" diye okuyup istemci skoruna güvenen bir
   uç yazmak bir günlük iş değil, bir güvenlik açığıdır.

   ── NE DENETLENİR, NE DENETLENMEZ ───────────────────────────────────────────
   Denetlenen: SAYILABİLİR iddialar — metrik tablosu, uç listesi, dosya
   haritası, test listesi, görev sayacı. Bunlar makine tarafından doğrulanabilir
   ve sessizce eskiyen tam olarak bunlardır.

   Denetlenmeyen: anlatı, gerekçe, ton. "Neden böyle yaptık" bölümlerinin doğru
   kalması hâlâ insanın işi — ve bu test o işi yaptığı yanılsaması vermemeli.

   ROADMAP.md bilerek kapsam dışı: o bir GEÇMİŞ kaydı. İçinde "o tarihte 30
   metrik" gibi doğru-ama-eski cümleler olmalı. Yaşayan iki belge README.md ve
   SOZLESME.md'dir; sayı iddiaları orada denetlenir. */

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const motor = require('./server/motor.js');
const { createRoutes } = require('./server/app.js');

const KOK = __dirname;
const oku = (p) => fs.readFileSync(path.join(KOK, p), 'utf8');

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } }
function head(s) { console.log('\n' + s); }

const README = oku('README.md');
const SOZLESME = oku('SOZLESME.md');
const GOREVLER = oku('GOREVLER.md');

/* ---------- 1. metrik sözleşmesi ---------- */
head('1) Metrik tablosu koda uyuyor mu');

const oyunMetrikleri = {};
for (const [ad, spec] of Object.entries(motor.GH.METRICS)) {
  (oyunMetrikleri[spec.game] || (oyunMetrikleri[spec.game] = [])).push(ad);
}

/* SOZLESME.md'deki tabloyu ayrıştır: | oyun | metrik, metrik, ... | */
const tablo = {};
for (const satir of SOZLESME.split('\n')) {
  const m = /^\|\s*([a-zçğıöşü]+)\s*\|\s*(.+?)\s*\|\s*$/.exec(satir);
  if (!m || m[1] === 'Oyun') continue;
  if (!oyunMetrikleri[m[1]]) continue;
  tablo[m[1]] = m[2].split(',').map(x => x.replace(/\*/g, '').trim()).filter(Boolean);
}

ok(Object.keys(tablo).length === motor.GH.GAMES_ORDER.length,
   'SOZLESME.md metrik tablosunda ' + Object.keys(tablo).length + ' oyun var, ' +
   motor.GH.GAMES_ORDER.length + ' bekleniyordu');

for (const oyun of motor.GH.GAMES_ORDER) {
  const kod = (oyunMetrikleri[oyun] || []).slice().sort();
  const belge = (tablo[oyun] || []).slice().sort();
  const eksik = kod.filter(x => belge.indexOf(x) < 0);
  const fazla = belge.filter(x => kod.indexOf(x) < 0);
  ok(eksik.length === 0, oyun + ': tabloda EKSİK metrik → ' + eksik.join(', '));
  ok(fazla.length === 0, oyun + ': tabloda OLMAYAN metrik yazılı → ' + fazla.join(', '));
}

/* Sayı iddiaları: yaşayan iki belgede geçen "NN metrik" / "NN sayı" doğru mu. */
const N = motor.metrikAdlari.length;
for (const [ad, metin] of [['README.md', README], ['SOZLESME.md', SOZLESME]]) {
  for (const m of metin.matchAll(/(\d+)\s*(?:ham\s+)?(metrik|sayı|sayıdır|sayıyı)\b/g)) {
    const sayi = Number(m[1]);
    /* Oyun sayısı, boyut sayısı gibi küçük sayılar bu kalıba düşmesin. */
    if (sayi < 10) continue;
    ok(sayi === N, ad + ': "' + m[0] + '" yazıyor, gerçek sayı ' + N);
  }
}

/* ---------- 2. uç listesi ---------- */
head('2) README uç tablosu gerçek rotalara uyuyor mu');

const rotalar = new Set(createRoutes().desenler().map(r => r.desen));
ok(rotalar.size > 15, 'rota toplayıcı çalışmadı (' + rotalar.size + ' rota)');

for (const yol of rotalar) {
  /* Tabloda `/api/x` ya da `/api/x/:id` biçiminde geçmeli. Parametre adı
     belgede farklı yazılmış olabilir; kök yolu arıyoruz. */
  const kok = yol.replace(/\/:[^/]+/g, '');
  ok(README.indexOf(kok) >= 0, 'README uç tablosunda YOK: ' + yol);
}

/* Ters yön: belgede olup kodda olmayan uç (silinmiş ama yazısı kalmış). */
for (const m of README.matchAll(/`(\/api\/[a-z0-9/:\-?=,.]+)`/g)) {
  const yol = m[1].split('?')[0].replace(/\/:[^/]+/g, '');
  const varMi = [...rotalar].some(r => r.replace(/\/:[^/]+/g, '') === yol);
  ok(varMi, 'README kodda olmayan bir uç anlatıyor: ' + m[1]);
}

/* ---------- 3. dosya haritası ---------- */
head('3) SOZLESME.md dosya haritası diski anlatıyor mu');

function dosyalar(dizin, uzantilar) {
  return fs.readdirSync(path.join(KOK, dizin), { withFileTypes: true })
    .filter(d => d.isFile() && uzantilar.some(u => d.name.endsWith(u)))
    .map(d => d.name);
}

const haritaBeklenen = [
  ...dosyalar('src', ['.js', '.html']).map(x => ['src/', x]),
  ...dosyalar('panel', ['.js', '.html']).map(x => ['panel/', x]),
  ...dosyalar('server', ['.js']).map(x => ['server/', x]),
  ...dosyalar('server/db', ['.js']).map(x => ['server/db/', x]),
  ...dosyalar('server/routes', ['.js']).map(x => ['server/routes/', x]),
  ...dosyalar('.', ['.js']).map(x => ['', x])
];

for (const [dizin, ad] of haritaBeklenen) {
  /* 60..70-*.js gibi aralık gösterimleri var; oyun dosyalarını ayrı ele al. */
  if (/^6[02468]-|^70-/.test(ad) && dizin === 'src/') {
    ok(SOZLESME.indexOf('60..70-*.js') >= 0 || SOZLESME.indexOf(ad) >= 0,
       'SOZLESME.md dosya haritasında yok: ' + dizin + ad);
    continue;
  }
  ok(SOZLESME.indexOf(ad) >= 0, 'SOZLESME.md dosya haritasında yok: ' + dizin + ad);
}

/* Ters yön: haritada yazan ama diskte olmayan dosya. */
/* dist/ çıktıları kaynak değil, derleme sonucudur — haritada adı geçer. */
const URETILEN = ['index.html', 'panel.html'];
for (const m of SOZLESME.matchAll(/\b([a-z0-9\-]+\.(?:js|sql|html))\b/g)) {
  const ad = m[1];
  if (ad.indexOf('*') >= 0 || URETILEN.indexOf(ad) >= 0) continue;
  const varMi = haritaBeklenen.some(([, x]) => x === ad) ||
                fs.existsSync(path.join(KOK, 'server/db/gocler', ad));
  ok(varMi, 'SOZLESME.md diskte olmayan bir dosya anlatıyor: ' + ad);
}

/* docs/ içinde adı geçen her belge gerçekten var mı. */
for (const belge of [README, SOZLESME]) {
  for (const m of belge.matchAll(/docs\/([a-z0-9\-]+\.md)/g)) {
    ok(fs.existsSync(path.join(KOK, 'docs', m[1])), 'olmayan belgeye bağlantı: docs/' + m[1]);
  }
}

/* ---------- 4. test listesi ---------- */
head('4) README test listesi test.js ile aynı mı');

const testZinciri = [...oku('test.js').matchAll(/\['([a-z\-]+\.js)',/g)].map(m => m[1]);
ok(testZinciri.length >= 12, 'test.js adımları okunamadı (' + testZinciri.length + ')');
for (const t of testZinciri) {
  if (t === 'build.js') continue;
  ok(README.indexOf(t) >= 0, 'README test listesinde YOK: ' + t);
  ok(SOZLESME.indexOf(t) >= 0, 'SOZLESME.md dosya haritasında test yok: ' + t);
}

/* ---------- 5. görev sayacı ---------- */
head('5) GOREVLER.md kendi durumunu doğru anlatıyor mu');

const bitmis = [...GOREVLER.matchAll(/^- \[x\] \*\*(\d+)\./gm)].map(m => Number(m[1]));
const bekleyen = [...GOREVLER.matchAll(/^- \[ \] \*\*(\d+)\./gm)].map(m => Number(m[1]));
const toplam = bitmis.length + bekleyen.length;

ok(toplam === 19, 'GOREVLER.md ' + toplam + ' görev sayıyor, 19 olmalı');
ok(README.indexOf(toplam + ' görev') >= 0, 'README görev sayısını ' + toplam + ' demiyor');

const sonrakiBolum = GOREVLER.slice(GOREVLER.indexOf('## Sonraki adım'));
if (bekleyen.length) {
  const ilk = Math.min(...bekleyen);
  ok(new RegExp('Görev ' + ilk + '\\b').test(sonrakiBolum),
     '"Sonraki adım" ilk işaretsiz görevi (Görev ' + ilk + ') göstermiyor');
} else {
  ok(/[Ll]iste bitti/.test(sonrakiBolum),
     'bütün görevler bitti ama "Sonraki adım" hâlâ bir görev gösteriyor');
}

/* ---------- 6. yasak dil ---------- */
head('6) Belgelerde ölçüm gücünü abartan dil var mı');

for (const [ad, metin] of [['README.md', README], ['SOZLESME.md', SOZLESME]]) {
  for (const yasak of ['yüzdelik dilim', 'bilimsel olarak kanıtlanmış', 'doğrulanmış ölçüm',
                       '%100 doğru', 'işe alınmalı olan aday']) {
    ok(metin.indexOf(yasak) < 0, ad + ': ölçüm gücünü abartan ifade → "' + yasak + '"');
  }
}
/* Doğrulama çalışmasının YAPILMADIĞI her iki belgede de yazılı olmalı. */
ok(/[Dd]oğrulama çalışması/.test(README) || /M12/.test(README),
   'README doğrulama çalışmasının yapılmadığını hiç söylemiyor');

console.log('\n' + (fails ? '✗ belge-test: ' + fails + '/' + checks + ' kontrol başarısız'
                          : '✓ belge-test: ' + checks + ' kontrol, hepsi geçti'));
process.exit(fails ? 1 : 0);
