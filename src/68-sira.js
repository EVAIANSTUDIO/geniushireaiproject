/* 68-sira.js — SIRA
   Mekanik: depoda bant. Gelen kutuyu iki raftan birine damgalıyorsun.
   Bazı kutuların etiketi silik — el fenerini tutup içine bakabilirsin,
   ama bakmak zaman yiyor. Bant durmuyor.
   Ölçtüğü boyutun adı hiçbir yerde geçmez. */

(function () {
  const CFG = Object.assign({}, GH.KAL.sira, {
    items: 24,
    itemMs: 3200,            // kutunun banttan düşmeden önceki süresi
    ambiguousEvery: 3,       // her 3. kutu silik
    verifyMs: 900,           // fenerle bakma süresi
    previewMs: 400,          // önizlemeye bakma sayılan süre
    lateStart: 16            // son bölüm: hız artar (persist ölçümü)
  });

  const G = {
    cfg: CFG,
    state: null,

    init(host) {
      this.host = host || null;
      this.state = {
        i: 0, t: 0, phase: 'play',
        verifying: false, verifyT: 0, verified: false,
        peeked: false, peekT: 0,
        rows: [], idle: 0
      };
      if (host) host.hud(GH.t('sira.hud'), '1/' + CFG.items);
    },

    itemAt(i) {
      const ambiguous = (i % CFG.ambiguousEvery) === (CFG.ambiguousEvery - 1);
      const truth = (i * 7 + 3) % 2 === 0 ? 'L' : 'R';
      // silik olmayan kutuda etiket doğruyu gösterir, silikte yanıltıcı olabilir
      const shown = ambiguous ? (((i * 5 + 1) % 2 === 0) ? 'L' : 'R') : truth;
      return { ambiguous: ambiguous, truth: truth, shown: shown };
    },

    speedFor(i) { return i >= CFG.lateStart ? 0.62 : 1; },

    act(a) {
      const s = this.state; if (!s || s.phase !== 'play') return;
      if (a.type === 'peek') { s.peekT += (a.ms || CFG.previewMs) / 1000; s.peeked = true; return; }
      if (a.type === 'verify') { s.verifying = true; return; }
      if (a.type === 'stopVerify') { s.verifying = false; return; }
      if (a.type !== 'stamp') return;

      const it = this.itemAt(s.i);
      const ms = Math.round(s.t * 1000);
      s.rows.push({
        i: s.i,
        ambiguous: it.ambiguous,
        verified: s.verified,
        correct: a.side === it.truth,
        ms: ms,
        peeked: s.peeked,
        late: s.i >= CFG.lateStart,
        timedOut: false
      });
      GH.Audio.up(a.side === it.truth ? 4 : 0);
      GH.Haptic.tap();
      this.next(this.host);
    },

    next(host) {
      const s = this.state;
      const h = host || this.host || GH.Host;
      s.i++; s.t = 0; s.verifying = false; s.verifyT = 0; s.verified = false;
      s.peeked = false; s.peekT = 0;
      if (s.i >= CFG.items) { if (h && h.finish) h.finish(this.metrics()); return; }
      if (h && h.hud) h.hud(GH.t('sira.hud'), (s.i + 1) + '/' + CFG.items);
    },

    update(dt, host) {
      const s = this.state; if (!s) return;
      s.t += dt;

      if (s.verifying) {
        s.verifyT += dt;
        if (s.verifyT * 1000 >= CFG.verifyMs) { s.verified = true; s.verifying = false; }
      }

      /* M5: kutunun süresi kişinin kendi el gecikmesi kadar uzar. Yoksa
         yavaş el, feneri açmaya ya da önizlemeye bakmaya vakit bulamadan
         kutuyu kaçırır — ve bu "özensizlik" diye ölçülürdü. Uzatma herkese
         KENDİ gecikmesi kadar verilir; kararın zorluğu sabit kalır. */
      const limit = CFG.itemMs * this.speedFor(s.i) + GH.Hiz.temel();
      if (s.t * 1000 >= limit) {
        const it = this.itemAt(s.i);
        s.rows.push({
          i: s.i, ambiguous: it.ambiguous, verified: s.verified,
          correct: false, ms: Math.round(limit),
          peeked: s.peeked, late: s.i >= CFG.lateStart, timedOut: true
        });
        s.idle++;
        this.next(host);
      }
    },

    metrics() {
      const rows = (this.state && this.state.rows) || [];
      const dec = rows.filter(r => !r.timedOut);

      // c_accuracy: YALNIZCA silik olmayan kutularda doğruluk (Y6).
      // Silik kutular c_verify'ın alanı; ayırmak nedensel bağı koparır.
      // M5: SÜRE DOLAN kutular paydadan çıkarıldı. İçerideyken yavaş el,
      // aynı doğrulukla çalışsa bile yarı yarıya düşük doğruluk alıyordu —
      // ölçtüğümüz şey dikkat değil tıklama hızı oluyordu. Süre dolması
      // c_persist'in konusu, c_accuracy'nin değil.
      const clear = rows.filter(r => !r.ambiguous && !r.timedOut);
      const c_accuracy = GH.ratio(clear.filter(r => r.correct).length, clear.length);

      // c_verify: silik kutularda fenere başvurma oranı
      const amb = rows.filter(r => r.ambiguous);
      const c_verify = GH.ratio(amb.filter(r => r.verified).length, amb.length);

      // c_plan: karar öncesi önizlemeye bakma oranı
      const c_plan = GH.ratio(rows.filter(r => r.peeked).length, rows.length);

      /* c_persist — M5 ile yeniden tanımlandı.
         Eski hali: son bölümde süresi dolmayan kutuların payı. Bu, yavaş
         oyuncuyu "pes etti" diye ölçüyordu; oysa pes etmemişti, elleri
         yavaştı. Yeni hali bir DEĞİŞİM SKORU: baskı artınca kişinin özeni
         düştü mü? Herkes kendi başlangıcıyla karşılaştırıldığı için mutlak
         hız sadeleşir. 0.5 = özen aynı kaldı · >0.5 = arttı · <0.5 = düştü. */
      const ozen = a => a.length
        ? a.filter(r => r.peeked || r.verified).length / a.length : null;
      const erkenOzen = ozen(rows.filter(r => !r.late));
      const gecOzen = ozen(rows.filter(r => r.late));
      const c_persist = (erkenOzen === null || gecOzen === null) ? null
        : GH.clamp01(0.5 + (gecOzen - erkenOzen) * CFG.persistGain);

      // c_haste: H1 — mutlak eşik DEĞİL, kişinin KENDİ medyanına göre hızlı
      // kararların payı. Sabit 600 ms eşiği yaşa ve cihaza duyarlıydı;
      // yavaş oynayan herkesi otomatik "aceleci değil" gösteriyordu.
      let c_haste = null;
      if (dec.length >= 4) {
        const cut = GH.median(dec.map(r => r.ms)) * CFG.hasteFactor;
        c_haste = GH.clamp01(dec.filter(r => r.ms < cut).length / dec.length);
      }

      return {
        c_accuracy: c_accuracy,
        c_verify: c_verify,
        c_plan: c_plan,
        c_persist: c_persist,
        c_haste: c_haste
      };
    },

    pointer(phase, x, y) {
      const h = GH.Host, s = this.state; if (!s) return;
      if (phase === 'down') {
        if (y < h.h * 0.2) { this.act({ type: 'peek' }); return; }
        if (y > h.h * 0.42 && y < h.h * 0.62) { this.act({ type: 'verify' }); return; }
      }
      if (phase === 'up') {
        if (s.verifying) { this.act({ type: 'stopVerify' }); return; }
        if (y > h.h * 0.7) this.act({ type: 'stamp', side: x < h.w / 2 ? 'L' : 'R' });
      }
    },

    draw(ctx, h) {
      const s = this.state; if (!s) return;
      const P = GH.PAL;
      const it = this.itemAt(s.i);
      ctx.textAlign = 'center';

      // önizleme şeridi
      ctx.fillStyle = P.panel; ctx.fillRect(0, 0, h.w, h.h * 0.18);
      ctx.fillStyle = P.ghost; ctx.font = '500 12px system-ui';
      ctx.fillText(GH.t('sira.preview'), h.w / 2, 22);
      for (let k = 1; k <= 3; k++) {
        const nx = this.itemAt(s.i + k);
        ctx.fillStyle = nx.ambiguous ? P.line : P.ghost;
        ctx.fillRect(h.w / 2 - 74 + (k - 1) * 52, 34, 44, 34);
      }

      // kutu
      const bx = h.w / 2 - 46, by = h.h * 0.26;
      ctx.fillStyle = P.panel; ctx.fillRect(bx, by, 92, 92);
      ctx.strokeStyle = it.ambiguous ? P.gold : P.line; ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, 92, 92);
      ctx.fillStyle = P.paper; ctx.font = '700 34px system-ui';
      const label = it.ambiguous && !s.verified ? '?' : (s.verified ? it.truth : it.shown);
      ctx.fillText(label, h.w / 2, by + 58);

      // fener
      ctx.fillStyle = s.verifying ? P.gold : P.panel;
      ctx.fillRect(h.w * 0.25, h.h * 0.45, h.w * 0.5, 46);
      ctx.strokeStyle = P.line; ctx.strokeRect(h.w * 0.25, h.h * 0.45, h.w * 0.5, 46);
      ctx.fillStyle = P.paper; ctx.font = '600 14px system-ui';
      ctx.fillText(GH.t('sira.verify'), h.w / 2, h.h * 0.45 + 29);

      // raflar
      ctx.fillStyle = P.panel;
      ctx.fillRect(h.w * 0.06, h.h * 0.72, h.w * 0.4, 64);
      ctx.fillRect(h.w * 0.54, h.h * 0.72, h.w * 0.4, 64);
      ctx.strokeStyle = P.line;
      ctx.strokeRect(h.w * 0.06, h.h * 0.72, h.w * 0.4, 64);
      ctx.strokeRect(h.w * 0.54, h.h * 0.72, h.w * 0.4, 64);
      ctx.fillStyle = P.paper; ctx.font = '700 22px system-ui';
      ctx.fillText('L', h.w * 0.26, h.h * 0.72 + 40);
      ctx.fillText('R', h.w * 0.74, h.h * 0.72 + 40);

      const limit = CFG.itemMs * this.speedFor(s.i);
      const left = Math.max(0, 1 - (s.t * 1000) / limit);
      ctx.fillStyle = P.line; ctx.fillRect(0, h.h * 0.18, h.w, 4);
      ctx.fillStyle = s.i >= CFG.lateStart ? P.red : P.blue;
      ctx.fillRect(0, h.h * 0.18, h.w * left, 4);
    },

    finish() { return null; }
  };

  GH.addGame('sira', {
    game: G,
    i18n: {
      tr: {
        'sira.title': 'Sıra',
        'sira.brief': 'Gelen kutuyu doğru rafa damgala. Etiketi silikse fenerle bakabilirsin — ama fener zaman yer.',
        'sira.hud': 'Depo',
        'sira.preview': 'sırada gelenler',
        'sira.verify': 'Feneri tut'
      },
      en: {
        'sira.title': 'The Line',
        'sira.brief': 'Stamp each box to the right shelf. If the label is faded you can check with the flashlight — but checking costs time.',
        'sira.hud': 'Warehouse',
        'sira.preview': 'coming up',
        'sira.verify': 'Hold flashlight'
      }
    }
  });
})();
