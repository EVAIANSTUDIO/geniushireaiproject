/* 35-kalibrasyon.js — KALİBRASYON SABİTLERİ (M7).

   ── KURAL ───────────────────────────────────────────────────────────────────
   Ölçümün ÖLÇEĞİNİ belirleyen her sayı buradadır. Oyunun kendi mekaniğini
   belirleyen sayılar (kaç tur, kaç saniye, kaç karo) oyun dosyasında kalır.

   Ayrım şu soruyla yapılır: **bu sayıyı değiştirirsem oyun mu değişir, yoksa
   aynı oyunun ürettiği SAYI mı?** Oyun değişiyorsa mekaniktir, sayı değişiyorsa
   kalibrasyondur.

   Neden tek yerde: M7 kalibrasyonu, M6 dağılımına bakıp bu değerleri ayarlamak
   demektir. Altı dosyaya dağılmış sabitlerle bu iş yapılamaz — ve daha kötüsü,
   bir sayının neden o değerde olduğu kaybolur.

   Değiştirmeden önce `node sim.js 1000` çalıştır, sonra tekrar çalıştır, farkı
   gör. `node kal-test.js` hedefleri denetler.
   ─────────────────────────────────────────────────────────────────────────── */

GH.KAL = {

  /* ---------- motor: ham metrikten 0-100 skora ---------- */
  score: {
    /* Boyut merkezi ve kazancı verilmediğinde kullanılan yedek katsayı. */
    gain: 1.35,

    /* ── M7 (8 Ağu 2026) ────────────────────────────────────────────────────
       Her boyutun HAM ortalaması farklı yerde oturuyor: C 0.691 iken A 0.537.
       Hepsini 0.5 varsaymak C'yi ölçeğin üst yarısına hapsediyordu — nüfusun
       %90'ı 66-87 arasına sıkışıyordu, yani 100 puanlık ölçeğin 21'i
       kullanılıyordu.

       `merkez` her boyutun gözlenen ham ortalamasıdır; `boyutKazanci` ham
       standart sapmayı hedef yayılıma (0.15) taşır.

       ⚠️ BU SAYILAR SENTETİK DAĞILIMDAN TÜRETİLDİ. Gerçek norm havuzu
       geldiğinde (B5) yeniden hesaplanacak. Bu yüzden çıkan sayıya "yüzdelik"
       denmez — 0-100 arası bir konumdur. Yeniden türetmek için:
           node kal-ayarla.js 800
       C'nin kazancı belirgin biçimde yüksek (3.2): ham yayılımı en dar olan
       boyut o. M2 zaten "C aşırı beslenmiş olabilir" demişti — kazancı yüksek
       tutmak sorunu gizler, çözmez. Kayıtlıdır. */
    merkez:       { H: 0.725, E: 0.515, X: 0.603, A: 0.537, C: 0.691, O: 0.664 },
    boyutKazanci: { H: 1.77,  E: 1.81,  X: 1.55,  A: 1.03,  C: 3.20,  O: 1.30 },
    floor: 0.02,          // uçlarda tam 0/100 gösterme payı
    varianceGain: 4,      // varyansı 0-1'e taşıyan katsayı (GH.steadiness)
    lowConfidence: 0.6,   // bunun altındaki oturum "düşük güven"
    minDimConfidence: 0.5 // bunun altındaki boyut zayıf sayılır
  },

  /* ---------- M10: iç tutarlılık ---------- */
  tutarlilik: {
    /* Kaynaklar arası ağırlıklı standart sapmayı 0-1'e taşır.
       0.15 sapma (iki kaynak 0.30 ayrışmış) -> 0.64 tutarlılık. */
    kazanc: 2.4,
    /* Bunun altındaki boyut için rapor açıkça uyarır.
       0.45 seçildi: sentetik nüfusta oyuncuların ~%23'ünde en az bir boyut
       işaretleniyor. 0.60 olsaydı %86 — herkese çıkan uyarı uyarı değildir,
       gürültüdür ve okunmaz hale gelir. 0.35 olsaydı %2 — gerçek tutarsızlığı
       kaçırırdı. Eşik, uyarının OKUNABİLİR kalacağı yerdedir.
       Gerçek veri gelince (M12) yeniden bakılacak. */
    esik: 0.45,
    /* En az kaç ayrı OYUN o boyutu ölçmüş olmalı ki tutarlılık anlamlı olsun.
       Tek kaynakla "kaynaklar uyuşuyor mu" sorusu sorulamaz. */
    enAzKaynak: 2,
    /* Bir oyunun o boyuttaki ağırlık payı bunun altındaysa kaynak sayılmaz:
       %4'lük bir katkının diğerinden sapması bir tutarsızlık kanıtı değildir. */
    enAzPay: 0.08
  },

  /* ---------- karşılaştırma (görev 16) ---------- */
  karsilastirma: {
    /* İki adayın bir boyuttaki farkı bunun altındaysa "fark var" denmez.
       8 puan ~ yarım standart sapma (kalibre edilmiş dağılımda ss ~15).
       Daha küçük farkları anlamlı saymak, ölçüm gürültüsünü karar gerekçesine
       çevirmek olurdu. */
    enAzFark: 8
  },

  /* ---------- öneri sıralaması (görev 17) ---------- */
  siralama: {
    /* İki adayın uyum puanı arasındaki fark bunun altındaysa AYNI KADEMEDE
       gösterilirler. Sayı `karsilastirma.enAzFark` ile aynı olmak zorunda:
       ikisi de "bu ölçekte kaç puan gerçek bir fark sayılır" sorusunun
       cevabıdır. Farklı olsalardı karşılaştırma "fark yok" derken sıralama
       birini üste koyardı ve ikisi de aynı ekranda görünürdü. */
    kademeFarki: 8,

    /* En fazla kaç boyut tercih edilebilir. Altı boyutun hepsine ağırlık
       vermek bir TOPLAM PUAN üretmektir — görev 16'da tam da bunu reddettik.
       Dört, "bu rol için gerçekten hangi üç şey önemli" sorusunu sormaya
       zorlar. Sınır ürünün duruşunu koruyor, hesabı değil. */
    enFazlaTercih: 4,

    /* Tercih ağırlığı bu aralıkta. Daha geniş bir aralık (1-10) sahte bir
       hassasiyet duygusu verir: 7 ile 8 arasındaki farkı savunabilecek bir
       kurum yok. */
    enAzAgirlik: 1,
    enFazlaAgirlik: 3
  },

  /* ---------- oyun başına normalizasyon ---------- */

  kasa: {
    grabThreshold: 0.15   // Y5: "hepsini aldı" eşiği, taban etkisine karşı
  },

  nabiz: {
    reactivityGain: 2     // K2: işaretli değişimi 0-1'e taşır
  },

  kalabalik: {
    crowdGain: 1.7,       // ziyaret payını 0-1'e taşır
    stageGain: 2.6,
    solitudeGain: 0.55,   // kendi duraklamalarına göre sessizlik payı
    initiativeEntries: 9, // bu kadar alan değişimi girişkenlikte tavan
    roamEntries: 12,
    noveltyBase: 0.55,    // yeni alana hiç uğramanın payı
    noveltyDwell: 1.2     // kalan süreye göre orada geçirilen pay
  },

  denge: {
    harshThreshold: 0.15  // "neredeyse hiç bırakmadı" eşiği
  },

  sira: {
    hasteFactor: 0.45,    // H1: kişinin KENDİ medyanının bu oranından hızlı = acele
    persistGain: 1.2      // özendeki değişimi 0-1'e taşır
  },

  kesif: {
    resilienceSpan: 3     // kötü olay başına kaç açılış tam dayanıklılık sayılır
  }
};

/* Motor bu adı kullanıyor; tek kaynak GH.KAL.score. */
GH.CFG.score = GH.KAL.score;
