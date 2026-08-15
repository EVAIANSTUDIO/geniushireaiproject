/* 50-host.js — oyun döngüsü, girdi, duraklatma, parçacık.
   Oyunlar init/update/draw/pointer/finish arayüzünü uygular ve
   GH.Host dışına taşan global durum tutmaz. */

GH.Host = {
  games: {},
  active: null,
  cv: null, ctx: null,
  w: 0, h: 0, dpr: 1,
  running: false, paused: false,
  t0: 0, last: 0, elapsed: 0,
  parts: [],
  onDone: null,
  _raf: null,
  _bound: false,

  register(name, game) { this.games[name] = game; },

  /* ---------- sahne kurulumu ---------- */
  mount() {
    if (typeof document === 'undefined') return false;
    this.cv = document.getElementById('cv');
    if (!this.cv) return false;
    this.ctx = this.cv.getContext ? this.cv.getContext('2d') : null;
    if (!this._bound) this.bind();
    return true;
  },

  resize() {
    if (!this.cv) return;
    const r = this.cv.getBoundingClientRect ? this.cv.getBoundingClientRect() : { width: 360, height: 540 };
    this.dpr = Math.min((typeof devicePixelRatio !== 'undefined' ? devicePixelRatio : 1) || 1, 2);
    this.w = Math.max(1, Math.round(r.width || 360));
    this.h = Math.max(1, Math.round(r.height || 540));
    this.cv.width = Math.round(this.w * this.dpr);
    this.cv.height = Math.round(this.h * this.dpr);
    if (this.ctx && this.ctx.setTransform) this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  },

  bind() {
    this._bound = true;
    const self = this;
    const pt = (e) => {
      const r = self.cv.getBoundingClientRect ? self.cv.getBoundingClientRect() : { left: 0, top: 0 };
      const src = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e;
      return { x: (src.clientX || 0) - (r.left || 0), y: (src.clientY || 0) - (r.top || 0) };
    };
    const send = (phase) => (e) => {
      if (!self.active || self.paused) return;
      if (e.cancelable) e.preventDefault();
      const p = pt(e);
      if (self.active.pointer) self.active.pointer(phase, p.x, p.y);
    };
    this.cv.addEventListener('pointerdown', send('down'));
    this.cv.addEventListener('pointermove', send('move'));
    this.cv.addEventListener('pointerup', send('up'));
    this.cv.addEventListener('pointercancel', send('up'));

    const pauseBtn = document.getElementById('hud-pause');
    if (pauseBtn) pauseBtn.addEventListener('click', () => self.pause());

    const ovBtn = document.getElementById('ov-btn');
    if (ovBtn) ovBtn.addEventListener('click', () => self.resumeFlow());

    // sistem bildirimi / sekme değişimi -> duraklat
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && self.running && !self.paused) self.pause();
      });
    }
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('resize', () => self.resize());
      window.addEventListener('blur', () => { if (self.running && !self.paused) self.pause(); });
    }
  },

  /* ---------- akış ---------- */
  start(name, onDone) {
    if (!this.games[name]) return false;
    if (!this.mount()) return false;
    this.onDone = onDone || null;
    this.active = this.games[name];
    this.activeName = name;
    this.parts.length = 0;
    this.paused = false;
    this.elapsed = 0;

    const stage = document.getElementById('stage');
    if (stage) { stage.classList.add('on'); stage.setAttribute('aria-hidden', 'false'); }
    this.resize();
    this.hideOverlay();

    if (this.active.init) this.active.init(this);
    GH.Track.log('game.start', name);

    this.t0 = this.now();
    this.last = this.t0;
    this.running = true;
    this.loop();
    return true;
  },

  now() { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); },

  loop() {
    if (!this.running) return;
    const self = this;
    const step = () => {
      if (!self.running) return;
      const t = self.now();
      let dt = (t - self.last) / 1000;
      self.last = t;
      if (dt > GH.CFG.frame.maxDt) dt = GH.CFG.frame.maxDt;
      if (!self.paused) {
        self.elapsed += dt;
        if (self.active && self.active.update) self.active.update(dt, self);
        self.stepParts(dt);
        if (self.ctx) {
          self.ctx.clearRect(0, 0, self.w, self.h);
          if (self.active && self.active.draw) self.active.draw(self.ctx, self);
          self.drawParts(self.ctx);
        }
      }
      self._raf = self.schedule(step);
    };
    this._raf = this.schedule(step);
  },

  schedule(fn) {
    if (typeof requestAnimationFrame === 'function') return requestAnimationFrame(fn);
    return setTimeout(fn, 16);
  },

  pause() {
    if (!this.running || this.paused) return;
    this.paused = true;
    this.showOverlay(GH.t('pause.title'), GH.t('pause.body'), GH.t('pause.resume'));
    GH.Track.log('game.pause', this.activeName);
  },

  /* Dönüşte 3-2-1 sayar. */
  resumeFlow() {
    if (!this.paused) { this.hideOverlay(); return; }
    const ov = document.getElementById('ov');
    const cnt = document.getElementById('ov-count');
    const btn = document.getElementById('ov-btn');
    if (btn) btn.hidden = true;
    if (cnt) cnt.hidden = false;
    let n = GH.CFG.countdown;
    const self = this;
    const tick = () => {
      if (cnt) cnt.textContent = String(n);
      if (n <= 0) {
        if (cnt) cnt.hidden = true;
        if (btn) btn.hidden = false;
        self.paused = false;
        self.last = self.now();
        self.hideOverlay();
        return;
      }
      n--;
      setTimeout(tick, 700);
    };
    tick();
  },

  showOverlay(title, text, btnLabel) {
    const ov = document.getElementById('ov');
    if (!ov) return;
    const T = document.getElementById('ov-title');
    const X = document.getElementById('ov-text');
    const B = document.getElementById('ov-btn');
    if (T) T.textContent = title || '';
    if (X) X.textContent = text || '';
    if (B) { B.textContent = btnLabel || ''; B.hidden = false; }
    const C = document.getElementById('ov-count'); if (C) C.hidden = true;
    ov.classList.add('on');
  },
  hideOverlay() {
    const ov = document.getElementById('ov');
    if (ov) ov.classList.remove('on');
  },

  /* Oyun bitince metriklerini teslim eder. */
  finish(metrics) {
    if (!this.running) return;
    this.running = false;
    if (this._raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this._raf);
    this._raf = null;

    const name = this.activeName;
    if (this.active && this.active.finish) {
      const extra = this.active.finish(this);
      if (extra) metrics = Object.assign({}, metrics || {}, extra);
    }
    GH.Session.putAll(metrics || {});
    GH.Session.games[name] = { ms: Math.round(this.elapsed * 1000) };
    GH.Track.log('game.finish', name);

    const stage = document.getElementById('stage');
    if (stage) { stage.classList.remove('on'); stage.setAttribute('aria-hidden', 'true'); }
    this.active = null;
    const cb = this.onDone; this.onDone = null;
    if (cb) cb(name);
  },

  /* ---------- HUD ---------- */
  hud(left, mid) {
    const L = typeof document !== 'undefined' && document.getElementById('hud-left');
    const M = typeof document !== 'undefined' && document.getElementById('hud-mid');
    if (L) L.innerHTML = left || '';
    if (M) M.innerHTML = mid || '';
  },

  /* ---------- parçacık: efekt kararın SONRASINA konur ---------- */
  burst(x, y, n, color) {
    const cap = GH.CFG.particles.cap;
    if (GH.CFG.reduceMotion) return;
    for (let i = 0; i < n; i++) {
      if (this.parts.length >= cap) break;
      const a = Math.random() * Math.PI * 2, s = 40 + Math.random() * 160;
      this.parts.push({
        x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: 0.5 + Math.random() * 0.4, age: 0, c: color || '#eef2f8'
      });
    }
  },
  stepParts(dt) {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.age += dt;
      if (p.age >= p.life) { this.parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt;
    }
  },
  drawParts(ctx) {
    for (const p of this.parts) {
      const a = 1 - p.age / p.life;
      ctx.globalAlpha = a * a;
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
  }
};

/* Sahne paleti — oyunlar canvas içinde doğrudan kullanır (kabuk tokeni girmez). */
GH.PAL = {
  void: '#0b0f18', panel: '#161d2c', paper: '#eef2f8',
  ghost: '#93a1b8', line: '#2a3448',
  gold: '#d8a33c', red: '#c05252', green: '#3f9d75', blue: '#4f7fd4'
};
