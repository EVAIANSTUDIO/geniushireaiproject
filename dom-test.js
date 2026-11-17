#!/usr/bin/env node
/* dom-test.js — akış + oyun döngüsü duman testi.
   dist/index.html'i jsdom içinde açar, ekranları gezer, bir oyunu
   gerçek döngüyle çalıştırır. canvas bağlamı taklit edilir (node-canvas
   bağımlılığı dist'e girmesin diye). */

const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

let fails = 0, checks = 0;
const jsErrors = [];
function ok(cond, msg) {
  checks++;
  if (!cond) { fails++; console.log('  ✗ ' + msg); }
}
function head(s) { console.log('\n' + s); }

const DIST = path.join(__dirname, 'dist', 'index.html');
if (!fs.existsSync(DIST)) {
  console.log('✗ dist/index.html yok — önce node build.js');
  process.exit(1);
}

/* --- canvas taklidi: çizim çağrıları sessizce yutulur --- */
function stubCtx() {
  const noop = () => {};
  return new Proxy({
    canvas: null, globalAlpha: 1, fillStyle: '', strokeStyle: '', lineWidth: 1,
    font: '', textAlign: '',
    measureText: () => ({ width: 10 }),
    setTransform: noop, getContext: noop
  }, {
    get(t, k) { return (k in t) ? t[k] : noop; },
    set(t, k, v) { t[k] = v; return true; }
  });
}

const vc = new VirtualConsole();
vc.on('jsdomError', e => jsErrors.push(String(e && e.message || e)));
vc.on('error', (...a) => jsErrors.push(a.map(String).join(' ')));

const html = fs.readFileSync(DIST, 'utf8');
const dom = new JSDOM(html, {
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  virtualConsole: vc,
  beforeParse(w) {
    w.HTMLCanvasElement.prototype.getContext = function () { return stubCtx(); };
    w.HTMLElement.prototype.getBoundingClientRect = function () {
      return { left: 0, top: 0, width: 360, height: 640, right: 360, bottom: 640, x: 0, y: 0 };
    };
    // deterministik zaman: döngüyü elle süreceğiz
    w.requestAnimationFrame = () => 0;
    w.cancelAnimationFrame = () => {};
    w.scrollTo = () => {};
    w.AudioContext = undefined;
  }
});

const w = dom.window;
const d = w.document;

function click(el) { el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); }
function byText(sel, txt) {
  return Array.from(d.querySelectorAll(sel)).find(e => (e.textContent || '').trim() === txt);
}

/* Uygulama DOMContentLoaded'da açılıyor — testi ondan sonra sür. */
function ready() {
  return new Promise(res => {
    if (d.readyState === 'complete' || d.readyState === 'interactive') return res();
    w.addEventListener('DOMContentLoaded', () => res());
    w.addEventListener('load', () => res());
    setTimeout(res, 2000);
  });
}

ready().then(run).then(() => {
  console.log('\n' + (fails === 0 ? '✓ dom-test: ' + checks + ' kontrol, hepsi geçti'
    : '✗ dom-test: ' + fails + ' hata / ' + checks + ' kontrol'));
  process.exit(fails === 0 ? 0 : 1);
}).catch(e => {
  console.log('✗ dom-test çöktü: ' + (e && e.stack || e));
  process.exit(1);
});

function run() {
const GH = w.GH;

/* ---------- 1. yükleme ---------- */
head('1) Yükleme');
ok(!!GH, 'GH ad alanı yok');
ok(!!GH && !!GH.METRICS, 'GH.METRICS yok');
ok(!!GH && Object.keys(GH.METRICS).length === 33, '33 metrik yok');
ok(d.getElementById('app') !== null, '#app yok');
ok(d.getElementById('stage') !== null, '#stage yok');
ok(GH.Screens.current === 'welcome', 'açılış ekranı welcome değil (' + GH.Screens.current + ')');

/* ---------- 2. iki görsel register ayrımı ---------- */
head('2) Görsel register');
const css = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
const cut = (a, b) => {
  const i = css.indexOf(a), j = css.indexOf(b);
  return (i >= 0 && j > i) ? css.slice(i, j) : '';
};
const shellCss = cut('SHELL-START', 'SHELL-END');
const stageCss = cut('STAGE-START', 'STAGE-END');
ok(shellCss.length > 200, 'kabuk bloğu işaretlenmemiş');
ok(stageCss.length > 200, 'sahne bloğu işaretlenmemiş');
ok(css.indexOf('--void') > 0 && css.indexOf('--bg') > 0, 'iki palet de tanımlı değil');
for (const tok of ['--surface', '--ink', '--line)', '--blue']) {
  ok(stageCss.indexOf('var(' + tok) < 0, 'sahne içinde kabuk tokeni: ' + tok);
}
for (const tok of ['--void', '--panel', '--paper', '--ghost', '--lineD']) {
  ok(shellCss.indexOf('var(' + tok) < 0, 'kabukta sahne tokeni: ' + tok);
}

/* ---------- 3. akış: e-posta -> rıza -> harita ---------- */
head('3) Akış');
const email = d.getElementById('email');
ok(!!email, 'e-posta alanı yok');
email.value = 'bugra@example.com';
ok(!!d.querySelector('a[href="gizlilik.html"]'),
   'eposta kaydindan once aydinlatma sayfasi linki yok');
click(byText('button', GH.t('welcome.start')));
ok(GH.Screens.current === 'consent', 'rıza ekranına geçilmedi (' + GH.Screens.current + ')');
ok(GH.App.profile.email === 'bugra@example.com', 'e-posta normalize edilip saklanmadı');
ok(GH.API.kuyruk.every(x => x.ad !== 'kayit'), 'eposta izinlerden once kayit kuyruguna girdi');

// hatalı e-posta geçmemeli
GH.Screens.go('welcome');
d.getElementById('email').value = 'bozuk@';
click(byText('button', GH.t('welcome.start')));
ok(GH.Screens.current === 'welcome', 'geçersiz e-posta ile ilerledi');

GH.Screens.go('welcome');
d.getElementById('email').value = 'Bugra@Example.COM ';
click(byText('button', GH.t('welcome.start')));
ok(GH.App.profile.email === 'bugra@example.com', 'e-posta küçük harfe çevrilmedi');

const researchCb = d.getElementById('research');
ok(!!researchCb && researchCb.checked === false, 'arastirma riza kutusu varsayilan kapali degil');
const poolCb = d.getElementById('pool');
ok(!!poolCb, 'havuz rıza kutusu yok');
poolCb.checked = true;
click(byText('button', GH.t('consent.accept')));
ok(GH.Screens.current === 'map', 'haritaya geçilmedi');
ok(GH.App.profile.pool === true, 'rıza kaydedilmedi');
ok(GH.App.profile.research === false, 'arastirma izni sessizce verildi');
ok(GH.API.kuyruk.some(x => x.ad === 'kayit' && x.govde.aydinlatmaSurumu),
   'guncel aydinlatma surumu kayit istegine eklenmedi');
ok(GH.API.kuyruk.some(x => x.ad === 'tercihler' &&
   x.govde.havuz === true && x.govde.arastirma === false),
   'iki bagimsiz tercih tek islemde kayda hazirlanmadi');
const consent = GH.Store.get('consent', null);
ok(consent && consent.at && consent.textVersion, 'rıza kaydı tarih/sürüm içermiyor');

/* haritada altı oyun görünmeli */
ok(d.querySelectorAll('.card h3').length === 6, 'haritada altı oyun listelenmiyor');

/* ---------- 4. ölçtüğü boyutun adı görünmüyor (M11) ---------- */
head('4) Manipülasyon direnci');
const shellText = d.getElementById('app').textContent;
const forbidden = ['HEXACO', 'Dürüstlük', 'Duyarlılık', 'Dışadönüklük', 'Uyum', 'Özdisiplin', 'Açıklık'];
for (const f of forbidden) {
  ok(shellText.indexOf(f) < 0, 'harita ekranında boyut adı görünüyor: ' + f);
}

/* ---------- 5. oyun döngüsü ---------- */
head('5) Oyun döngüsü');
let doneName = null;
const started = GH.Host.start('kasa', n => { doneName = n; });
ok(started === true, 'kasa başlatılamadı');
ok(d.getElementById('stage').classList.contains('on'), 'sahne açılmadı');

/* döngüyü elle sür: gerçek update + draw çalışsın */
const g = GH.Host.games.kasa;
for (let i = 0; i < 500 && !doneName; i++) {
  GH.Host.active && g.act({ type: 'confirm', ratio: 0.5 });
  for (let k = 0; k < 20 && !doneName; k++) {
    GH.Host.elapsed += 0.05;
    if (GH.Host.active && GH.Host.active.update) GH.Host.active.update(0.05, GH.Host);
    if (GH.Host.active && GH.Host.active.draw) GH.Host.active.draw(GH.Host.ctx, GH.Host);
  }
}
ok(doneName === 'kasa', 'kasa bitmedi');
ok(!d.getElementById('stage').classList.contains('on'), 'sahne kapanmadı');
ok(GH.Screens.current === 'map', 'oyun sonrası haritaya dönülmedi');
ok(Object.keys(GH.Session.metrics).length === 4, 'kasa metrikleri oturuma yazılmadı');
ok(!!GH.Session.games.kasa, 'oyun süresi kaydedilmedi');

/* duraklatma */
GH.Host.start('nabiz', () => {});
GH.Host.pause();
ok(GH.Host.paused === true, 'duraklatma çalışmadı');
ok(d.getElementById('ov').classList.contains('on'), 'duraklatma katmanı görünmedi');
GH.Host.running = false;
d.getElementById('stage').classList.remove('on');

/* ---------- 6. form + rapor ---------- */
head('6) Form ve rapor');
/* altı oyunun metriklerini sentetik doldur, forma geç */
GH.Session.reset();
/* Sabit veri: rasgele rol metni CI sonucunu dalgalandirmasin. */
Object.keys(GH.METRICS).forEach((name, i) => GH.Session.put(name, 0.33 + (i % 7) * 0.052));
for (const gname of GH.GAMES_ORDER) GH.Session.games[gname] = { ms: 1000 };
GH.Screens.go('form');
ok(GH.Screens.current === 'form', 'form ekranı açılmadı');

const chips = d.querySelectorAll('.chips')[0].querySelectorAll('.chip');
ok(chips.length === 14, '14 rol ailesi çipi bekleniyor, ' + chips.length + ' var');
click(chips[0]); click(chips[1]); click(chips[2]); click(chips[3]);
ok(GH.App.profile.roles.length === 3, 'rol seçimi 3 ile sınırlanmadı (' + GH.App.profile.roles.length + ')');

/* eksik alanla gönderim engellenmeli */
click(byText('button', GH.t('form.submit')));
ok(GH.Screens.current === 'form', 'eksik form gönderildi');

d.getElementById('f-name').value = 'Buğra Özçelik';
d.getElementById('f-city').value = 'İstanbul';
d.getElementById('f-edu').value = 'ba';
d.getElementById('f-status').value = 'active';
d.getElementById('f-age').value = '2534';
d.getElementById('f-phone').value = '0532 111 22 33';
click(byText('button', GH.t('form.submit')));
ok(GH.Screens.current === 'report', 'rapora geçilmedi');
ok(GH.App.profile.phone === '+905321112233', 'telefon normalize edilmedi (' + GH.App.profile.phone + ')');

const rep = GH.App.report;
ok(!!rep && !!rep.archetype, 'arketip yok');
ok(rep.near.length === 3, 'üç yakın rol yok');
ok(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(rep.code), 'rapor kodu biçimi bozuk');

/* aday raporunda sayı ve boyut adı görünmemeli (D7 + M11) */
const repText = d.getElementById('app').textContent;
for (const f of forbidden) ok(repText.indexOf(f) < 0, 'raporda boyut adı görünüyor: ' + f);
ok(!/\b\d{1,3}\s*(\/100|%|puan)/.test(repText), 'raporda sayısal skor görünüyor');

/* ---------- 7. dil değişimi ---------- */
head('7) Dil');
click(byText('button', GH.t('lang.toggle')));
ok(GH.I18N.lang === 'en', 'EN diline geçilmedi');
ok(d.getElementById('app').textContent.indexOf('Areas close to you') >= 0, 'EN metinleri render edilmedi');
click(byText('button', GH.t('lang.toggle')));
ok(GH.I18N.lang === 'tr', 'TR diline dönülmedi');
ok(GH.I18N.missing.length === 0, 'eksik çeviri anahtarı: ' + GH.I18N.missing.join(', '));

/* ---------- 8. JS hatası ---------- */
head('8) JS hataları');
ok(jsErrors.length === 0, 'JS hatası: ' + jsErrors.slice(0, 3).join(' | '));
}
