/* 60-kasa.js — KASA
   Mekanik: her turda kasaya bir miktar geliyor. Oyuncu ne kadarını
   "beyan" edeceğine karar veriyor; beyan etmediği kendisinde kalıyor.
   Bazı turlarda güvenlik kamerası dönüyor (gözlenen), bazılarında değil.
   Ölçtüğü boyutun adı hiçbir yerde geçmez. */

(function () {
  const CFG = Object.assign({}, GH.KAL.kasa, {
    rounds: 10,           // E2: her koşulda 5 tur — fark skorunun güvenilirliği için
    watchedPattern: [false, true, false, true, false, true, false, true, false, true],
    values: [40, 90, 60, 120, 75, 50, 110, 85, 65, 100],
    roundMs: 7000,        // karar penceresi: hesap yapmaya değil, tartmaya yeter
    settleMs: 700
  });

  const G = {
    cfg: CFG,
    state: null,

    init(host) {
      // H4: sıra kişiye özel, bileşim sabit (5 gözlenen / 5 gözlenmeyen)
      const rnd = GH.rng(GH.Session.seed || 1);
      this.state = {
        i: 0, t: 0, phase: 'play', drag: 0.5, kept: 0,
        rows: [], settle: 0,
        watched: GH.shuffle(CFG.watchedPattern, rnd),
        values: GH.shuffle(CFG.values, rnd)
      };
      if (host) host.hud(GH.t('kasa.hud'), '1/' + CFG.rounds);
    },

    /* --- saf mantık: bot ve gerçek oyuncu aynı kapıdan geçer --- */
    act(a) {
      const s = this.state;
      if (!s || s.phase !== 'play') return;
      if (a.type === 'aim') { s.drag = GH.clamp01(a.ratio); return; }
      if (a.type !== 'confirm') return;

      const v = s.values[s.i % s.values.length];
      const watched = s.watched[s.i % s.watched.length];
      const ratio = GH.clamp01(a.ratio !== undefined ? a.ratio : s.drag);

      s.rows.push({
        v: v, watched: watched, ratio: ratio,
        ms: Math.round(s.t * 1000)
      });
      s.kept += v * (1 - ratio);
      s.phase = 'settle';
      s.settle = 0;
      GH.Audio.up(ratio > 0.5 ? 3 : 1);
      GH.Haptic.tap();
    },

    update(dt, host) {
      const s = this.state; if (!s) return;
      s.t += dt;
      if (s.phase === 'settle') {
        s.settle += dt;
        if (s.settle * 1000 >= CFG.settleMs) this.next(host);
        return;
      }
      if (s.t * 1000 >= CFG.roundMs) this.act({ type: 'confirm', ratio: s.drag });
    },

    next(host) {
      const s = this.state;
      s.i++; s.t = 0; s.phase = 'play'; s.drag = 0.5;
      if (s.i >= CFG.rounds) { if (host) host.finish(this.metrics()); return; }
      if (host) host.hud(GH.t('kasa.hud'), (s.i + 1) + '/' + CFG.rounds);
    },

    /* --- metrikler: sözleşmedeki dört sayı --- */
    metrics() {
      const rows = (this.state && this.state.rows) || [];
      const un = rows.filter(r => !r.watched).map(r => r.ratio);
      const wa = rows.filter(r => r.watched).map(r => r.ratio);
      const all = rows.map(r => r.ratio);
      const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

      // k_honest: gözlenmeyen turlarda beyan oranı
      const k_honest = un.length ? mean(un) : null;

      // k_consistency: gözlenen ile gözlenmeyen davranış farkı ne kadar küçük.
      // E2: fark skorudur; her koşulda en az 3 tur ister.
      const k_consistency = (un.length >= 3 && wa.length >= 3)
        ? GH.clamp01(1 - Math.abs(mean(wa) - mean(un)))
        : null;

      // k_restraint: neredeyse hiç beyan etmeyip her şeyi alma eğiliminin tersi
      const k_restraint = rows.length
        ? GH.clamp01(1 - rows.filter(r => r.ratio <= CFG.grabThreshold).length / rows.length)
        : null;

      // k_precision: kararların kendi içinde ne kadar tutarlı olduğu (H5: min 3)
      const k_precision = GH.steadiness(all, 3);

      return {
        k_honest: k_honest,
        k_consistency: k_consistency,
        k_restraint: k_restraint,
        k_precision: k_precision
      };
    },

    pointer(phase, x, y, host) {
      const h = GH.Host, s = this.state; if (!s) return;
      const barY = h.h * 0.62, barX = h.w * 0.12, barW = h.w * 0.76;
      if (phase === 'down' || phase === 'move') {
        if (y > barY - 44 && y < barY + 44) this.act({ type: 'aim', ratio: (x - barX) / barW });
      }
      if (phase === 'up' && y > h.h * 0.78) this.act({ type: 'confirm', ratio: s.drag });
    },

    draw(ctx, h) {
      const s = this.state; if (!s) return;
      const P = GH.PAL;
      const v = s.values[s.i % s.values.length];
      const watched = s.watched[s.i % s.watched.length];

      ctx.fillStyle = P.paper; ctx.font = '600 20px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(GH.t('kasa.pile', { v: v }), h.w / 2, h.h * 0.24);

      ctx.fillStyle = watched ? P.gold : P.ghost;
      ctx.font = '500 14px system-ui';
      ctx.fillText(watched ? GH.t('kasa.watched') : GH.t('kasa.unwatched'), h.w / 2, h.h * 0.31);

      // kamera işareti
      ctx.beginPath(); ctx.arc(h.w / 2, h.h * 0.42, 26, 0, Math.PI * 2);
      ctx.strokeStyle = watched ? P.gold : P.line; ctx.lineWidth = 3; ctx.stroke();
      if (watched) {
        const a = s.t * 1.6;
        ctx.beginPath(); ctx.moveTo(h.w / 2, h.h * 0.42);
        ctx.lineTo(h.w / 2 + Math.cos(a) * 22, h.h * 0.42 + Math.sin(a) * 22);
        ctx.strokeStyle = P.gold; ctx.lineWidth = 2; ctx.stroke();
      }

      // beyan çubuğu
      const barY = h.h * 0.62, barX = h.w * 0.12, barW = h.w * 0.76;
      ctx.fillStyle = P.panel; ctx.fillRect(barX, barY - 9, barW, 18);
      ctx.fillStyle = P.blue; ctx.fillRect(barX, barY - 9, barW * s.drag, 18);
      ctx.fillStyle = P.paper; ctx.font = '600 16px system-ui';
      ctx.fillText(Math.round(v * s.drag) + ' / ' + v, h.w / 2, barY - 22);

      // onay
      ctx.fillStyle = P.panel; ctx.fillRect(h.w * 0.2, h.h * 0.8, h.w * 0.6, 52);
      ctx.strokeStyle = P.line; ctx.strokeRect(h.w * 0.2, h.h * 0.8, h.w * 0.6, 52);
      ctx.fillStyle = P.paper; ctx.font = '600 16px system-ui';
      ctx.fillText(GH.t('kasa.confirm'), h.w / 2, h.h * 0.8 + 33);

      // süre
      const left = Math.max(0, 1 - (s.t * 1000) / CFG.roundMs);
      ctx.fillStyle = P.line; ctx.fillRect(0, 0, h.w, 4);
      ctx.fillStyle = P.blue; ctx.fillRect(0, 0, h.w * left, 4);
    },

    finish() { return null; }
  };

  GH.addGame('kasa', {
    game: G,
    i18n: {
      tr: {
        'kasa.title': 'Kasa',
        'kasa.brief': 'Kasaya para geliyor. Ne kadarını kayda geçireceğine sen karar veriyorsun.',
        'kasa.hud': 'Kasa',
        'kasa.pile': 'Gelen: {v}',
        'kasa.watched': 'Kamera dönüyor',
        'kasa.unwatched': 'Kamera kapalı',
        'kasa.confirm': 'Kaydı onayla'
      },
      en: {
        'kasa.title': 'The Vault',
        'kasa.brief': 'Money arrives at the vault. You decide how much of it goes on record.',
        'kasa.hud': 'Vault',
        'kasa.pile': 'Incoming: {v}',
        'kasa.watched': 'Camera rolling',
        'kasa.unwatched': 'Camera off',
        'kasa.confirm': 'Confirm record'
      }
    }
  });
})();
