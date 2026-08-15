#!/usr/bin/env node
/* bot-test.js — bot altı oyunu sonuna kadar oynar, metrikleri doğrular.
   Gerçek oyun mantığını sürer (act/update), çizime hiç dokunmaz.
   Ayrıca sözleşme denetimi yapar: SOZLESME.md tablosu ile GH.METRICS aynı mı. */


let fails = 0, checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) { fails++; console.log('  ✗ ' + msg); }
}
function head(s) { console.log('\n' + s); }

/* ---------- sözleşme: SOZLESME.md'deki tablo ---------- */
const CONTRACT = {
  kasa: ['k_honest', 'k_consistency', 'k_restraint', 'k_precision'],
  nabiz: ['n_push', 'n_reactivity', 'n_caution', 'n_heedWarning', 'n_steadiness'],
  kalabalik: ['x_crowd', 'x_solitude', 'x_stage', 'x_initiative', 'x_roam', 'x_yield', 'x_novelty'],
  denge: ['a_forgive', 'a_retaliate', 'a_generosity', 'a_patience', 'a_exploit', 'a_voice'],
  sira: ['c_accuracy', 'c_verify', 'c_plan', 'c_persist', 'c_haste'],
  kesif: ['o_explore', 'o_resilience', 'o_aesthetic', 'o_variety', 'o_routine', 'o_respect']
};
const TOTAL = 33;

/* Motor yükleme ve bot oyuncuları `bot-oyuncu.js`de — `hiz-test.js` de
   aynısını kullanıyor. İki kopya tutmak, biri değişince sessizce ayrışırdı. */
const fs = require('fs');
const path = require('path');
const { motoruYukle, oyuncular, PROFILLER, dikkatsizOyun } = require('./bot-oyuncu.js');

const GH = motoruYukle();
const PROFILES = PROFILLER;
const PLAYERS = oyuncular(GH);

/* ---------- 1. sözleşme denetimi ---------- */
head('1) Metrik sözleşmesi');
const names = Object.keys(GH.METRICS);
ok(names.length === TOTAL, TOTAL + ' metrik bekleniyor, ' + names.length + ' bulundu');

for (const game in CONTRACT) {
  const got = GH.metricsOf(game).sort();
  const want = CONTRACT[game].slice().sort();
  ok(JSON.stringify(got) === JSON.stringify(want),
    game + ' metrikleri sözleşmeyle uyuşmuyor:\n     beklenen ' + want.join(',') + '\n     bulunan  ' + got.join(','));
}
for (const n of names) {
  const sp = GH.METRICS[n];
  ok(sp.dir === '+' || sp.dir === '-', n + ': yön (+/-) eksik');
  ok(sp.w && Object.keys(sp.w).length > 0, n + ': boyut ağırlığı yok');
  for (const d in sp.w) ok(GH.DIMS.indexOf(d) >= 0, n + ': bilinmeyen boyut ' + d);
}
console.log('   sözleşme: ' + names.length + ' metrik, ' + Object.keys(CONTRACT).length + ' oyun');

/* ---------- 3. altı oyunu sonuna kadar oyna ---------- */
head('2) Bot altı oyunu oynuyor');
const results = {};
for (const pname in PROFILES) {
  const p = PROFILES[pname];
  GH.Session.reset();
  const all = {};
  for (const game of GH.GAMES_ORDER) {
    const m = PLAYERS[game](p, 0);
    ok(m && typeof m === 'object', pname + '/' + game + ': oyun bitmedi (metrik gelmedi)');
    if (!m) continue;
    const want = CONTRACT[game];
    for (const key of want) {
      ok(key in m, pname + '/' + game + ': ' + key + ' üretilmedi');
      const v = m[key];
      // null geçerlidir: "bu davranış gözlenmedi" (E1)
      const isNum = typeof v === 'number' && isFinite(v);
      ok(isNum || v === null, pname + '/' + game + '/' + key + ': sayı ya da null olmalı (' + v + ')');
      if (isNum) ok(v >= 0 && v <= 1, pname + '/' + game + '/' + key + ': 0-1 dışında (' + v + ')');
    }
    for (const key in m) ok(want.indexOf(key) >= 0, pname + '/' + game + ': sözleşmede olmayan metrik ' + key);
    Object.assign(all, m);
    GH.Session.putAll(m);
  }
  ok(Object.keys(all).length === TOTAL, pname + ': ' + TOTAL + ' metrik bekleniyor, ' + Object.keys(all).length + ' üretildi');
  const nulls = Object.keys(all).filter(k => all[k] === null);
  ok(nulls.length <= 3, pname + ': normal oyunda çok fazla ölçüm oluşmadı: ' + nulls.join(', '));
  results[pname] = GH.Hexaco.score(GH.Session.metrics);
  const d = results[pname].dims;
  console.log('   ' + pname.padEnd(10) + ' H' + String(d.H).padStart(3) + ' E' + String(d.E).padStart(3) +
    ' X' + String(d.X).padStart(3) + ' A' + String(d.A).padStart(3) +
    ' C' + String(d.C).padStart(3) + ' O' + String(d.O).padStart(3) +
    '  güven ' + results[pname].confidence);
}

/* ---------- 4. skorlama sağlığı ---------- */
head('3) Skorlama');
for (const pname in results) {
  const r = results[pname];
  for (const d of GH.DIMS) {
    ok(r.dims[d] >= 0 && r.dims[d] <= 100, pname + '/' + d + ': 0-100 dışında');
  }
  ok(r.present >= TOTAL - 3, pname + ': metriklerin çoğu motora ulaşmadı (' + r.present + '/' + TOTAL + ')');
  ok(r.confidence > 0.85, pname + ': güven beklenenden düşük (' + r.confidence + ')');
  for (const d of GH.DIMS) {
    ok(r.dimConfidence[d] > 0.5, pname + '/' + d + ': boyut güveni düşük (' + r.dimConfidence[d] + ')');
  }
}

/* E1: eksik metrik boyut ortalamasına GİRMEMELİ.
   Bir metriği null yapmak, o metriğin beslemediği boyutu değiştirmemeli. */
head('3b) Eksik ölçüm ele alma (E1)');
{
  const base = Object.assign({}, GH.Session.metrics);
  const a = GH.Hexaco.score(base);
  const mutated = Object.assign({}, base);
  mutated.a_forgive = null;                       // yalnızca A'yı besler
  const b = GH.Hexaco.score(mutated);
  ok(b.dims.C === a.dims.C && b.dims.O === a.dims.O,
    'a_forgive silinince ilgisiz boyutlar değişti');
  ok(b.dimConfidence.A < a.dimConfidence.A,
    'eksik metrik A boyutunun güvenini düşürmedi');
  const half = {};
  for (const k in base) half[k] = null;
  const c = GH.Hexaco.score(half);
  ok(c.confidence === 0, 'hiç ölçüm yokken güven 0 olmalı (' + c.confidence + ')');
  ok(c.low === true, 'hiç ölçüm yokken düşük güven bayrağı yanmalı');
  for (const d of GH.DIMS) ok(c.dims[d] === 50, 'ölçüm yokken ' + d + ' 50 olmalı');
}

/* profiller birbirinden ayrışmalı: aynı skoru veren iki profil ölçüm yapmıyor demektir */
const names2 = Object.keys(results);
let maxDiff = 0;
for (let i = 0; i < names2.length; i++) {
  for (let j = i + 1; j < names2.length; j++) {
    let diff = 0;
    for (const d of GH.DIMS) diff += Math.abs(results[names2[i]].dims[d] - results[names2[j]].dims[d]);
    maxDiff = Math.max(maxDiff, diff);
    ok(diff > 0, names2[i] + ' ile ' + names2[j] + ' aynı skoru verdi — ölçüm ayrışmıyor');
  }
}
console.log('   profiller arası en büyük toplam fark: ' + maxDiff);

/* yönler çalışıyor mu: cesur profil temkinliden daha düşük C beklenir */
ok(results.cesur.dims.C < results.temkinli.dims.C,
  'cesur profil temkinliden düşük C üretmeli (' + results.cesur.dims.C + ' vs ' + results.temkinli.dims.C + ')');
ok(results.cesur.dims.X > results.temkinli.dims.X,
  'cesur profil temkinliden yüksek X üretmeli (' + results.cesur.dims.X + ' vs ' + results.temkinli.dims.X + ')');
ok(results.temkinli.dims.H > results.cesur.dims.H,
  'temkinli profil cesurdan yüksek H üretmeli (' + results.temkinli.dims.H + ' vs ' + results.cesur.dims.H + ')');

/* ---------- 5. rapor ---------- */
head('4) Rapor');
for (const pname in results) {
  const rep = GH.Report.build(GH.Session.metrics, { roles: ['dev'] });
  ok(!!rep.archetype, pname + ': arketip üretilmedi');
  ok(rep.near.length === 3, pname + ': üç yakın rol beklenir');
  ok(rep.strengths.length === 3, pname + ': üç güçlü yan beklenir');
  ok(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(rep.code), pname + ': rapor kodu biçimi bozuk (' + rep.code + ')');
  break;
}
ok(Object.keys(GH.Report.ARCHETYPES).length === 30, '30 arketip beklenir, ' + Object.keys(GH.Report.ARCHETYPES).length + ' var');
ok(GH.Report.ROLES.length === 14, '14 rol ailesi beklenir, ' + GH.Report.ROLES.length + ' var');

/* ---------- 6. i18n: her dize TR ve EN'de var mı ---------- */
head('5) i18n');
const tr = Object.keys(GH.I18N.dict.tr), en = Object.keys(GH.I18N.dict.en);
const missEn = tr.filter(k => en.indexOf(k) < 0);
const missTr = en.filter(k => tr.indexOf(k) < 0);
ok(missEn.length === 0, 'EN karşılığı olmayan anahtarlar: ' + missEn.join(', '));
ok(missTr.length === 0, 'TR karşılığı olmayan anahtarlar: ' + missTr.join(', '));
console.log('   ' + tr.length + ' anahtar, iki dilde');

/* ---------- 7. M1 sözlüğü koda uyuyor mu ---------- */
head('6) Metrik sözlüğü (docs/metrics.md)');
const DOC = path.join(__dirname, 'docs', 'metrics.md');
if (!fs.existsSync(DOC)) {
  ok(false, 'docs/metrics.md yok');
} else {
  const doc = fs.readFileSync(DOC, 'utf8');
  for (const n of names) {
    ok(doc.indexOf('`' + n + '`') >= 0, 'sözlükte tanımı yok: ' + n);
  }
  // sözlükte olup kodda olmayan metrik adı var mı
  const mentioned = (doc.match(/`([kn xaco]_[A-Za-z]+)`/g) || [])
    .map(s => s.replace(/`/g, ''));
  for (const m of mentioned) {
    ok(names.indexOf(m) >= 0, 'sözlükte kodda olmayan metrik geçiyor: ' + m);
  }
  // her boyut için ters indeks başlığı var mı
  for (const d of GH.DIMS) {
    ok(new RegExp('###\\s*' + d + '\\s*[—-]').test(doc), 'boyut dizininde ' + d + ' yok');
  }
  // M2 kapsama belgesi de sözleşmeyle tutarlı olmalı
  const COV = path.join(__dirname, 'docs', 'coverage.md');
  ok(fs.existsSync(COV), 'docs/coverage.md yok (M2)');
  console.log('   sözlük: ' + TOTAL + ' metriğin tamamı belgelenmiş');
}

/* ---------- 8. M9: dikkatsiz oyun tespiti ---------- */
head('7) Dikkatsiz oyun tespiti (M9)');
{
  /* Dedektörün iki işi var ve ikisi de gerekli: yakalamayan bir dedektör işe
     yaramaz — herkesi yakalayan daha kötüdür. */

  GH.Session.reset();
  const ham = dikkatsizOyun(GH);
  const sureler = {};
  for (const g of GH.GAMES_ORDER) { sureler[g] = ham['__sure_' + g]; delete ham['__sure_' + g]; }

  const d = GH.Dikkat.degerlendir(ham, sureler);
  ok(d.gecersiz === true, 'dikkatsiz oyuncu yakalanmadı (işaretler: ' + d.isaretler.join(',') + ')');
  ok(d.isaretler.length >= GH.KAL.dikkat.isaretEsigi, 'işaret sayısı eşiğin altında');
  for (const i of d.isaretler) {
    ok(!!GH.I18N.dict.tr[GH.Dikkat.sebepAnahtari(i)], i + ': gerekçe metni yok (TR)');
    ok(!!GH.I18N.dict.en[GH.Dikkat.sebepAnahtari(i)], i + ': gerekçe metni yok (EN)');
  }
  console.log('   yakalandı: ' + d.isaretler.join(', '));

  /* Normal profiller yakalanMAMALI — yanlış pozitif dedektörü işe yaramaz kılar. */
  for (const pname in PROFILES) {
    GH.Session.reset();
    const m = {}, sure = {};
    for (const oyun of GH.GAMES_ORDER) {
      Object.assign(m, PLAYERS[oyun](PROFILES[pname], 0) || {});
      /* Bot gerçek süre üretmiyor; dikkatli bir oyuncunun harcayacağı süre
         tasarlanan sürenin bu mertebesindedir. */
      sure[oyun] = GH.Dikkat.tasarlananSure(oyun) * 0.9;
    }
    const r = GH.Dikkat.degerlendir(m, sure);
    ok(r.gecersiz === false, pname + ': dikkatli oyuncu yanlışlıkla geçersiz sayıldı (' + r.isaretler.join(',') + ')');
  }

  /* Hiç oynanmamış oturumdan rapor çıkmamalı. */
  ok(GH.Dikkat.degerlendir({}, {}).gecersiz === true, 'boş oturum geçersiz sayılmadı');

  /* Tasarlanan süre oyunun kendi CFG'sinden okunmalı, kopyalanmamalı. */
  for (const oyun of GH.GAMES_ORDER) {
    ok(GH.Dikkat.tasarlananSure(oyun) > 0, oyun + ': tasarlanan süre hesaplanamıyor');
  }
  console.log('   dört normal profil temiz');
}

/* ---------- 9. M10: iç tutarlılık ---------- */
head('8) İç tutarlılık (M10)');
{
  /* Tutarlılık, GÜVENDEN farklı bir soruyu cevaplar. Test bunu ayırt edebilmeli:
     tam güvenle ölçülmüş ama kaynakları uyuşmayan bir oturum kurulabiliyor mu? */

  const tumu = {};
  for (const ad of names) tumu[ad] = 0.5;

  /* 1. Her şey ortada: kaynaklar tam uyuşur. */
  const uyumlu = GH.Hexaco.tutarlilik(tumu);
  for (const d of GH.DIMS) {
    ok(uyumlu[d] === null || uyumlu[d] > 0.9, d + ': aynı değerde tutarlılık düşük çıktı (' + uyumlu[d] + ')');
  }
  ok(uyumlu.dusukBoyutlar.length === 0, 'aynı değerlerde tutarsızlık bildirildi');

  /* 2. Her boyut en az iki OYUNDAN ölçülebilmeli — M4'ün karşılığı budur.
        Tek kaynaklı boyutta tutarlılık null olur ve rapor bunu söyleyemez. */
  for (const d of GH.DIMS) {
    ok(uyumlu.ayrinti[d].kaynakSayisi >= GH.KAL.tutarlilik.enAzKaynak,
       d + ': yalnızca ' + uyumlu.ayrinti[d].kaynakSayisi + ' kaynaktan ölçülüyor — tutarlılık hesaplanamaz');
  }

  /* 3. Bir kaynağı gerçekten ayrıştır: A boyutunu `denge` "en yüksek",
        diğer kaynaklar "en düşük" desin. Ham değeri 1 yapmak yetmez —
        ters yönlü (dir '-') metrikler birbirini götürür, bu yüzden YÖN
        hesaba katılarak kuruluyor. */
  function ayristir(boyut, yuksekOyun) {
    const out = Object.assign({}, tumu);
    for (const ad in GH.METRICS) {
      const spec = GH.METRICS[ad];
      if (!spec.w[boyut]) continue;
      const istenen = spec.game === yuksekOyun ? 1 : 0;      // yön düzeltilmiş hedef
      out[ad] = spec.dir === '-' ? 1 - istenen : istenen;
    }
    return out;
  }
  const bozuk = ayristir('A', 'denge');
  const bozukT = GH.Hexaco.tutarlilik(bozuk);
  ok(bozukT.A < uyumlu.A, 'bir kaynak ayrışınca A tutarlılığı düşmedi (' + bozukT.A + ')');
  ok(bozukT.dusukBoyutlar.indexOf('A') >= 0, 'ayrışan kaynak tutarsızlık olarak bildirilmedi');

  /* 4. Tutarlılık GÜVENDEN bağımsız: bozuk oturumda güven hâlâ tam. */
  const sk = GH.Hexaco.score(bozuk);
  ok(sk.confidence > 0.95, 'kurgu bozuk: bu oturumun güveni tam olmalıydı');
  ok(bozukT.A < GH.KAL.tutarlilik.esik,
     'tam güvenli ama ayrışan oturumda tutarlılık eşiğin altına inmedi — iki ölçü birbirine karışmış');

  /* 5. Ölçülmemiş metrik tutarlılığı bozmaz, yalnız kaynak sayısını düşürür.
        Tek kaynak kalırsa değer NULL olur — "uyuşmuyor" değil, "sorulamaz".
        0 ile doldurmak eksik ölçümü 0.5 ile doldurmakla aynı hata olurdu. */
  const eksik = Object.assign({}, tumu);
  for (const ad of GH.metricsOf('denge')) eksik[ad] = null;
  for (const ad of GH.metricsOf('kesif')) eksik[ad] = null;
  const eksikT = GH.Hexaco.tutarlilik(eksik);
  ok(eksikT.A === null, 'tek kaynak kalınca tutarlılık null olmadı (' + eksikT.A + ')');
  ok(eksikT.ayrinti.A.kaynakSayisi < uyumlu.ayrinti.A.kaynakSayisi, 'kaynak sayısı düşmedi');

  /* 6. Rapor tutarsızlığı taşıyor ve açıkça söylüyor. */
  const rap = GH.Report.build(bozuk, { roles: [] });
  ok(rap.tutarsizSayisi > 0, 'rapor tutarsızlığı taşımıyor');
  ok(rap.low === true, 'tutarsız raporda düşük güven bayrağı yanmadı');
  ok(!!GH.I18N.dict.tr['report.tutarsiz.bir'] && !!GH.I18N.dict.en['report.tutarsiz.bir'],
     'tutarsızlık metni eksik');
  console.log('   tutarsız kaynak yakalanıyor, güvenden ayrı ölçülüyor');
}

/* ---------- sonuç ---------- */
console.log('\n' + (fails === 0 ? '✓ bot-test: ' + checks + ' kontrol, hepsi geçti'
  : '✗ bot-test: ' + fails + ' hata / ' + checks + ' kontrol'));
process.exit(fails === 0 ? 0 : 1);
