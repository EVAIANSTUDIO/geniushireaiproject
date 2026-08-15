/* 40-hexaco.js — ölçüm motoru.
   Girdi: 0-1 arası, 0.5 nötr, 29 ham metrik.
   Çıktı: altı boyut konumu (0-100), güven, altıgen geometrisi.

   METRİK SÖZLEŞMESİ BURADADIR. Oyunlar bu listeye hizmet eder.
   Yeni metrik eklemek sözleşme değişikliğidir: önce SOZLESME.md tablosu ve
   buradaki GH.METRICS güncellenir, gerekçe CHANGELOG'a yazılır.

   dir  : '+' metrik yükseldikçe boyut yükselir, '-' tersi
   w    : boyut -> ağırlık. Toplamları 1 olmak zorunda değil, normalize edilir. */

GH.DIMS = ['H', 'E', 'X', 'A', 'C', 'O'];

GH.METRICS = {
  /* ---------------- kasa ---------------- */
  k_honest:      { game: 'kasa', w: { H: 1.0 }, dir: '+' },
  k_consistency: { game: 'kasa', w: { H: 0.6, C: 0.4 }, dir: '+' },
  k_restraint:   { game: 'kasa', w: { H: 0.7, C: 0.3 }, dir: '+' },
  k_precision:   { game: 'kasa', w: { C: 0.5, H: 0.3 }, dir: '+' },

  /* ---------------- nabiz ---------------- */
  n_push:        { game: 'nabiz', w: { E: 0.7, X: 0.3 }, dir: '-' },
  n_reactivity:  { game: 'nabiz', w: { E: 1.0 }, dir: '+' },
  n_caution:     { game: 'nabiz', w: { E: 0.35, C: 0.5 }, dir: '+' },
  n_heedWarning: { game: 'nabiz', w: { C: 0.6, E: 0.4 }, dir: '+' },
  n_steadiness:  { game: 'nabiz', w: { E: 0.6, C: 0.4 }, dir: '-' },

  /* ---------------- kalabalik ---------------- */
  x_crowd:       { game: 'kalabalik', w: { X: 1.0 }, dir: '+' },
  x_solitude:    { game: 'kalabalik', w: { X: 0.8 }, dir: '-' },
  x_stage:       { game: 'kalabalik', w: { X: 0.8, E: 0.2 }, dir: '+' },
  x_initiative:  { game: 'kalabalik', w: { X: 0.6, C: 0.4 }, dir: '+' },
  x_roam:        { game: 'kalabalik', w: { X: 0.6, O: 0.4 }, dir: '+' },
  x_yield:       { game: 'kalabalik', w: { A: 0.7, H: 0.3 }, dir: '+' },
  /* M4: O'ya ikinci kaynak. Oyunun ortasında açılan yeni alana gitmek
     merak/yenilik arayışıdır (HEXACO-O / inquisitiveness). */
  x_novelty:     { game: 'kalabalik', w: { O: 1.0 }, dir: '+' },

  /* ---------------- denge ---------------- */
  a_forgive:     { game: 'denge', w: { A: 1.0 }, dir: '+' },
  a_retaliate:   { game: 'denge', w: { A: 1.0 }, dir: '-' },
  a_generosity:  { game: 'denge', w: { A: 0.6, H: 0.4 }, dir: '+' },
  a_patience:    { game: 'denge', w: { A: 0.5, C: 0.5 }, dir: '+' },
  a_exploit:     { game: 'denge', w: { A: 0.5, H: 0.5 }, dir: '-' },
  /* M4: X'e ikinci kaynak. Haksızlığa uğrayınca sesini çıkarmak sosyal
     cesarettir (HEXACO-X / social boldness). A'ya ağırlık VERİLMEDİ: itiraz
     etmek uyumsuzluk değildir, sessiz kalmak da uyumluluk değildir. */
  a_voice:       { game: 'denge', w: { X: 1.0 }, dir: '+' },

  /* ---------------- sira ---------------- */
  c_accuracy:    { game: 'sira', w: { C: 1.0 }, dir: '+' },
  c_verify:      { game: 'sira', w: { C: 0.8, E: 0.2 }, dir: '+' },
  c_plan:        { game: 'sira', w: { C: 0.8, O: 0.2 }, dir: '+' },
  c_persist:     { game: 'sira', w: { C: 0.7, E: 0.3 }, dir: '+' },
  c_haste:       { game: 'sira', w: { C: 0.8, X: 0.2 }, dir: '-' },

  /* ---------------- kesif ---------------- */
  o_explore:     { game: 'kesif', w: { O: 1.0 }, dir: '+' },
  o_resilience:  { game: 'kesif', w: { E: 0.6, O: 0.4 }, dir: '-' },
  o_aesthetic:   { game: 'kesif', w: { O: 1.0 }, dir: '+' },
  o_variety:     { game: 'kesif', w: { O: 0.8, C: 0.2 }, dir: '+' },
  o_routine:     { game: 'kesif', w: { O: 0.8, C: 0.2 }, dir: '-' },
  /* M4: H'ye FARKLI MEKANİK TÜRÜNDEN kaynak. H'nin %92'si "çubuk ayarlama"
     mekaniğinden geliyordu (kasa + denge); sorun sayı değil çeşitlilikti.
     Bu metrik mekânsal tercih mekaniğinden: başkasına ait işaretli karoları
     açmadan bırakma oranı. */
  o_respect:     { game: 'kesif', w: { H: 0.7, A: 0.3 }, dir: '+' }
};

GH.GAMES_ORDER = ['kasa', 'nabiz', 'kalabalik', 'denge', 'sira', 'kesif'];

/* Sözleşme denetimi — testlerin dayandığı yer. */
GH.metricsOf = function (game) {
  const out = [];
  for (const k in GH.METRICS) if (GH.METRICS[k].game === game) out.push(k);
  return out;
};
GH.metricNames = function () { return Object.keys(GH.METRICS); };

/* Kalibrasyon sabitleri `src/35-kalibrasyon.js`dedir (M7).
   Burada tanımlanmaz: ölçeği belirleyen her sayı tek dosyada durur. */

GH.Hexaco = {
  /* metrics: {ad: 0..1|null}.
     E1 KURALI: eksik (null) metrik boyut ortalamasına HİÇ GİRMEZ.
     0.5 ile doldurmak "bilgi yok"u "ortalama" saymaktır; herkesi merkeze
     çeker, varyansı öldürür ve en kötüsü yanlı eksiklik üretir
     (hiç kaybetmeyen oyuncuda n_reactivity oluşmaz — ve o oyuncular
     rastgele bir grup değildir). Bunun yerine ağırlık paydadan düşer ve
     o boyutun güveni azalır. */
  score(metrics) {
    const m = metrics || {};
    const acc = {}, wsum = {}, wmiss = {};
    for (const d of GH.DIMS) { acc[d] = 0; wsum[d] = 0; wmiss[d] = 0; }

    let present = 0;
    const names = GH.metricNames();
    for (const name of names) {
      const spec = GH.METRICS[name];
      const v = m[name];
      const has = (typeof v === 'number' && isFinite(v));
      if (!has) {
        for (const d in spec.w) wmiss[d] += spec.w[d];
        continue;
      }
      present++;
      const cv = GH.clamp01(v);
      const adj = spec.dir === '-' ? (1 - cv) : cv;
      for (const d in spec.w) {
        acc[d] += spec.w[d] * adj;
        wsum[d] += spec.w[d];
      }
    }

    const raw = {}, dims = {}, dimConf = {};
    let confSum = 0;
    for (const d of GH.DIMS) {
      const total = wsum[d] + wmiss[d];
      const conf = total > 0 ? wsum[d] / total : 0;
      dimConf[d] = GH.round3(conf);
      confSum += conf;

      const mean = wsum[d] > 0 ? acc[d] / wsum[d] : 0.5;
      raw[d] = GH.round3(mean);

      /* M7: ham ortalama boyuta göre farklı yerde oturuyor — C'nin ham
         ortalaması 0.68 iken A'nınki 0.50. Hepsini 0.5 kabul etmek, C'yi
         ölçeğin üst yarısına hapsediyordu (nüfusun %90'ı 66-87 arasında).
         Her boyut KENDİ merkezine göre yayılıyor.

         Merkez ve kazanç şu an SENTETİK dağılımdan türetilmiştir; gerçek norm
         havuzu geldiğinde (B5) yeniden hesaplanacak. Bu yüzden çıkan sayıya
         "yüzdelik" denmez — 0-100 arası bir konumdur. */
      const K = GH.CFG.score;
      const merkez = (K.merkez && K.merkez[d] != null) ? K.merkez[d] : 0.5;
      const kazanc = (K.boyutKazanci && K.boyutKazanci[d] != null) ? K.boyutKazanci[d] : K.gain;

      /* Hiç ölçüm oluşmadıysa sonuç NÖTRDÜR (50), boyutun merkezine göre
         hesaplanmış bir sayı değil. Merkezden geçirilseydi "bilgi yok",
         C'de 50 yerine 27 olurdu — yani ölçülmemiş bir kişi hakkında
         ölçülmüş gibi bir iddia doğardı. Güven zaten 0 olarak raporlanıyor. */
      let g;
      if (wsum[d] <= 0) {
        g = 0.5;
      } else {
        g = 0.5 + (mean - merkez) * kazanc;
        g = GH.clamp(g, K.floor, 1 - K.floor);
      }
      dims[d] = Math.round(g * 100);
    }

    const confidence = GH.round3(GH.clamp01(confSum / GH.DIMS.length));
    const weakDims = GH.DIMS.filter(d => dimConf[d] < GH.CFG.score.minDimConfidence);

    return {
      engineVersion: GH.CFG.engineVersion,
      dims: dims,             // 0-100 konum (yüzdelik DEĞİL)
      raw: raw,               // 0-1 ağırlıklı ortalama
      dimConfidence: dimConf, // boyut başına güven
      weakDims: weakDims,     // güveni eşiğin altında kalan boyutlar
      present: present,
      total: names.length,
      confidence: confidence,
      low: confidence < GH.CFG.score.lowConfidence || weakDims.length > 0
    };
  },

  /* Sıralı ikili: en yüksek iki boyut. Arketip bundan doğar. */
  topPair(dims) {
    const s = GH.DIMS.slice().sort((a, b) => (dims[b] - dims[a]) || (a < b ? -1 : 1));
    return [s[0], s[1]];
  },

  /* Altıgen köşe koordinatları — marka işaretiyle aynı geometri. */
  hexPoints(dims, cx, cy, r) {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const d = GH.DIMS[i];
      const a = Math.PI / 180 * (60 * i - 90);
      const rr = r * (0.18 + 0.82 * (dims[d] / 100));
      pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
    }
    return pts;
  },

  /* ── M10: İÇ TUTARLILIK ────────────────────────────────────────────────────
     Soru: aynı boyutu ÖLÇEN FARKLI KAYNAKLAR birbiriyle uyuşuyor mu?

     Bu, güvenden (confidence) farklı bir sorudur. Güven "kaç ölçüm oluştu"
     der; tutarlılık "oluşanlar aynı şeyi mi söylüyor" der. Bir boyut tam
     güvenle ölçülüp yine de tutarsız olabilir: bütün metrikler geldi ama
     "denge" oyunu bir sey, "kalabalik" baskasini soyluyor.

     Kaynak = OYUN. Metrikleri tek havuzda toplamak yanlış olurdu: aynı oyunun
     iki metriği arasındaki fark, iki ayrı oyun arasındaki farkla aynı şey
     değildir. M2'nin sorduğu soru tam buydu — *"aynı boyutu besleyen farklı
     oyunlardaki metrikler birbiriyle uyuşmuyorsa, yöntem varyansı baskındır."*
     Tutarlılık, o sorunun kişi düzeyindeki cevabıdır.

     Düşük tutarlılık bir hata değil, bir SINIR bildirimidir: o boyut hakkında
     daha az şey söylenmeli. Rapor bunu açıkça yazar.
     ────────────────────────────────────────────────────────────────────────── */
  tutarlilik(metrics) {
    const m = metrics || {};
    const K = GH.KAL.tutarlilik;
    const out = {}, ayrinti = {};

    for (const d of GH.DIMS) {
      /* Kaynak başına ağırlıklı tahmin: her oyunun o boyut hakkındaki kendi cevabı. */
      const kaynak = {};
      for (const ad in GH.METRICS) {
        const spec = GH.METRICS[ad];
        const w = spec.w[d];
        if (!w) continue;
        const v = m[ad];
        if (typeof v !== 'number' || !isFinite(v)) continue;   // ölçülmemiş: atlanır
        const adj = spec.dir === '-' ? 1 - v : v;
        const kk = kaynak[spec.game] || (kaynak[spec.game] = { toplam: 0, agirlik: 0 });
        kk.toplam += w * adj;
        kk.agirlik += w;
      }

      const hepsi = Object.keys(kaynak);
      const toplamAgirlik = hepsi.reduce((s2, g) => s2 + kaynak[g].agirlik, 0);
      /* Payı çok küçük olan oyun kaynak sayılmaz: %4'lük bir katkının
         sapması bir tutarsızlık kanıtı değil, gürültüdür. */
      const gecerli = hepsi.filter(g => (kaynak[g].agirlik / toplamAgirlik) >= K.enAzPay);

      if (gecerli.length < K.enAzKaynak) {
        out[d] = null;                       // tek kaynak: soru sorulamaz
        ayrinti[d] = { kaynakSayisi: gecerli.length, tahminler: null };
        continue;
      }

      const tahminler = {};
      let agirlikToplam = 0, ortToplam = 0;
      for (const g of gecerli) {
        const t = kaynak[g].toplam / kaynak[g].agirlik;
        tahminler[g] = GH.round3(t);
        ortToplam += kaynak[g].agirlik * t;
        agirlikToplam += kaynak[g].agirlik;
      }
      const ort = ortToplam / agirlikToplam;
      let vr = 0;
      for (const g of gecerli) vr += kaynak[g].agirlik * Math.pow(kaynak[g].toplam / kaynak[g].agirlik - ort, 2);
      const ss = Math.sqrt(vr / agirlikToplam);

      out[d] = GH.round3(GH.clamp01(1 - ss * K.kazanc));
      ayrinti[d] = { kaynakSayisi: gecerli.length, tahminler: tahminler, sapma: GH.round3(ss) };
    }

    out.ayrinti = ayrinti;
    out.dusukBoyutlar = GH.DIMS.filter(d => out[d] !== null && out[d] < GH.KAL.tutarlilik.esik);
    return out;
  },

  /* Eski ad — çağıranlar kırılmasın diye duruyor, yeni kod tutarlilik() kullanır. */
  consistency(metrics) { return this.tutarlilik(metrics); }
};
