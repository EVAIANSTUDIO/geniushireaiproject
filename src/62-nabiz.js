/* 62-nabiz.js — NABIZ
   Mekanik: dalış. Basılı tuttukça derinlik artar, kazanç artar.
   Rastgele bir noktada TELEGRAF (uyarı) belirir; uyarıdan sonra
   pencere kapanmadan bırakmazsan tur biter. Ani, açıklanamayan kayıp yok.
   Ölçtüğü boyutun adı hiçbir yerde geçmez. */

(function () {
  const CFG = Object.assign({}, GH.KAL.nabiz, {
    rounds: 6,
    limit: 100,             // güvenli sayılan azami derinlik göstergesi
    rate: 26,               // saniyede derinlik
    warnAt: [58, 41, 72, 35, 66, 49],   // uyarının çıktığı derinlik
    warnWindowMs: 1400,     // uyarıdan sonra tanınan süre
    settleMs: 800
  });

  const G = {
    cfg: CFG,
    state: null,

    init(host) {
      // H4: uyarı derinlikleri kişiye özel sırada, dağılım sabit
      const rnd = GH.rng((GH.Session.seed || 1) ^ 0x9e37);
      this.warn = GH.shuffle(CFG.warnAt, rnd);
      this.state = {
        i: 0, depth: 0, diving: false, t: 0,
        warned: false, warnT: 0, phase: 'idle',
        rows: [], settle: 0, idleT: 0
      };
      if (host) host.hud(GH.t('nabiz.hud'), '1/' + CFG.rounds);
    },

    act(a) {
      const s = this.state; if (!s) return;
      if (a.type === 'dive' && s.phase === 'idle') {
        /* M5: "başlamak için dokun" stratejik değildir — saf el hızıdır.
           Kişisel gecikme temeli buradan besleniyor. */
        GH.Hiz.ekle(s.idleT * 1000);
        s.idleT = 0;
        s.diving = true; s.phase = 'dive'; return;
      }
      if (a.type === 'release' && s.phase === 'dive') this.bank(false);
    },

    bank(bust) {
      const s = this.state;
      s.rows.push({
        depth: s.depth,
        warnDepth: this.warn[s.i % this.warn.length],
        warned: s.warned,
        bust: bust,
        reactMs: s.warned ? Math.round(s.warnT * 1000) : null
      });
      s.diving = false;
      s.phase = 'settle';
      s.settle = 0;
      if (bust) { GH.Audio.down(); GH.Haptic.hit(); }
      else { GH.Audio.up(2); GH.Haptic.tap(); }
    },

    update(dt, host) {
      const s = this.state; if (!s) return;
      s.t += dt;

      if (s.phase === 'settle') {
        s.settle += dt;
        if (s.settle * 1000 >= CFG.settleMs) this.next(host);
        return;
      }
      if (s.phase === 'idle') { s.idleT += dt; return; }
      if (s.phase !== 'dive') return;

      s.depth += CFG.rate * dt;
      const w = this.warn[s.i % this.warn.length];
      if (!s.warned && s.depth >= w) { s.warned = true; s.warnT = 0; GH.Audio.note(0, 0, 0.1); }
      if (s.warned) {
        s.warnT += dt;
        /* M5: pencere kişinin kendi gecikmesi kadar genişler. Yoksa yavaş el
           "uyarıya kulak asmadı" diye ölçülürdü — oysa kararı vermişti. */
        if (s.warnT * 1000 >= CFG.warnWindowMs + GH.Hiz.temel()) this.bank(true);
      }
      if (s.depth >= CFG.limit * 1.4) this.bank(true);
    },

    next(host) {
      const s = this.state;
      s.i++; s.depth = 0; s.warned = false; s.warnT = 0; s.t = 0; s.phase = 'idle';
      if (s.i >= CFG.rounds) { if (host) host.finish(this.metrics()); return; }
      if (host) host.hud(GH.t('nabiz.hud'), (s.i + 1) + '/' + CFG.rounds);
    },

    metrics() {
      const rows = (this.state && this.state.rows) || [];
      const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

      /* M5: bırakma kararı ile elin gerçekten bırakması arasında geçen süre
         boyunca derinlik artmaya devam eder. Yavaş el, aynı kararla daha
         derin görünür. Kişisel gecikmenin getirdiği fazlalık düşülüyor. */
      const fazla = CFG.rate * GH.Hiz.temelSn();
      const kararDerinligi = r => Math.max(0, r.depth - fazla);
      const depths = rows.map(r => GH.clamp01(kararDerinligi(r) / CFG.limit));

      // n_push: ne kadar derine gitme eğilimi (karar anındaki derinlik)
      const n_push = depths.length ? mean(depths) : null;

      /* n_caution: uyarı derinliğine VARMADAN bırakmaya karar verilen turlar.
         Motorun "uyarı gördü" bayrağı kullanılmıyor: yavaş el, kararı verdikten
         sonra geçen sürede uyarı derinliğini aşabilir ve aynı kararla
         "temkinsiz" ölçülürdü. Ölçüt, karar anındaki derinliktir. */
      const n_caution = GH.ratio(
        rows.filter(r => kararDerinligi(r) < (r.warnDepth === undefined ? Infinity : r.warnDepth)).length,
        rows.length);

      // n_heedWarning: uyarı gelen turlarda pencere içinde bırakabilme
      const warned = rows.filter(r => r.warned);
      const n_heedWarning = GH.ratio(warned.filter(r => !r.bust).length, warned.length);

      // n_reactivity: kayıptan sonra davranışın DEĞİŞİM YÖNÜ (K2).
      // 0.5 = değişim yok · >0.5 = geri çekilme (korku, E+) · <0.5 = inatlaşma.
      // İşaretsiz büyüklük, HEXACO'da E'ye ait olmayan öfkeyi E'ye sızdırırdı.
      const deltas = [];
      for (let i = 1; i < rows.length; i++) {
        if (rows[i - 1].bust) deltas.push(depths[i - 1] - depths[i]); // + = çekildi
      }
      const n_reactivity = deltas.length
        ? GH.clamp01(0.5 + mean(deltas) * CFG.reactivityGain)
        : null;

      // n_steadiness: turlar arası kararlılık (H5: en az 3 tur)
      const n_steadiness = GH.steadiness(depths, 3);

      return {
        n_push: n_push,
        n_reactivity: n_reactivity,
        n_caution: n_caution,
        n_heedWarning: n_heedWarning,
        n_steadiness: n_steadiness
      };
    },

    pointer(phase) {
      if (phase === 'down') this.act({ type: 'dive' });
      if (phase === 'up') this.act({ type: 'release' });
    },

    draw(ctx, h) {
      const s = this.state; if (!s) return;
      const P = GH.PAL;
      const frac = GH.clamp01(s.depth / (CFG.limit * 1.4));

      // su
      ctx.fillStyle = '#0d2136';
      ctx.fillRect(0, h.h * 0.18, h.w, h.h * 0.82);
      ctx.fillStyle = 'rgba(79,127,212,0.18)';
      ctx.fillRect(0, h.h * 0.18, h.w, (h.h * 0.82) * frac);

      // dalgıç
      const y = h.h * 0.2 + (h.h * 0.7) * frac;
      ctx.beginPath(); ctx.arc(h.w / 2, y, 14, 0, Math.PI * 2);
      ctx.fillStyle = s.warned ? P.red : P.paper; ctx.fill();

      ctx.textAlign = 'center';
      ctx.fillStyle = P.paper; ctx.font = '700 30px system-ui';
      ctx.fillText(String(Math.round(s.depth)), h.w / 2, h.h * 0.12);
      ctx.fillStyle = P.ghost; ctx.font = '500 13px system-ui';
      ctx.fillText(GH.t('nabiz.depth'), h.w / 2, h.h * 0.155);

      if (s.warned) {
        const left = 1 - GH.clamp01((s.warnT * 1000) / CFG.warnWindowMs);
        ctx.fillStyle = P.red;
        ctx.fillRect(h.w * 0.15, h.h * 0.9, h.w * 0.7 * left, 8);
        ctx.font = '600 16px system-ui';
        ctx.fillText(GH.t('nabiz.warn'), h.w / 2, h.h * 0.87);
      } else {
        ctx.fillStyle = P.ghost; ctx.font = '500 14px system-ui';
        ctx.fillText(s.phase === 'dive' ? GH.t('nabiz.holding') : GH.t('nabiz.hold'), h.w / 2, h.h * 0.9);
      }
    },

    finish() { return null; }
  };

  GH.addGame('nabiz', {
    game: G,
    i18n: {
      tr: {
        'nabiz.title': 'Nabız',
        'nabiz.brief': 'Basılı tuttukça derine iniyorsun. Kırmızı uyarı geldiğinde bırakmak için bir anın var.',
        'nabiz.hud': 'Dalış',
        'nabiz.depth': 'derinlik',
        'nabiz.hold': 'Basılı tut',
        'nabiz.holding': 'İniyorsun',
        'nabiz.warn': 'Bırak'
      },
      en: {
        'nabiz.title': 'Pulse',
        'nabiz.brief': 'Hold to descend. When the red warning appears you have a moment to let go.',
        'nabiz.hud': 'Dive',
        'nabiz.depth': 'depth',
        'nabiz.hold': 'Hold down',
        'nabiz.holding': 'Descending',
        'nabiz.warn': 'Release'
      }
    }
  });
})();
