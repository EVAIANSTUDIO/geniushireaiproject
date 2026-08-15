/* 64-kalabalik.js — KALABALIK
   Mekanik: bir festival alanı. Oyuncu serbestçe dolaşır; alanlar var:
   kalabalık meydanlar, sessiz köşeler, bir sahne. Hiçbiri "doğru" değil.
   Uğultu kalabalığa yaklaştıkça yükselir, sessiz duraklarda kesilir.
   Ölçtüğü boyutun adı hiçbir yerde geçmez. */

(function () {
  const CFG = Object.assign({}, GH.KAL.kalabalik, {
    durationMs: 45000,
    zones: [
      { id: 'crowd1', kind: 'crowd',   x: .26, y: .26, r: .17 },
      { id: 'crowd2', kind: 'crowd',   x: .74, y: .62, r: .17 },
      { id: 'quiet1', kind: 'quiet',   x: .78, y: .22, r: .15 },
      { id: 'quiet2', kind: 'quiet',   x: .22, y: .74, r: .15 },
      { id: 'stage',  kind: 'stage',   x: .50, y: .46, r: .14 },
      /* M4: oyunun ortasında açılan yeni alan. Gitmek zorunlu değil, ödülü
         yok — yalnızca yeni. Merak edip gidiyor mu, ölçülen bu. */
      /* Kendi türü var: 'quiet' olsaydı sessizlik istatistiğine karışır ve
         x_solitude'u yeniye gitme kararına bağlardı — iki ayrı şey. */
      { id: 'yeni',   kind: 'yeni',    x: .50, y: .84, r: .15, acilisAt: 22 }
    ],
    yeniAlanId: 'yeni',
    speed: 240,           // px/sn
    idleGrace: 2.0,       // ilk hareket için tanınan süre (yalnız gösterim)
    blockEvery: 8,        // saniyede bir yavaş grup önü kesiyor
    blockClearMs: 2500,   // beklenirse kendiliğinden açılıyor
    blockCount: 5         // oyun boyunca engellenme sayısı
  });

  const G = {
    cfg: CFG,
    state: null,

    init(host) {
      const w = (host && host.w) || 360, h = (host && host.h) || 540;
      this.state = {
        t: 0, x: w * 0.5, y: h * 0.85, tx: w * 0.5, ty: h * 0.85,
        firstMoveAt: null, dist: 0, moves: 0,
        time: { crowd: 0, quiet: 0, stage: 0, yeni: 0, none: 0 },
        visited: {}, entries: 0, lastZone: null,
        girisler: { crowd: 0, quiet: 0, stage: 0, yeni: 0 },
        kalis: { crowd: [], quiet: [], stage: [], yeni: [] }, suanKalis: 0,
        quietRun: 0, quietBest: 0,
        enIyi: { crowd: 0, quiet: 0, stage: 0, yeni: 0 }, suanRun: 0, suanKind: null,
        block: null, blocks: [], nextBlockAt: CFG.blockEvery,
        yeniAlanGorundu: false, yeniAlanaGitti: false, yeniAlanSure: 0
      };
      if (host) host.hud(GH.t('kalabalik.hud'), '');
    },

    act(a) {
      const s = this.state; if (!s) return;
      if (a.type === 'goto') {
        s.tx = a.x; s.ty = a.y; s.moves++;
        if (s.firstMoveAt === null) {
          s.firstMoveAt = s.t;
          /* M5: ilk dokunuş stratejik değil — hız temeline örnek. Eskiden
             doğrudan x_initiative'e giriyordu ve orada tepki hızı ölçüyordu. */
          GH.Hiz.ekle(s.firstMoveAt * 1000);
        }
        return;
      }
      // P1: yavaş grubu itip geçmek. Beklemek de bir seçenek — ölçülen bu.
      if (a.type === 'push' && s.block) {
        s.blocks.push({ pushed: true, waited: s.block.t });
        s.block = null;
      }
    },

    zoneAt(x, y, host) {
      const w = (host && host.w) || 360, h = (host && host.h) || 540;
      for (const z of CFG.zones) {
        if (z.acilisAt && (!this.state || this.state.t < z.acilisAt)) continue;
        const dx = x - z.x * w, dy = y - z.y * h;
        const r = z.r * Math.min(w, h);
        if (dx * dx + dy * dy <= r * r) return z;
      }
      return null;
    },

    update(dt, host) {
      const s = this.state; if (!s) return;
      s.t += dt;

      // yavaş grup: belirli aralıklarla önü kesiyor
      if (!s.block && s.blocks.length < CFG.blockCount && s.t >= s.nextBlockAt) {
        s.block = { t: 0 };
      }
      if (s.block) {
        s.block.t += dt;
        if (s.block.t * 1000 >= CFG.blockClearMs) {
          s.blocks.push({ pushed: false, waited: s.block.t });
          s.block = null;
          s.nextBlockAt = s.t + CFG.blockEvery;
        }
      } else if (s.blocks.length && s.nextBlockAt < s.t) {
        s.nextBlockAt = s.t + CFG.blockEvery;
      }

      if (!s.block) {
        const dx = s.tx - s.x, dy = s.ty - s.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > 1) {
          const step = Math.min(d, CFG.speed * dt);
          s.x += dx / d * step; s.y += dy / d * step;
          s.dist += step;
        }
      }

      const z = this.zoneAt(s.x, s.y, host);
      const key = z ? z.kind : 'none';
      s.time[key] += dt;
      if (z) {
        s.visited[z.id] = true;
        if (s.lastZone !== z.id) {
          if (s.lastZoneKind && s.suanKalis > 0) s.kalis[s.lastZoneKind].push(s.suanKalis);
          s.entries++; s.lastZone = z.id; s.lastZoneKind = z.kind;
          s.girisler[z.kind]++; s.suanKalis = 0;
        }
        s.suanKalis += dt;
      } else {
        if (s.lastZoneKind && s.suanKalis > 0) { s.kalis[s.lastZoneKind].push(s.suanKalis); s.suanKalis = 0; }
        s.lastZone = null; s.lastZoneKind = null;
      }

      /* Y2: sessizlikte kesintisiz kalma — miktar değil derinlik.
         Her tür için en uzun kesintisiz kalış ayrı tutuluyor; x_solitude
         bunları BİRBİRİNE oranlıyor, saniyeye değil (M5). */
      if (key === 'none') { s.suanRun = 0; s.suanKind = null; }
      else {
        if (s.suanKind !== key) { s.suanKind = key; s.suanRun = 0; }
        s.suanRun += dt;
        if (s.suanRun > s.enIyi[key]) s.enIyi[key] = s.suanRun;
      }
      if (key === 'quiet') {
        s.quietRun += dt;
        if (s.quietRun > s.quietBest) s.quietBest = s.quietRun;
      } else s.quietRun = 0;

      const yeni = CFG.zones.find(q => q.id === CFG.yeniAlanId);
      if (yeni && s.t >= yeni.acilisAt) {
        if (!s.yeniAlanGorundu) {
          s.yeniAlanGorundu = true;
          GH.Audio.note(4, 1, 0.2);
          /* M4: alanın açıldığı görünmezse "gitmemek" bir seçim değil,
             haberdar olmamak olur — ölçüm geçersizleşir. */
          if (host && host.hud) host.hud(GH.t('kalabalik.hud'), GH.t('kalabalik.newArea'));
        }
        if (z && z.id === CFG.yeniAlanId) { s.yeniAlanaGitti = true; s.yeniAlanSure += dt; }
      }

      if (s.t * 1000 >= CFG.durationMs) { if (host) host.finish(this.metrics()); }
    },

    metrics() {
      const s = this.state; if (!s) return {};
      /* M5: SÜRE PAYI yerine ZİYARET PAYI.
         Süre payı yürüme hızını ölçüyordu: yavaş el `goto`yu geç verir, geç
         varır, orada daha az kalır — aynı tercihle daha düşük sayı alırdı.
         "Kaç kez oraya gitmeyi seçti" ise tamamen karardır; el hızı sadeleşir.
         Yol zamanı (none) paydada zaten yok. */
      const ziyaret = s.girisler.crowd + s.girisler.quiet + s.girisler.stage;
      const alanda = s.time.crowd + s.time.quiet + s.time.stage;
      if (ziyaret <= 0 || alanda <= 0) return {};

      const x_crowd = GH.clamp01(s.girisler.crowd / ziyaret * CFG.crowdGain);
      const x_stage = GH.clamp01(s.girisler.stage / ziyaret * CFG.stageGain);

      /* Y2: x_crowd'un aritmetik tümleyeni DEĞİL — sessizlikte DAYANABİLME.
         M5: mutlak saniye yerine kişinin KENDİ en uzun kalışına oran. Yavaş
         oyuncunun bütün kalışları uzundur; en uzun kalışa bölünce geriye
         "sessizlikte, en çok kaldığı yer kadar kalabiliyor mu" sorusu kalır.
         Ortalama yerine en uzun kalış kullanılıyor: ortalama, ziyaret sayısı
         azken (2-3 kalış) gürültüye açık. */
      /* Kişinin KENDİ ortalama duraklamasına oran. Yavaş oyuncunun bütün
         duraklamaları uzundur; kendi ölçeğine bölününce geriye "sessizlikte
         diğer yerlerden daha uzun mu kalıyor" sorusu kalır.
         `yeni` alan bilerek dışarıda: o x_novelty'nin konusu, sessizliğin değil. */
      /* M5: süre ORANI yerine SIRALAMA. "Sessizlikte, kendi alışkanlığından
         daha uzun kalıyor mu" sorusu duraklama sürelerinin mutlak uzunluğuna
         değil, birbirine göre sırasına bakar — el hızı bütün süreleri aynı
         yönde kaydırdığı için sıralama korunur, oran korunmaz. */
      const tumKalis = s.kalis.crowd.concat(s.kalis.quiet, s.kalis.stage);
      const medyan = tumKalis.length ? GH.median(tumKalis) : 0;
      const x_solitude = s.kalis.quiet.length
        ? GH.ratio(s.kalis.quiet.filter(d => d >= medyan).length, s.kalis.quiet.length)
        : (s.girisler.quiet === 0 ? 0 : null);

      /* M5: "ne kadar çabuk kımıldadı" terimi KALDIRILDI — o bir tepki hızı
         ölçümüydü, girişkenlik değil.
         Kalan terimler SIKLIK temelli: alanda geçirilen saniye başına kaç kez
         yer değiştirdi. Ham sayı kullanılsaydı yavaş oyuncu sabit sürede daha
         az tur attığı için daha az girişken görünürdü. */
      const activity = GH.clamp01(s.entries / CFG.initiativeEntries);
      const yayilim = GH.clamp01(Object.keys(s.visited).length / CFG.zones.length);
      const x_initiative = GH.clamp01(activity * 0.65 + yayilim * 0.35);

      /* x_roam: kaç ayrı alan görüldü + ne sıklıkla alan değiştirildi.
         M5: kat edilen MESAFE terimi kaldırıldı (mesafe yürüme hızıyla doğru
         orantılıydı); geçiş sayısı da sıklığa çevrildi. */
      const seen = Object.keys(s.visited).length / CFG.zones.length;
      const gecisler = GH.clamp01(s.entries / CFG.roamEntries);
      const x_roam = GH.clamp01(seen * 0.6 + gecisler * 0.4);

      // P1: A boyutuna ikinci kaynak. Önü kesildiğinde beklemeyi seçme oranı.
      // HEXACO-A'nın gentleness/patience alt yüzüne denk gelir.
      const x_yield = GH.ratio(s.blocks.filter(b => !b.pushed).length, s.blocks.length);

      /* M4: yeni alan açıldıktan sonra oraya gitti mi ve ne kadar kaldı.
         Alan hiç açılmadan oyun bittiyse null — davranış gözlenmedi. */
      const yeniAlan = CFG.zones.find(q => q.id === CFG.yeniAlanId);
      const kalanSure = Math.max(0, CFG.durationMs / 1000 - yeniAlan.acilisAt);
      const x_novelty = !s.yeniAlanGorundu ? null
        : GH.clamp01((s.yeniAlanaGitti ? CFG.noveltyBase : 0)
                     + (kalanSure > 0 ? (s.yeniAlanSure / kalanSure) * CFG.noveltyDwell : 0));

      return {
        x_crowd: x_crowd,
        x_solitude: x_solitude,
        x_stage: x_stage,
        x_initiative: x_initiative,
        x_roam: x_roam,
        x_yield: x_yield,
        x_novelty: x_novelty
      };
    },

    pointer(phase, x, y) {
      const s = this.state; if (!s) return;
      if (s.block) { if (phase === 'down') this.act({ type: 'push' }); return; }
      if (phase === 'down' || phase === 'move') this.act({ type: 'goto', x: x, y: y });
    },

    draw(ctx, h) {
      const s = this.state; if (!s) return;
      const P = GH.PAL;
      const mn = Math.min(h.w, h.h);

      for (const z of CFG.zones) {
        const cx = z.x * h.w, cy = z.y * h.h, r = z.r * mn;
        const col = z.kind === 'crowd' ? 'rgba(216,163,60,0.16)'
          : z.kind === 'quiet' ? 'rgba(63,157,117,0.14)'
          : 'rgba(79,127,212,0.20)';
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = col; ctx.fill();
        ctx.strokeStyle = P.line; ctx.lineWidth = 1; ctx.stroke();

        if (z.kind === 'crowd') {
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * Math.PI * 2 + s.t * 0.25;
            ctx.beginPath();
            ctx.arc(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, 5, 0, Math.PI * 2);
            ctx.fillStyle = P.ghost; ctx.fill();
          }
        }
        ctx.fillStyle = P.ghost; ctx.font = '500 12px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(GH.t('kalabalik.' + z.kind), cx, cy + r + 16);
      }

      ctx.beginPath(); ctx.arc(s.x, s.y, 11, 0, Math.PI * 2);
      ctx.fillStyle = P.paper; ctx.fill();

      // yavaş grup: önünü kesiyor
      if (s.block) {
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.arc(s.x - 34 + i * 17, s.y - 34, 8, 0, Math.PI * 2);
          ctx.fillStyle = P.gold; ctx.fill();
        }
        ctx.fillStyle = P.paper; ctx.font = '600 14px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(GH.t('kalabalik.blocked'), h.w / 2, h.h * 0.9);
        ctx.fillStyle = P.ghost; ctx.font = '500 12px system-ui';
        ctx.fillText(GH.t('kalabalik.push'), h.w / 2, h.h * 0.94);
      }

      const left = Math.max(0, 1 - (s.t * 1000) / CFG.durationMs);
      ctx.fillStyle = P.line; ctx.fillRect(0, 0, h.w, 4);
      ctx.fillStyle = P.blue; ctx.fillRect(0, 0, h.w * left, 4);
    },

    finish() { return null; }
  };

  GH.addGame('kalabalik', {
    game: G,
    i18n: {
      tr: {
        'kalabalik.title': 'Kalabalık',
        'kalabalik.brief': 'Bir festival alanındasın. Dokunduğun yere yürürsün. Nerede durmak istersen orada dur.',
        'kalabalik.hud': 'Festival',
        'kalabalik.crowd': 'meydan',
        'kalabalik.quiet': 'sessiz köşe',
        'kalabalik.stage': 'sahne',
        'kalabalik.yeni': 'yeni alan',
        'kalabalik.newArea': 'Yeni bir alan açıldı',
        'kalabalik.blocked': 'Yavaş bir grup önünü kesti',
        'kalabalik.push': 'beklersen geçerler · dokunursan itip geçersin'
      },
      en: {
        'kalabalik.title': 'The Crowd',
        'kalabalik.brief': 'You are at a festival. Tap to walk. Stay wherever you like.',
        'kalabalik.hud': 'Festival',
        'kalabalik.crowd': 'square',
        'kalabalik.quiet': 'quiet corner',
        'kalabalik.stage': 'stage',
        'kalabalik.yeni': 'new area',
        'kalabalik.newArea': 'A new area opened',
        'kalabalik.blocked': 'A slow group blocks your way',
        'kalabalik.push': 'wait and they pass · tap to push through'
      }
    }
  });
})();
