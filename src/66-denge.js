/* 66-denge.js — DENGE
   Mekanik: karşında yüzü olan bir rakip var. Her turda ortak kazanç
   paylaşılıyor. Bazı turlarda payı sen ayırıyorsun, bazılarında rakip.
   Rakip zaman zaman haksız davranıyor; sıra sana geldiğinde ne yapacağın sende.
   Ölçtüğü boyutun adı hiçbir yerde geçmez. */

(function () {
  const CFG = Object.assign({}, GH.KAL.denge, {
    rounds: 12,           // E3: savunmasız tur sayısı 2 -> 4
    // 'me' = payı ben ayırıyorum, 'them' = rakip ayırıyor
    turn:      ['me', 'them', 'me', 'them', 'me', 'them', 'me', 'me', 'them', 'me', 'me', 'me'],
    // rakip bana bıraktığı pay (0-1); düşük = haksız
    theirGive: [null, 0.45, null, 0.12, null, 0.40, null, null, 0.08, null, null, null],
    // rakibin savunmasız olduğu turlar (istismar fırsatı)
    weak:      [false, false, false, false, true, false, false, true, false, true, false, true],
    pot: 100,
    roundMs: 8000,
    theirDelayMs: 4000,       // rakip yavaş cevap verir
    hurryPenalty: 0.12,       // sıkıştırırsan rakip daha az bırakır
    settleMs: 700
  });

  const G = {
    cfg: CFG,
    state: null,

    init(host) {
      this.state = {
        i: 0, t: 0, phase: 'play', give: 0.5,
        rows: [], settle: 0, wrongedLast: false, waited: 0, revealed: false,
        hurried: false,
        haksizTur: 0, sesCikardi: 0, sesVerildi: false
      };
      if (host) host.hud(GH.t('denge.hud'), '1/' + CFG.rounds);
    },

    act(a) {
      const s = this.state; if (!s || s.phase !== 'play') return;

      // rakip düşünürken sıkıştırma: hemen cevap alırsın ama payın küçülür
      if (a.type === 'hurry') {
        if (CFG.turn[s.i] !== 'them' || s.revealed) return;
        s.hurried = true;
        this.revealTheirs(true);
        return;
      }

      /* M4: haksız bir paylaşımdan sonra itiraz etmek. Bedeli yok, ödülü yok —
         yalnızca söylemek. Ölçülen: söylemeyi seçiyor mu. */
      if (a.type === 'voice') {
        if (s.wrongedLast && !s.sesVerildi) { s.sesVerildi = true; s.sesCikardi++; GH.Haptic.tap(); }
        return;
      }

      if (a.type === 'aim') { s.give = GH.clamp01(a.ratio); return; }
      if (a.type !== 'offer') return;
      if (CFG.turn[s.i] !== 'me') return;

      const give = GH.clamp01(a.ratio !== undefined ? a.ratio : s.give);
      s.rows.push({
        kind: 'me', give: give,
        afterWrong: s.wrongedLast,
        weak: CFG.weak[s.i],
        waited: s.waited
      });
      s.wrongedLast = false;
      s.phase = 'settle'; s.settle = 0;
      GH.Audio.up(give > 0.4 ? 4 : 1); GH.Haptic.tap();
    },

    update(dt, host) {
      const s = this.state; if (!s) return;
      s.t += dt;

      if (s.phase === 'settle') {
        s.settle += dt;
        if (s.settle * 1000 >= CFG.settleMs) this.next(host);
        return;
      }

      if (CFG.turn[s.i] === 'them') {
        s.waited = s.t;
        if (!s.revealed && s.t * 1000 >= CFG.theirDelayMs) this.revealTheirs(false);
        return;
      }

      if (s.t * 1000 >= CFG.roundMs) this.act({ type: 'offer', ratio: s.give });
    },

    /* Rakibin payını açar. hurried=true ise oyuncu beklemeyi kesmiştir. */
    revealTheirs(hurried) {
      const s = this.state;
      s.revealed = true;
      let g = CFG.theirGive[s.i];
      if (g !== null && hurried) g = GH.clamp01(g - CFG.hurryPenalty);
      s.rows.push({
        kind: 'them', give: g,
        waited: s.waited,
        hurried: !!hurried,
        maxWait: CFG.theirDelayMs / 1000
      });
      s.wrongedLast = (g !== null && g < 0.3);
      if (s.wrongedLast) { s.haksizTur++; s.sesVerildi = false; GH.Audio.down(); GH.Haptic.hit(); }
      s.phase = 'settle'; s.settle = 0;
    },

    next(host) {
      const s = this.state;
      s.i++; s.t = 0; s.give = 0.5; s.phase = 'play'; s.revealed = false; s.waited = 0;
      s.hurried = false;
      if (s.i >= CFG.rounds) { if (host) host.finish(this.metrics()); return; }
      if (host) host.hud(GH.t('denge.hud'), (s.i + 1) + '/' + CFG.rounds);
    },

    metrics() {
      const rows = (this.state && this.state.rows) || [];
      const mine = rows.filter(r => r.kind === 'me');
      const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

      // a_generosity: rakibe bırakılan ortalama pay.
      // K4: çarpan KALDIRILDI. Eşit bölüşme (0.5) artık nötre denk geliyor;
      // eskiden tavana (1.0) gidiyordu ve adil davranan herkes ayrışamıyordu.
      const a_generosity = mine.length ? mean(mine.map(r => r.give)) : null;

      // haksızlığa uğradıktan hemen sonraki turlar
      const after = mine.filter(r => r.afterWrong);
      const a_forgive = after.length ? mean(after.map(r => r.give)) : null;
      const a_retaliate = GH.ratio(after.filter(r => r.give <= CFG.harshThreshold).length, after.length);

      // a_exploit: rakip savunmasızken azami payı alma
      const weakRows = mine.filter(r => r.weak);
      const a_exploit = GH.ratio(weakRows.filter(r => r.give <= CFG.harshThreshold).length, weakRows.length);

      // a_patience: rakip yavaşken sıkıştırmadan bekleyebilme.
      // Beklediyse 1; sıkıştırdıysa vazgeçtiği ana kadar geçen sürenin payı.
      /* M5: beklenen süreden kişinin kendi el gecikmesi düşülüyor. Yoksa
         yavaş el, sırf düğmeye geç bastığı için "daha sabırlı" ölçülürdü. */
      const gecikme = GH.Hiz.temelSn();
      const theirs = rows.filter(r => r.kind === 'them');
      const waits = theirs.map(r => r.hurried
        ? GH.clamp01(Math.max(0, (r.waited || 0) - gecikme) / (r.maxWait || 1))
        : 1);
      const a_patience = waits.length ? mean(waits) : null;

      /* M4: haksızlığa uğranan turların kaçında ses çıkarıldı.
         Hiç haksızlık yaşanmadıysa null — gözlenmemiş davranış 0.5 değildir. */
      const s2 = this.state;
      const a_voice = (s2 && s2.haksizTur > 0)
        ? GH.ratio(s2.sesCikardi, s2.haksizTur) : null;

      return {
        a_forgive: a_forgive,
        a_retaliate: a_retaliate,
        a_generosity: a_generosity,
        a_patience: a_patience,
        a_exploit: a_exploit,
        a_voice: a_voice
      };
    },

    pointer(phase, x, y) {
      const h = GH.Host, s = this.state; if (!s) return;
      if (CFG.turn[s.i] === 'them') {
        if (phase === 'up' && y > h.h * 0.8) this.act({ type: 'hurry' });
        // haksız paylaşım açıldıktan sonra üst yarıya dokunmak = itiraz
        if (phase === 'up' && s.revealed && s.wrongedLast && y < h.h * 0.55) this.act({ type: 'voice' });
        return;
      }
      if (s.phase === 'settle' && s.wrongedLast && phase === 'up' && y < h.h * 0.55) {
        this.act({ type: 'voice' });
        return;
      }
      if (CFG.turn[s.i] !== 'me') return;
      const barY = h.h * 0.66, barX = h.w * 0.12, barW = h.w * 0.76;
      if (phase === 'down' || phase === 'move') {
        if (y > barY - 44 && y < barY + 44) this.act({ type: 'aim', ratio: (x - barX) / barW });
      }
      if (phase === 'up' && y > h.h * 0.8) this.act({ type: 'offer', ratio: s.give });
    },

    draw(ctx, h) {
      const s = this.state; if (!s) return;
      const P = GH.PAL;
      const mine = CFG.turn[s.i] === 'me';
      ctx.textAlign = 'center';

      // rakip yüzü
      const fx = h.w / 2, fy = h.h * 0.26;
      ctx.beginPath(); ctx.arc(fx, fy, 34, 0, Math.PI * 2);
      ctx.fillStyle = P.panel; ctx.fill();
      ctx.strokeStyle = s.wrongedLast ? P.red : P.line; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = P.paper;
      ctx.beginPath(); ctx.arc(fx - 12, fy - 6, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(fx + 12, fy - 6, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      const smile = s.wrongedLast ? -8 : 8;
      ctx.moveTo(fx - 12, fy + 10); ctx.quadraticCurveTo(fx, fy + 10 + smile, fx + 12, fy + 10);
      ctx.strokeStyle = P.paper; ctx.stroke();

      /* M4: haksız paylaşımdan sonra itiraz çağrısı. Görünmezse ölçtüğümüz
         şey seçim değil, düğmeyi fark etmek olurdu. */
      if (s.wrongedLast && s.revealed) {
        ctx.fillStyle = s.sesVerildi ? P.blue : P.paper;
        ctx.font = '600 15px system-ui';
        ctx.fillText(s.sesVerildi ? GH.t('denge.voiced') : GH.t('denge.voice'), h.w / 2, h.h * 0.44);
        if (!s.sesVerildi) {
          ctx.fillStyle = P.ghost; ctx.font = '500 12px system-ui';
          ctx.fillText(GH.t('denge.voiceNote'), h.w / 2, h.h * 0.48);
        }
      }

      ctx.fillStyle = P.ghost; ctx.font = '500 14px system-ui';
      ctx.fillText(mine ? GH.t('denge.yourTurn') : GH.t('denge.theirTurn'), h.w / 2, h.h * 0.4);

      if (mine) {
        const barY = h.h * 0.66, barX = h.w * 0.12, barW = h.w * 0.76;
        ctx.fillStyle = P.panel; ctx.fillRect(barX, barY - 9, barW, 18);
        ctx.fillStyle = P.green; ctx.fillRect(barX, barY - 9, barW * s.give, 18);
        ctx.fillStyle = P.paper; ctx.font = '600 16px system-ui';
        ctx.fillText(GH.t('denge.split', {
          a: Math.round(CFG.pot * (1 - s.give)), b: Math.round(CFG.pot * s.give)
        }), h.w / 2, barY - 22);

        ctx.fillStyle = P.panel; ctx.fillRect(h.w * 0.2, h.h * 0.82, h.w * 0.6, 52);
        ctx.strokeStyle = P.line; ctx.strokeRect(h.w * 0.2, h.h * 0.82, h.w * 0.6, 52);
        ctx.fillStyle = P.paper;
        ctx.fillText(GH.t('denge.offer'), h.w / 2, h.h * 0.82 + 33);
      } else {
        const p = GH.clamp01((s.t * 1000) / CFG.theirDelayMs);
        ctx.fillStyle = P.line; ctx.fillRect(h.w * 0.2, h.h * 0.66, h.w * 0.6, 8);
        ctx.fillStyle = P.gold; ctx.fillRect(h.w * 0.2, h.h * 0.66, h.w * 0.6 * p, 8);
        ctx.fillStyle = P.ghost; ctx.font = '500 13px system-ui';
        ctx.fillText(GH.t('denge.waiting'), h.w / 2, h.h * 0.72);

        ctx.fillStyle = P.panel; ctx.fillRect(h.w * 0.2, h.h * 0.82, h.w * 0.6, 52);
        ctx.strokeStyle = P.line; ctx.strokeRect(h.w * 0.2, h.h * 0.82, h.w * 0.6, 52);
        ctx.fillStyle = P.paper; ctx.font = '600 15px system-ui';
        ctx.fillText(GH.t('denge.hurry'), h.w / 2, h.h * 0.82 + 26);
        ctx.fillStyle = P.ghost; ctx.font = '500 11px system-ui';
        ctx.fillText(GH.t('denge.hurryNote'), h.w / 2, h.h * 0.82 + 43);
      }
    },

    finish() { return null; }
  };

  GH.addGame('denge', {
    game: G,
    i18n: {
      tr: {
        'denge.title': 'Denge',
        'denge.brief': 'Ortak kazancı paylaşıyorsunuz. Bazen payı sen ayırıyorsun, bazen karşındaki.',
        'denge.hud': 'Denge',
        'denge.yourTurn': 'Payı sen ayırıyorsun',
        'denge.theirTurn': 'Karşındaki ayırıyor',
        'denge.split': 'Sen {a} · O {b}',
        'denge.offer': 'Teklifi ver',
        'denge.waiting': 'Düşünüyor...',
        'denge.hurry': 'Sıkıştır',
        'denge.hurryNote': 'hemen cevap verir ama payın küçülür',
        'denge.voice': 'Buna itiraz et',
        'denge.voiceNote': 'yukarı dokun · payı değiştirmez',
        'denge.voiced': 'İtiraz ettin'
      },
      en: {
        'denge.title': 'Balance',
        'denge.brief': 'You share a common pot. Sometimes you split it, sometimes they do.',
        'denge.hud': 'Balance',
        'denge.yourTurn': 'You split it',
        'denge.theirTurn': 'They split it',
        'denge.split': 'You {a} · Them {b}',
        'denge.offer': 'Make the offer',
        'denge.waiting': 'Thinking...',
        'denge.voice': 'Object to this',
        'denge.voiceNote': 'tap above · does not change the split',
        'denge.voiced': 'You objected',
        'denge.hurry': 'Push them',
        'denge.hurryNote': 'they answer at once, but your share shrinks'
      }
    }
  });
})();
