#!/usr/bin/env node
/* akis-test.js — ön yüz + sunucu birlikte.
   dist/index.html'i jsdom içinde açar, GERÇEK bir sunucuya bağlar ve akışı
   uçtan uca sürer: e-posta -> rıza -> oyun sonuçları -> form -> rapor.

   Asıl sınanan (görev 4'ün bitti kriteri):
     · oyun sonucu tarayıcı hafızasında değil VERİTABANINDA duruyor mu
     · sunucu KAPALIYKEN oynanan oturum kaybolmayıp kuyrukta kalıyor mu
     · sunucu açılınca kendiliğinden gidiyor mu
     · tekrar denemeler mükerrer oturum açmıyor mu */

'use strict';

process.env.GH_GONDERICI_SESSIZ = process.env.GH_GONDERICI_SESSIZ || '1';

const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
const { createApp } = require('./server/app.js');
const veri = require('./server/db');
const motor = require('./server/motor.js');

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } }
function head(s) { console.log('\n' + s); }
const bekle = (ms) => new Promise(r => setTimeout(r, ms));

/* Kuyruk boşalana kadar bekler (ya da süre dolana kadar). */
async function kuyrukBosalsin(GH, sureMs) {
  const bitis = Date.now() + (sureMs || 3000);
  while (Date.now() < bitis) {
    if (!GH.API.bekleyen() && !GH.API.gonderiyor) return true;
    await bekle(20);
  }
  return false;
}

const DIST = path.join(__dirname, 'dist', 'index.html');
if (!fs.existsSync(DIST)) { console.log('✗ dist/index.html yok — önce node build.js'); process.exit(1); }

function stubCtx() {
  const noop = () => {};
  return new Proxy({
    canvas: null, globalAlpha: 1, fillStyle: '', strokeStyle: '', lineWidth: 1,
    font: '', textAlign: '', measureText: () => ({ width: 10 }), setTransform: noop, getContext: noop
  }, { get(t, k) { return (k in t) ? t[k] : noop; }, set(t, k, v) { t[k] = v; return true; } });
}

/* Tarayıcı gibi çerez taşıyan fetch. `agAcik` false iken ağ yokmuş gibi patlar. */
function fetchKur(base, durum) {
  const cerezler = {};
  return async function (girdi, opts) {
    if (!durum.agAcik) throw new TypeError('fetch failed');
    durum.istekSayisi++;
    const o = opts || {};
    const yol = String(girdi);
    const basliK = Object.assign({}, o.headers);
    const c = Object.entries(cerezler).map(([a, d]) => a + '=' + d).join('; ');
    if (c) basliK.cookie = c;
    const cevap = await fetch(base + yol, { method: o.method || 'GET', headers: basliK, body: o.body });
    const set = cevap.headers.getSetCookie ? cevap.headers.getSetCookie() : [];
    for (const s of set) {
      const [ad, ...rest] = s.split(';')[0].split('=');
      const deger = rest.join('=');
      if (deger === '') delete cerezler[ad]; else cerezler[ad] = deger;
    }
    const metin = await cevap.text();
    return { status: cevap.status, ok: cevap.ok, json: async () => JSON.parse(metin), text: async () => metin };
  };
}

async function tarayiciAc(base, durum) {
  const vc = new VirtualConsole();
  const jsErrors = [];
  vc.on('jsdomError', e => jsErrors.push(String(e && e.message || e)));
  const dom = new JSDOM(fs.readFileSync(DIST, 'utf8'), {
    url: base + '/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      w.HTMLCanvasElement.prototype.getContext = function () { return stubCtx(); };
      w.HTMLElement.prototype.getBoundingClientRect = () =>
        ({ left: 0, top: 0, width: 360, height: 640, right: 360, bottom: 640, x: 0, y: 0 });
      w.requestAnimationFrame = () => 0;
      w.cancelAnimationFrame = () => {};
      w.scrollTo = () => {};
      w.AudioContext = undefined;
      w.fetch = fetchKur(base, durum);
      w.AbortController = undefined;      // zaman aşımı sarmalayıcısı devre dışı
    }
  });
  await new Promise(res => {
    const w = dom.window;
    if (w.document.readyState !== 'loading') return res();
    w.addEventListener('DOMContentLoaded', () => res());
    setTimeout(res, 2000);
  });
  return { dom, w: dom.window, jsErrors };
}

/* Ekrandaki metne göre düğme bulur ve tıklar. */
function tikla(w, metin) {
  const d = w.document;
  const el = Array.from(d.querySelectorAll('button')).find(e => (e.textContent || '').trim() === metin);
  if (!el) throw new Error('düğme yok: ' + metin);
  el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  return el;
}

/* Karşılamadan rapora kadar akışı sürer. Oyun döngüsü dom-test'in işi;
   burada metrikler doğrudan konur — sınanan şey taşıma, oyun değil. */
async function akisiSur(w, eposta, taban) {
  const GH = w.GH, d = w.document;
  d.getElementById('email').value = eposta;
  tikla(w, GH.t('welcome.start'));

  d.getElementById('pool').checked = true;
  tikla(w, GH.t('consent.accept'));

  const m = {};
  motor.metrikAdlari.forEach((ad, i) => { m[ad] = Math.min(1, taban + (i % 5) * 0.05); });
  m.n_reactivity = null;
  GH.Session.putAll(m);
  for (const oyun of GH.GAMES_ORDER) GH.Session.games[oyun] = { ms: 10000 };

  GH.Screens.go('form');
  d.getElementById('f-name').value = 'Test Aday';
  d.getElementById('f-city').value = 'İzmir';
  d.getElementById('f-edu').value = 'ba';
  d.getElementById('f-status').value = 'active';
  d.getElementById('f-age').value = '2534';
  d.getElementById('f-phone').value = '0532 000 11 22';
  GH.App.profile.roles = ['pm'];
  tikla(w, GH.t('form.submit'));
  return m;
}

(async function run() {
  const db = veri.ac(':memory:');
  const server = createApp({ db });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const durum = { agAcik: true, istekSayisi: 0 };

  try {
    /* ---------- 1. sunucu açıkken: veri veritabanına gidiyor ---------- */
    head('1) Ağ açıkken uçtan uca');
    const t1 = await tarayiciAc(base, durum);
    const m = await akisiSur(t1.w, 'akis@ornek.com', 0.6);
    ok(await kuyrukBosalsin(t1.w.GH), 'kuyruk boşalmadı (' + t1.w.GH.API.bekleyen() + ' iş kaldı)');

    const aday = db.aday.epostayla('akis@ornek.com');
    ok(!!aday, 'aday veritabanına yazılmadı');
    ok(aday.ad === 'Test Aday' && aday.sehir === 'İzmir', 'kısa form veritabanına gitmedi');
    ok(aday.telefon === '+905320001122', 'telefon normalleşmedi');
    ok(db.riza.verdiMi(aday.id, 'havuz') === true, 'rıza veritabanına gitmedi');

    const oturumlar = db.oturum.adayinkiler(aday.id);
    ok(oturumlar.length === 1, 'tam bir oturum yazılmadı (' + oturumlar.length + ')');
    const ot = oturumlar[0];
    ok(Object.keys(ot.metrikler).length === motor.metrikAdlari.length, '30 metrik yazılmadı');
    ok(ot.metrikler.n_reactivity === null, 'null metrik bozuldu');
    ok(Math.abs(ot.metrikler.o_explore - m.o_explore) < 0.002, 'metrik değeri taşınırken değişti');
    ok(Object.keys(ot.boyutlar).length === 6, 'boyut skorları yazılmadı');
    ok(!!ot.rapor && /^[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(ot.rapor.dogrulamaKodu), 'rapor yazılmadı');
    ok(ot.gecersiz === false, 'oturum geçersiz işaretlendi — istemci/sunucu skoru uyuşmadı');

    /* Rapor ekranı sunucudan onaylı kodu göstermeli. */
    t1.w.GH.Screens.go('report');
    const ekran = t1.w.document.getElementById('app').textContent;
    ok(ekran.indexOf(ot.rapor.dogrulamaKodu) >= 0, 'rapor ekranı sunucu kodunu göstermiyor');
    ok(ekran.indexOf(t1.w.GH.t('report.kodOnayli')) >= 0, 'kod onaylı işaretlenmedi');
    ok(t1.jsErrors.length === 0, 'JS hatası: ' + t1.jsErrors.slice(0, 2).join(' | '));
    t1.dom.window.close();

    /* ---------- 2. sunucu kapalıyken: hiçbir şey kaybolmuyor ---------- */
    head('2) Ağ kapalıyken oynanan oturum');
    durum.agAcik = false;
    const t2 = await tarayiciAc(base, durum);
    await akisiSur(t2.w, 'cevrimdisi@ornek.com', 0.4);
    await bekle(50);

    const GH2 = t2.w.GH;
    ok(GH2.API.bekleyen() >= 4, 'işler kuyruğa alınmadı (' + GH2.API.bekleyen() + ')');
    ok(db.aday.epostayla('cevrimdisi@ornek.com') === null, 'ağ kapalıyken veritabanına yazıldı (?)');

    /* Rapor yine de görünüyor: sunucu bir şart değil, kalıcılık katmanı. */
    GH2.Screens.go('report');
    const ekran2 = t2.w.document.getElementById('app').textContent;
    ok(ekran2.length > 100, 'ağ yokken rapor ekranı boş kaldı');
    ok(ekran2.indexOf(GH2.t('report.kodBekliyor')) >= 0, 'kod "kesinleşmedi" diye işaretlenmedi');

    /* Kuyruk yerel depoda: sekme kapansa da duruyor. */
    const depo = JSON.parse(t2.w.localStorage.getItem(GH2.CFG.storeKey) || '{}');
    ok(Array.isArray(depo.apiKuyruk) && depo.apiKuyruk.length >= 4, 'kuyruk yerel depoya yazılmadı');
    const kuyrukMetni = JSON.stringify(depo.apiKuyruk);
    ok(kuyrukMetni.indexOf('cevrimdisi@ornek.com') >= 0, 'e-posta kuyrukta yok');
    ok(kuyrukMetni.indexOf('o_explore') >= 0, 'metrikler kuyrukta yok — oyun emeği kaybolurdu');

    /* ---------- 3. sunucu açılınca kendiliğinden gidiyor ---------- */
    head('3) Ağ dönünce gönderim');
    durum.agAcik = true;
    GH2.API.tekrarDene();
    ok(await kuyrukBosalsin(GH2, 4000), 'ağ dönünce kuyruk boşalmadı (' + GH2.API.bekleyen() + ')');

    const aday2 = db.aday.epostayla('cevrimdisi@ornek.com');
    ok(!!aday2, 'ağ dönünce aday yazılmadı');
    ok(aday2.ad === 'Test Aday', 'ağ dönünce profil yazılmadı');
    const ot2 = db.oturum.adayinkiler(aday2.id);
    ok(ot2.length === 1, 'ağ dönünce oturum yazılmadı (' + ot2.length + ')');
    ok(Object.keys(ot2[0].metrikler).length === motor.metrikAdlari.length, 'metrikler eksik geldi');
    ok(!!ot2[0].rapor, 'ağ dönünce rapor yazılmadı');

    /* Ekran tazelendiğinde kod artık onaylı. */
    GH2.Screens.go('report');
    const ekran3 = t2.w.document.getElementById('app').textContent;
    ok(ekran3.indexOf(ot2[0].rapor.dogrulamaKodu) >= 0, 'gönderim sonrası sunucu kodu görünmüyor');

    /* ---------- 4. tekrar denemeler mükerrer üretmiyor ---------- */
    head('4) Tekrar gönderim mükerrer açmıyor');
    const oncekiOturum = db.oturum.sayi();
    const oncekiAday = db.aday.sayi();
    GH2.App.gonder(GH2.App.profile);
    ok(await kuyrukBosalsin(GH2, 4000), 'ikinci gönderimde kuyruk boşalmadı');
    ok(db.oturum.sayi() === oncekiOturum, 'tekrar gönderim yeni oturum açtı');
    ok(db.aday.sayi() === oncekiAday, 'tekrar gönderim yeni aday açtı');
    ok(db.oturum.adayinkiler(aday2.id)[0].rapor.dogrulamaKodu === ot2[0].rapor.dogrulamaKodu,
       'tekrar gönderim doğrulama kodunu değiştirdi');
    ok(t2.jsErrors.length === 0, 'JS hatası: ' + t2.jsErrors.slice(0, 2).join(' | '));
    t2.dom.window.close();

    /* ---------- 5. M9: dikkatsiz oturum rapor yerine uyarı gösteriyor ---------- */
    head('5) Dikkatsiz oturum');
    durum.agAcik = true;
    const t3 = await tarayiciAc(base, durum);
    const GH3 = t3.w.GH, d3 = t3.w.document;
    d3.getElementById('email').value = 'dikkatsiz@ornek.com';
    tikla(t3.w, GH3.t('welcome.start'));
    d3.getElementById('pool').checked = false;
    tikla(t3.w, GH3.t('consent.accept'));

    /* Tuşa basıp geçen biri: ölçümlerin çoğu oluşmamış, süreler çok kısa. */
    GH3.Session.putAll({ k_precision: 1, n_steadiness: 1 });
    for (const oyun of GH3.GAMES_ORDER) GH3.Session.games[oyun] = { ms: 900 };

    GH3.Screens.go('form');
    d3.getElementById('f-name').value = 'Dikkatsiz';
    d3.getElementById('f-city').value = 'Ankara';
    d3.getElementById('f-edu').value = 'ba';
    d3.getElementById('f-status').value = 'open';
    d3.getElementById('f-age').value = 'u25';
    GH3.App.profile.roles = ['pm'];
    tikla(t3.w, GH3.t('form.submit'));

    ok(GH3.Screens.current === 'dikkatsiz', 'dikkatsiz oturumda rapor ekranına gidildi');
    const uyari = d3.getElementById('app').textContent;
    ok(uyari.indexOf(GH3.t('dikkat.baslik')) >= 0, 'tekrar oynama önerisi görünmüyor');
    ok(uyari.indexOf(GH3.t('report.strengths')) < 0, 'geçersiz oturumda rapor içeriği sızdı');

    ok(await kuyrukBosalsin(GH3, 4000), 'dikkatsiz oturum gönderilemedi');
    const adayD = db.aday.epostayla('dikkatsiz@ornek.com');
    ok(!!adayD, 'dikkatsiz aday yazılmadı');
    const otD = db.oturum.adayinkiler(adayD.id)[0];
    ok(!!otD, 'dikkatsiz oturum yazılmadı — veri kaybolmamalı, yalnız işaretlenmeli');
    ok(otD.gecersiz === true, 'sunucu oturumu geçersiz işaretlemedi');
    ok((otD.gecersizSebep || '').length > 0, 'geçersizlik sebebi yazılmadı');
    ok(Object.keys(otD.metrikler).length === motor.metrikAdlari.length,
       'geçersiz oturumda ham metrikler silinmiş — saklanmalıydı');
    t3.dom.window.close();

  } catch (err) {
    fails++;
    console.log('  ✗ beklenmeyen hata: ' + (err && err.stack || err));
  } finally {
    await new Promise(r => server.close(r));
    db.kapat();
  }

  console.log('\n' + (fails ? '✗ akis-test: ' + fails + '/' + checks + ' kontrol başarısız'
                            : '✓ akis-test: ' + checks + ' kontrol, hepsi geçti'));
  process.exit(fails ? 1 : 0);
})();
