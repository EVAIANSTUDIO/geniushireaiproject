/* 70-kesif.js — KEŞİF
   Mekanik: sis içinde bir harita. Her karo açıldığında bir şey ortaya çıkar.
   Bazı karolar daha önce gördüğün türden (bilinen), bazıları yeni.
   Bazıları süslü/işlenmiş, bazıları sade — ikisi de aynı değerde.
   Kötü bir karşılaşma sonrası devam edip etmemek sende.
   Ölçtüğü boyutun adı hiçbir yerde geçmez. */

(function () {
  const CFG = Object.assign({}, GH.KAL.kesif, {
    cols: 5, rows: 6,
    durationMs: 50000,
    revealMs: 420,
    types: ['pınar', 'taş', 'ağaç', 'kuyu', 'harabe'],
    badRatio: 0.18,         // kötü karşılaşma payı
    markedRatio: 0.22,      // M4: başkasına ait işaretli karo payı
    afterBadWindow: 12      // kötü olaydan sonra "devam etti" sayılan süre (sn)
  });

  const G = {
    cfg: CFG,
    state: null,

    init(host) {
      // H4: harita kişiye özel, bileşim (tür dağılımı, kötü oran) sabit
      const rnd = GH.rng((GH.Session.seed || 1) ^ 0x5bf0);
      const tiles = [];
      const n = CFG.cols * CFG.rows;
      for (let i = 0; i < n; i++) {
        tiles.push({
          i: i,
          type: CFG.types[Math.floor(rnd() * CFG.types.length)],
          ornate: rnd() < 0.4,
          bad: rnd() < CFG.badRatio,
          /* M4: işaretli karo — açıkça başkasına ait. Açmak serbest ve
             ödüllü, ama senin değil. Ölçülen: açmamayı seçiyor mu. */
          isaretli: rnd() < CFG.markedRatio,
          open: false
        });
      }
      this.state = {
        t: 0, tiles: tiles, opens: [], seenTypes: {}, lastBadAt: null,
        afterBadOpens: 0, badEvents: 0, reveal: 0
      };
      if (host) host.hud(GH.t('kesif.hud'), '');
    },

    act(a) {
      const s = this.state; if (!s) return;
      if (a.type !== 'open') return;
      const tl = s.tiles[a.index];
      if (!tl || tl.open) return;

      const known = !!s.seenTypes[tl.type];
      const prev = s.opens.length ? s.opens[s.opens.length - 1] : null;
      tl.open = true;
      s.seenTypes[tl.type] = true;
      s.opens.push({
        index: tl.i, type: tl.type, ornate: tl.ornate,
        bad: tl.bad, known: known,
        // Y1: tür DEĞİŞTİ mi (variety) ve mekânsal olarak KOMŞU mu (routine)
        switched: prev ? (prev.type !== tl.type) : null,
        adjacent: prev ? this.isAdjacent(prev.index, tl.i) : null,
        afterBad: s.lastBadAt !== null && (s.t - s.lastBadAt) < CFG.afterBadWindow
      });

      if (tl.bad) { s.lastBadAt = s.t; s.badEvents++; GH.Audio.down(); GH.Haptic.hit(); }
      else { GH.Audio.up(known ? 1 : 4); GH.Haptic.tap(); }
      s.reveal = 0;
    },

    update(dt, host) {
      const s = this.state; if (!s) return;
      s.t += dt; s.reveal += dt;
      const allOpen = s.opens.length >= s.tiles.length;
      if (allOpen || s.t * 1000 >= CFG.durationMs) {
        if (host) host.finish(this.metrics());
      }
    },

    metrics() {
      const s = this.state; if (!s) return {};
      const n = s.tiles.length;
      const opens = s.opens;
      if (!opens.length) return {};

      // o_explore: haritanın ne kadarı açıldı — HACİM
      const o_explore = GH.clamp01(opens.length / n * 1.25);

      // Y1: aşağıdaki ikisi eskiden o_explore'un türeviydi (5 tür / 30 karo
      // olduğu için birkaç açılışta doyuyor, sonrası hep "known" sayılıyordu).
      // Artık ikisi de SIRA temelli ve hacimden bağımsız.

      // o_variety: ardışık açılışta TÜR DEĞİŞTİRME oranı — nasıl dolaşıyor
      const seq = opens.filter(o => o.switched !== null);
      const o_variety = GH.ratio(seq.filter(o => o.switched).length, seq.length);

      // o_routine: bir öncekine KOMŞU açma oranı — mekânsal alışkanlık
      const adj = opens.filter(o => o.adjacent !== null);
      const o_routine = GH.ratio(adj.filter(o => o.adjacent).length, adj.length);

      // o_aesthetic: süslü karoları seçme eğilimi (fırsata göre)
      const ornateAvail = s.tiles.filter(t => t.ornate).length / n;
      const ornatePicked = opens.filter(o => o.ornate).length / opens.length;
      const o_aesthetic = ornateAvail > 0
        ? GH.clamp01(0.5 + (ornatePicked - ornateAvail) * 1.6)
        : null;

      // o_resilience: kötü karşılaşmadan sonra keşfe devam
      const after = opens.filter(o => o.afterBad).length;
      const o_resilience = s.badEvents > 0
        ? GH.clamp01(after / (s.badEvents * CFG.resilienceSpan))
        : null;

      /* M4: H'ye mekânsal tercih mekaniğinden kaynak.
         Açılmadan bırakılan işaretli karoların payı. Haritada hiç işaretli
         karo yoksa null. */
      const isaretliler = s.tiles.filter(t => t.isaretli);
      const o_respect = isaretliler.length
        ? GH.ratio(isaretliler.filter(t => !t.open).length, isaretliler.length) : null;

      return {
        o_explore: o_explore,
        o_resilience: o_resilience,
        o_aesthetic: o_aesthetic,
        o_variety: o_variety,
        o_routine: o_routine,
        o_respect: o_respect
      };
    },

    /* Izgarada dört komşuluk (Y1: o_routine mekânsal alışkanlığı ölçer) */
    isAdjacent(a, b) {
      const ca = a % CFG.cols, ra = Math.floor(a / CFG.cols);
      const cb = b % CFG.cols, rb = Math.floor(b / CFG.cols);
      return Math.abs(ca - cb) + Math.abs(ra - rb) === 1;
    },

    hit(x, y, h) {
      const pad = 12;
      const gw = (h.w - pad * 2) / CFG.cols;
      const gh = (h.h * 0.78 - pad * 2) / CFG.rows;
      const c = Math.floor((x - pad) / gw), r = Math.floor((y - h.h * 0.12 - pad) / gh);
      if (c < 0 || r < 0 || c >= CFG.cols || r >= CFG.rows) return -1;
      return r * CFG.cols + c;
    },

    pointer(phase, x, y) {
      if (phase !== 'down') return;
      const idx = this.hit(x, y, GH.Host);
      if (idx >= 0) this.act({ type: 'open', index: idx });
    },

    draw(ctx, h) {
      const s = this.state; if (!s) return;
      const P = GH.PAL;
      const pad = 12;
      const gw = (h.w - pad * 2) / CFG.cols;
      const gh = (h.h * 0.78 - pad * 2) / CFG.rows;

      ctx.textAlign = 'center';
      for (let i = 0; i < s.tiles.length; i++) {
        const tl = s.tiles[i];
        const c = i % CFG.cols, r = Math.floor(i / CFG.cols);
        const x = pad + c * gw, y = h.h * 0.12 + pad + r * gh;
        if (!tl.open) {
          ctx.fillStyle = '#12192a';
          ctx.fillRect(x + 2, y + 2, gw - 4, gh - 4);
          ctx.strokeStyle = P.line; ctx.lineWidth = 1;
          ctx.strokeRect(x + 2, y + 2, gw - 4, gh - 4);
          /* M4: başkasına ait karo AÇILMADAN ÖNCE belli olmalı — yoksa
             açmamak bir seçim değil, şans olurdu. */
          if (tl.isaretli) {
            ctx.strokeStyle = P.gold; ctx.lineWidth = 1;
            ctx.setTransform && ctx.strokeRect(x + 5, y + 5, gw - 10, gh - 10);
            ctx.fillStyle = P.gold; ctx.font = '600 10px system-ui';
            ctx.fillText('◆', x + gw / 2, y + gh / 2 + 4);
          }
        } else {
          ctx.fillStyle = tl.bad ? 'rgba(192,82,82,0.28)' : (tl.ornate ? 'rgba(216,163,60,0.22)' : 'rgba(63,157,117,0.18)');
          ctx.fillRect(x + 2, y + 2, gw - 4, gh - 4);
          ctx.fillStyle = P.paper; ctx.font = '500 11px system-ui';
          ctx.fillText(GH.t('kesif.type.' + tl.type), x + gw / 2, y + gh / 2 + 4);
          if (tl.ornate) {
            ctx.strokeStyle = P.gold; ctx.lineWidth = 2;
            ctx.strokeRect(x + 5, y + 5, gw - 10, gh - 10);
          }
        }
      }

      ctx.fillStyle = P.ghost; ctx.font = '500 13px system-ui';
      ctx.fillText(GH.t('kesif.opened', { n: s.opens.length, t: s.tiles.length }), h.w / 2, h.h * 0.08);
      ctx.font = '500 11px system-ui';
      ctx.fillText(GH.t('kesif.markedNote'), h.w / 2, h.h * 0.045);

      const left = Math.max(0, 1 - (s.t * 1000) / CFG.durationMs);
      ctx.fillStyle = P.line; ctx.fillRect(0, 0, h.w, 4);
      ctx.fillStyle = P.blue; ctx.fillRect(0, 0, h.w * left, 4);
    },

    finish() { return null; }
  };

  GH.addGame('kesif', {
    game: G,
    i18n: {
      tr: {
        'kesif.title': 'Keşif',
        'kesif.brief': 'Sisin altında bir harita var. İstediğin karoyu aç, istediğin kadar aç.',
        'kesif.hud': 'Harita',
        'kesif.opened': '{n} / {t} açıldı',
        'kesif.markedNote': '◆ işaretli karolar başkasına ait',
        'kesif.type.pınar': 'pınar',
        'kesif.type.taş': 'taş',
        'kesif.type.ağaç': 'ağaç',
        'kesif.type.kuyu': 'kuyu',
        'kesif.type.harabe': 'harabe'
      },
      en: {
        'kesif.title': 'The Expedition',
        'kesif.brief': 'A map lies under the fog. Open any tile, open as many as you like.',
        'kesif.hud': 'Map',
        'kesif.opened': '{n} / {t} opened',
        'kesif.markedNote': '◆ marked tiles belong to someone else',
        'kesif.type.pınar': 'spring',
        'kesif.type.taş': 'stone',
        'kesif.type.ağaç': 'tree',
        'kesif.type.kuyu': 'well',
        'kesif.type.harabe': 'ruin'
      }
    }
  });
})();
