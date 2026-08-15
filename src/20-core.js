/* 20-core.js — depolama, ses, titreşim, olay takibi, ekran yöneticisi
   GH global ad alanı burada doğar. Ayarlanabilir her sayı GH.CFG'de. */

const GH = (typeof globalThis !== 'undefined' ? globalThis : window).GH = {};

/* ---------- ayarlar: koda gömülü sayı yok ---------- */
GH.CFG = {
  version: '0.1.0',
  engineVersion: 'hexaco-2',     // her oturuma yazılır (B1 kuralı)
  storeKey: 'gh.v1',
  countdown: 3,                  // sistem kesintisi sonrası 3-2-1
  reduceMotion: false,
  audio: { on: true, gain: 0.14, scale: [0, 2, 4, 7, 9, 12] }, // majör pentatonik
  haptics: { on: true, tap: 8, hit: 18 },
  frame: { maxDt: 0.05 },        // sekme geri geldiğinde sıçramayı kes
  hiz: {                         // M5: kişisel el gecikmesi temeli
    varsayilan: 260,             // ms — henüz örnek yokken kullanılan değer
    enAz: 0, enFazla: 3000,      // bu aralık dışı örnek gürültüdür, alınmaz
    enAzOrnek: 3
  },
  particles: { cap: 140 }
};

/* ---------- küçük yardımcılar ---------- */
GH.clamp = (v, a, b) => v < a ? a : (v > b ? b : v);
GH.clamp01 = v => GH.clamp(v, 0, 1);
GH.lerp = (a, b, t) => a + (b - a) * t;
GH.round3 = v => Math.round(v * 1000) / 1000;

/* Normalizasyon: ham değeri 0-1'e taşır, 0.5 nötr kalacak şekilde.
   lo -> 0, mid -> 0.5, hi -> 1 (parçalı doğrusal). */
GH.norm = function (v, lo, mid, hi) {
  if (!(hi > mid && mid > lo)) return 0.5;
  if (v <= lo) return 0;
  if (v >= hi) return 1;
  return v < mid
    ? 0.5 * (v - lo) / (mid - lo)
    : 0.5 + 0.5 * (v - mid) / (hi - mid);
};

/* Oran metriği: payda 0 ise ölçüm oluşmamıştır -> null.
   null "ortalama" değil "bilgi yok" demektir; motor onu hesaba katmaz. (E1) */
GH.ratio = function (num, den) {
  return den > 0 ? GH.clamp01(num / den) : null;
};

/* Varyansın tersi. En az minN gözlem ister; altındaysa null. (H5) */
GH.steadiness = function (values, minN) {
  const n = values.length;
  if (n < (minN || 3)) return null;
  const m = values.reduce((a, b) => a + b, 0) / n;
  let vr = 0; for (const v of values) vr += (v - m) * (v - m);
  return GH.clamp01(1 - (vr / n) * GH.CFG.score.varianceGain);
};

/* Medyan — aykırı değerlere ortalamadan dayanıklı. (H1) */
GH.median = function (values) {
  if (!values.length) return null;
  const a = values.slice().sort((x, y) => x - y), i = a.length >> 1;
  return a.length % 2 ? a[i] : (a[i - 1] + a[i]) / 2;
};

/* Fisher-Yates, tohumlanmış. Bileşim korunur, sıra kişiye özel olur. (H4) */
GH.shuffle = function (arr, rnd) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
};

/* Tohumlanabilir rastgelelik — testin tekrarlanabilir olması için. */
GH.rng = function (seed) {
  let s = (seed >>> 0) || 1;
  return function () {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5;  s >>>= 0;
    return s / 4294967296;
  };
};
GH.random = GH.rng(Date.now() & 0xffffffff);

/* ---------- depolama ---------- */
GH.Store = {
  _mem: {},
  _ls() {
    try { return (typeof localStorage !== 'undefined') ? localStorage : null; }
    catch (e) { return null; }
  },
  read() {
    const ls = this._ls();
    if (!ls) return this._mem;
    try { return JSON.parse(ls.getItem(GH.CFG.storeKey) || '{}'); }
    catch (e) { return {}; }
  },
  write(obj) {
    const ls = this._ls();
    this._mem = obj;
    if (!ls) return;
    try { ls.setItem(GH.CFG.storeKey, JSON.stringify(obj)); } catch (e) {}
  },
  get(k, d) { const o = this.read(); return (k in o) ? o[k] : d; },
  set(k, v) { const o = this.read(); o[k] = v; this.write(o); },
  clear() { this._mem = {}; const ls = this._ls(); if (ls) { try { ls.removeItem(GH.CFG.storeKey); } catch (e) {} } }
};

/* ---------- M5: kişisel hız temeli ----------
   Bazı ölçümler zamana bakmak zorunda (ne zaman bıraktın, ne kadar bekledin).
   Ama MUTLAK süre kişinin el hızını, yaşını, cihazını ve bağlantısını ölçer —
   ölçmek istediğimiz yapıyı değil. Çözüm: kişinin KENDİ gecikmesini ölç ve
   zamana bakan her metrikten düş. Böylece kalan şey karardır.

   Örnek yalnızca STRATEJİK OLMAYAN eylemlerden alınır: "başlamak için dokun"
   gibi, seçim içermeyen, herkesin aynı şeyi yaptığı anlardan. Stratejik bir
   bekleyişten örnek almak, ölçmek istediğimiz kararı temele karıştırırdı. */
GH.Hiz = {
  ornekler: [],
  sifirla() { this.ornekler = []; },
  ekle(ms) {
    const c = GH.CFG.hiz;
    if (typeof ms !== 'number' || !isFinite(ms)) return;
    if (ms < c.enAz || ms > c.enFazla) return;      // yanlış dokunuş / dalgınlık
    this.ornekler.push(ms);
  },
  /* Ortanca: birkaç dalgın anın temeli kaydırmaması için ortalama değil. */
  temel() {
    if (this.ornekler.length < GH.CFG.hiz.enAzOrnek) return GH.CFG.hiz.varsayilan;
    return GH.median(this.ornekler);
  },
  temelSn() { return this.temel() / 1000; }
};

/* ---------- oturum: tek gerçek kaynak ham metriklerdir ---------- */
GH.Session = {
  startedAt: null,
  seed: 0,
  istemciAnahtari: null,// tekrar gönderimde mükerrer oturumu engeller
  metrics: {},          // ham metrikler; null = ölçüm oluşmadı
  games: {},            // oyun -> {ms}
  flags: {},            // dikkatsiz oyun vb. (M9 için yer)
  env: {},              // cihaz/giriş bilgisi — M8 sonradan toplayamaz (H2)
  reset() {
    this.startedAt = Date.now();
    this.seed = (Math.floor(Math.random() * 0xffffffff) ^ this.startedAt) >>> 0;
    /* Bu oturumun istemci anahtarı. Ağ hatasında tekrar gönderilen istek
       sunucuda MÜKERRER oturum açmasın diye tekrar denemelerde aynı kalır. */
    this.istemciAnahtari = 'io-' + this.startedAt.toString(36) + '-' + this.seed.toString(36);
    this.metrics = {};
    this.games = {};
    this.flags = {};
    this.env = GH.envInfo();
    GH.Hiz.sifirla();
  },
  /* null geçerli bir değerdir: "bu davranış gözlenmedi". */
  put(name, value) {
    if (value === null || value === undefined ||
        typeof value !== 'number' || !isFinite(value)) {
      this.metrics[name] = null;
      return;
    }
    this.metrics[name] = GH.round3(GH.clamp01(value));
  },
  putAll(obj) { for (const k in obj) this.put(k, obj[k]); },
  payload() {
    return {
      engineVersion: GH.CFG.engineVersion,
      istemciAnahtari: this.istemciAnahtari,
      seed: this.seed,
      startedAt: this.startedAt,
      finishedAt: Date.now(),
      metrics: Object.assign({}, this.metrics),
      games: Object.assign({}, this.games),
      flags: Object.assign({}, this.flags),
      env: Object.assign({}, this.env)
    };
  }
};

/* M8 yanlılık analizi için: cihaz, giriş yöntemi, ekran.
   Kişisel veri değil; skorlamaya girmez, yalnızca denetim içindir. */
GH.envInfo = function () {
  const out = { pointer: 'unknown', w: 0, h: 0, dpr: 1, touch: false, ua: '' };
  try {
    if (typeof window !== 'undefined' && window.screen) {
      out.w = window.screen.width | 0; out.h = window.screen.height | 0;
      out.dpr = window.devicePixelRatio || 1;
    }
    if (typeof navigator !== 'undefined') {
      out.touch = (navigator.maxTouchPoints || 0) > 0;
      out.ua = String(navigator.userAgent || '').slice(0, 120);
    }
    if (typeof matchMedia === 'function') {
      if (matchMedia('(pointer: coarse)').matches) out.pointer = 'coarse';
      else if (matchMedia('(pointer: fine)').matches) out.pointer = 'fine';
    }
  } catch (e) {}
  return out;
};

/* ---------- ses: müzikal gam üzerine kurulu, bağımlılıksız ---------- */
GH.Audio = {
  ctx: null,
  ok() { return GH.CFG.audio.on && typeof AudioContext !== 'undefined'; },
  ensure() {
    if (!this.ok()) return null;
    if (!this.ctx) { try { this.ctx = new AudioContext(); } catch (e) { this.ctx = null; } }
    if (this.ctx && this.ctx.state === 'suspended') { try { this.ctx.resume(); } catch (e) {} }
    return this.ctx;
  },
  /* step: gam derecesi (0..5), oct: oktav kaydırması */
  note(step, oct, dur) {
    const ctx = this.ensure(); if (!ctx) return;
    const sc = GH.CFG.audio.scale;
    const semi = sc[((step % sc.length) + sc.length) % sc.length] + 12 * (oct || 0);
    const freq = 220 * Math.pow(2, semi / 12);
    const t = ctx.currentTime, d = dur || 0.16;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(GH.CFG.audio.gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + d + 0.02);
  },
  up(n) { this.note((n || 0), 1, 0.14); },
  down() { this.note(0, 0, 0.26); }
};

/* ---------- titreşim ---------- */
GH.Haptic = {
  buzz(ms) {
    if (!GH.CFG.haptics.on) return;
    try { if (navigator && navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  },
  tap() { this.buzz(GH.CFG.haptics.tap); },
  hit() { this.buzz(GH.CFG.haptics.hit); }
};

/* ---------- olay takibi (yalnızca yerel, analiz için) ---------- */
GH.Track = {
  list: [],
  log(type, data) {
    this.list.push({ t: Date.now(), type: type, data: data || null });
    if (this.list.length > 2000) this.list.shift();
  },
  clear() { this.list = []; }
};

/* ---------- ekran yöneticisi ---------- */
GH.Screens = {
  map: {},
  current: null,
  define(name, renderFn) { this.map[name] = renderFn; },
  go(name, arg) {
    const el = (typeof document !== 'undefined') && document.getElementById('app');
    if (!el || !this.map[name]) return false;
    this.current = name;
    el.innerHTML = '';
    const node = this.map[name](arg);
    if (node) el.appendChild(node);
    GH.Track.log('screen', name);
    try { el.scrollTop = 0; if (typeof window !== 'undefined') window.scrollTo(0, 0); } catch (e) {}
    return true;
  }
};

/* ---------- minik DOM yardımcısı ---------- */
GH.el = function (tag, attrs, kids) {
  const n = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    if (k === 'class') n.className = attrs[k];
    else if (k === 'text') n.textContent = attrs[k];
    else if (k === 'html') n.innerHTML = attrs[k];
    else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
    else if (attrs[k] !== null && attrs[k] !== undefined) n.setAttribute(k, attrs[k]);
  }
  if (kids) for (const c of [].concat(kids)) if (c) n.appendChild(c);
  return n;
};

/* Altıgen — ürünün imzası. Marka, ilerleme ve sonuç aynı geometriyi kullanır. */
GH.hexPath = function (cx, cy, r) {
  const p = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 180 * (60 * i - 90);
    p.push((cx + r * Math.cos(a)).toFixed(2) + ',' + (cy + r * Math.sin(a)).toFixed(2));
  }
  return p.join(' ');
};
GH.hexSvg = function (size, fill, stroke) {
  const s = size || 18, r = s / 2;
  return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 ' + s + ' ' + s + '" aria-hidden="true">'
    + '<polygon points="' + GH.hexPath(r, r, r * 0.96) + '" fill="' + (fill || 'var(--blue)')
    + '" stroke="' + (stroke || 'none') + '"/></svg>';
};

/* prefers-reduced-motion */
(function () {
  try {
    if (typeof matchMedia === 'function') {
      GH.CFG.reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  } catch (e) {}
})();
