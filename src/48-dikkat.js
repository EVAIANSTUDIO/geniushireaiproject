/* 48-dikkat.js — M9: DİKKATSİZ OYUN TESPİTİ.

   ── SORU ────────────────────────────────────────────────────────────────────
   Bu oturum bir kişiyi mi ölçtü, yoksa tuşa rastgele basan birini mi?

   Dikkatsiz oyun sessiz bir zehirdir: metrikler üretilir, skor çıkar, rapor
   makul görünür. Ama içindeki sayı bir davranış değil, gürültüdür. Havuza
   girdiğinde norm hesabını, yanlılık analizini ve kuruma verilen sözü birden
   bozar — ve hangi kayıtların böyle olduğu sonradan bilinemez.

   ── DURUŞ ───────────────────────────────────────────────────────────────────
   Bayrak bir SUÇLAMA DEĞİLDİR. "Bu kişi yalancı" demez; "bu oturum güvenilir
   bir ölçüm üretmedi" der. Karşılığı ceza değil, **tekrar oynama önerisidir**.
   Veri de silinmez: ham metrikler saklanır, yalnız işaretlenir. Yanlış pozitif
   olduğunda kaybedilen şey bir rapordur, bir insanın kaydı değil.

   ── ÜÇ İŞARET ───────────────────────────────────────────────────────────────
   1. Aşırı hızlı — oyunu tasarlanan sürenin çok altında bitirmek. Karar
      vermeye vakit ayırmamış demektir.
   2. Sıfır varyans — turdan tura hiç değişmemek. Tek bir düğmeye basıp
      bırakmanın imzası; gerçek kararlar birbirinden ayrışır.
   3. Ölçüm oluşmaması — metriklerin büyük kısmının null gelmesi. Oyuna hiç
      girilmemiş demektir.

   Tek işaret yetmez: eşik, kaç bağımsız işaretin birden yandığıdır. Bir işaret
   dikkatli ama tuhaf bir oyuncuda da yanabilir; üçü birden yanmaz.
   ─────────────────────────────────────────────────────────────────────────── */

GH.KAL.dikkat = {
  /* Oyun süresi, tasarlanan sürenin bu oranının altındaysa "aşırı hızlı".
     Tasarlanan süre oyunun kendi CFG'sinden gelir, buraya kopyalanmaz. */
  hizliOran: 0.35,
  hizliOyunSayisi: 2,       // kaç oyunda birden olursa işaret yanar

  /* Varyans temelli metrikler bu değerin üstündeyse "hiç değişmemiş" sayılır.
     1.0 = tam sıfır varyans. */
  sifirVaryansEsigi: 0.995,
  sifirVaryansSayisi: 2,    // kaç varyans metriğinde birden

  /* Ölçülemeyen metrik oranı. */
  eksikOran: 0.30,
  /* Bu oranın üstünde tek başına yeter: yarısından fazlası ölçülememiş bir
     oturum, başka hiçbir işaret yanmasa da rapor üretmemeli. */
  eksikAgirOran: 0.60,
  /* Bu oranın üstünde tek başına yeter: yarısından fazlası ölçülememiş bir
     oturum, başka hiçbir işaret yanmasa da rapor üretmemeli. */
  eksikAgirOran: 0.60,
  /* Bu oranın üstünde tek başına yeter: yarısından fazlası ölçülememiş bir
     oturum, başka hiçbir işaret yanmasa da rapor üretmemeli. */
  eksikAgirOran: 0.60,

  /* Bayrak için gereken işaret sayısı. */
  isaretEsigi: 2
};

/* Varyansı ölçen metrikler: bunların hepsi "kendi içinde ne kadar değişti"
   sorusunu sorar, dolayısıyla sıfır varyans hepsinde aynı anlama gelir. */
GH.VARYANS_METRIKLERI = ['k_precision', 'n_steadiness'];

GH.Dikkat = {

  /* metrikler: {ad: 0-1|null} · oyunlar: {oyunAdi: ms}
     { gecersiz, isaretler[], ayrinti } döner. */
  degerlendir(metrikler, oyunlar) {
    const K = GH.KAL.dikkat;
    const m = metrikler || {};
    const sure = oyunlar || {};
    const isaretler = [], ayrinti = {};

    /* ---- 1. aşırı hızlı ---- */
    const hizliOyunlar = [];
    for (const ad of GH.GAMES_ORDER) {
      const gecen = sure[ad];
      if (!Number.isFinite(gecen) || gecen <= 0) continue;
      const tasarlanan = GH.Dikkat.tasarlananSure(ad);
      if (!tasarlanan) continue;
      if (gecen < tasarlanan * K.hizliOran) hizliOyunlar.push(ad);
    }
    ayrinti.hizliOyunlar = hizliOyunlar;
    if (hizliOyunlar.length >= K.hizliOyunSayisi) isaretler.push('hizli');

    /* ---- 2. sıfır varyans ---- */
    const sabitler = GH.VARYANS_METRIKLERI.filter(ad => {
      const v = m[ad];
      return typeof v === 'number' && v >= K.sifirVaryansEsigi;
    });
    ayrinti.sabitMetrikler = sabitler;
    if (sabitler.length >= K.sifirVaryansSayisi) isaretler.push('sifirVaryans');

    /* ---- 3. ölçüm oluşmaması ---- */
    const adlar = GH.metricNames();
    const eksik = adlar.filter(ad => m[ad] === null || m[ad] === undefined);
    ayrinti.eksikOran = adlar.length ? eksik.length / adlar.length : 0;
    ayrinti.eksikMetrikler = eksik;
    if (ayrinti.eksikOran > K.eksikOran) isaretler.push('eksikOlcum');
    if (ayrinti.eksikOran > K.eksikAgirOran) isaretler.push('eksikOlcumAgir');

    return {
      gecersiz: isaretler.length >= K.isaretEsigi,
      isaretler: isaretler,
      ayrinti: ayrinti
    };
  },

  /* Oyunun tasarlanan süresi — oyunun kendi CFG'sinden okunur ki iki yerde
     tutulmasın. Tur temelli oyunlarda tur sayısı × tur süresi. */
  tasarlananSure(ad) {
    const g = GH.Host && GH.Host.games && GH.Host.games[ad];
    const c = g && g.cfg;
    if (!c) return 0;
    if (c.durationMs) return c.durationMs;                      // serbest süreli
    if (c.rounds && c.roundMs) return c.rounds * c.roundMs;      // turlu
    if (c.items && c.itemMs) return c.items * c.itemMs;          // kutulu
    if (c.rounds && c.limit && c.rate) {                         // nabız: dalış süresi
      return c.rounds * ((c.limit / c.rate) * 1000 + (c.settleMs || 0));
    }
    return 0;
  },

  /* Kullanıcıya gösterilecek sebep anahtarları (i18n). */
  sebepAnahtari(isaret) { return 'dikkat.' + isaret; }
};
