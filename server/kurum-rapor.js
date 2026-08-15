/* server/kurum-rapor.js — KURUM RAPORU (görev 13).

   ── ADAY RAPORUNDAN NEDEN AYRI ──────────────────────────────────────────────
   İki ayrı belge, iki ayrı izleyici, iki ayrı sözleşme:

   | | Aday raporu | Kurum raporu |
   |---|---|---|
   | Dil | nitel, sayısız | sayısal, konum verir |
   | Ton | yalnız güçlü yan | bedel ve gerilim de |
   | Boyut adı | geçmez (M11) | geçer |
   | Amaç | kendini tanımak | karşılaştırılabilirlik ve savunulabilirlik |

   Aynı şablonu iki izleyiciye vermek ikisini de bozar: aday sayı görüp
   etiketlenir, kurum ise karar veremeyeceği kadar yumuşak bir metin alır.

   ── ÜÇ SERT KURAL ───────────────────────────────────────────────────────────
   1. **"İşe alınmalı / alınmamalı" DENMEZ.** Rapor bir karar değil, bir girdi
      üretir. Eşik koymak kurumun işi ve sorumluluğudur.
   2. **YAŞ ARALIĞI KURUMA GİTMEZ.** Adaya yazılı olarak "yalnızca testin adil
      çalıştığını denetlemek için; kuruma iletilmiyor" dendi. Bu dosyada o alan
      hiç okunmaz.
   3. **YÜZDELİK DENMEZ.** Norm havuzu yok (B5). Karşılaştırma yalnızca "bu
      havuzdaki adaylara göre" yapılır ve öyle etiketlenir.
   ─────────────────────────────────────────────────────────────────────────── */

'use strict';

const motor = require('./motor.js');

/* Boyut başına kurum dili: ne ölçüyor, yüksekliğin getirdiği, BEDELİ.
   Bedel dili yalnız burada var — aday raporunda yok (ROADMAP kararı). */
const BOYUT = {
  H: {
    ad: 'Dürüstlük–Alçakgönüllülük',
    olcer: 'Gözetim yokken de kurala uyma, avantajı kullanmama eğilimi.',
    yuksek: 'Denetim gerektirmeyen işlerde, para ve bilgiye erişimde güvenilir.',
    dusuk: 'Fırsatı değerlendirme eğilimi yüksek; satış gibi rollerde avantaj olabilir.',
    bedel: 'Çok yüksek H, agresif pazarlık gereken rollerde geri çekilmeye yol açabilir.'
  },
  E: {
    ad: 'Duyarlılık',
    olcer: 'Riske ve kayba tepki, tehlikeyi önceden görme.',
    yuksek: 'Riski erken fark eder, uyarıları ciddiye alır.',
    dusuk: 'Baskı altında sakin kalır, kayıptan sonra hızla toparlar.',
    bedel: 'Yüksek E belirsizlik yüksekken karar hızını düşürebilir; düşük E gerçek riski hafife alabilir.'
  },
  X: {
    ad: 'Dışadönüklük',
    olcer: 'Sosyal ortamda konumlanma, görünür olma, söz alma.',
    yuksek: 'Görünürlük ve temas gerektiren rollerde rahat.',
    dusuk: 'Derin odak gerektiren, kesintisiz çalışmada rahat.',
    bedel: 'Yüksek X yalnız çalışılan derin işlerde huzursuzluk yaratabilir; düşük X temsil gerektiren rollerde zorlanır.'
  },
  A: {
    ad: 'Uyumluluk',
    olcer: 'Haksızlık sonrası davranış, bağışlama, sıkıştırmadan bekleyebilme.',
    yuksek: 'Sürtüşmeyi büyütmez, uzun ortaklıkları taşır.',
    dusuk: 'Sınır koyar, kendi payını savunur.',
    bedel: 'Çok yüksek A, kötü bir anlaşmayı sürdürme riskini taşır; çok düşük A ekip içi sürtünmeyi artırabilir.'
  },
  C: {
    ad: 'Özdisiplin',
    olcer: 'Doğruluk, doğrulama, plan yapma, baskı altında özeni koruma.',
    yuksek: 'Hata maliyeti yüksek işlerde güvenli.',
    dusuk: 'Hızlı ilerler, kusursuzluk beklenmeyen işlerde verimli.',
    bedel: 'Çok yüksek C, hız gereken işlerde gecikmeye; düşük C, kontrol gerektiren işlerde hataya yol açabilir.'
  },
  O: {
    ad: 'Açıklık',
    olcer: 'Yeniyi araştırma, çeşitlilik arayışı, alışkanlıktan çıkma.',
    yuksek: 'Tanımsız problemlerde ve değişimde rahat.',
    dusuk: 'Yerleşik süreçleri istikrarla yürütür.',
    bedel: 'Yüksek O tekrar eden işlerde sıkılabilir; düşük O yöntem değişimine direnç gösterebilir.'
  }
};

/* Bu havuzdaki adaylara göre konum. POPÜLASYON DEĞİL — etiketi öyle. */
function havuzKonumu(dagilim, boyut, skor) {
  const a = dagilim[boyut];
  if (!a || a.length < 10) return null;      // az örnekte konum söylemek yanıltıcı
  let altta = 0;
  for (const v of a) { if (v < skor) altta++; }
  return { pay: Math.round(altta / a.length * 100), n: a.length };
}

/* Bir aday için kurum raporu üretir. Havuz kontrolü ÇAĞIRANIN işi. */
function uret(db, adayId, opts) {
  const o = opts || {};
  const aday = db.aday.bul(adayId);
  if (!aday) return null;

  const oturumlar = db.oturum.adayinkiler(adayId).filter(x => !x.gecersiz);
  if (!oturumlar.length) return null;
  const oturum = oturumlar[0];                       // en yenisi

  const dagilim = o.dagilim || db.kurum.havuzDagilimi();
  const K = motor.GH.KAL;

  /* ---- boyutlar ---- */
  const boyutlar = motor.boyutlar.map(b => {
    const skor = oturum.boyutlar[b];
    const guven = oturum.guven[b];
    const tut = oturum.tutarlilik ? oturum.tutarlilik[b] : null;
    const kaynak = oturum.kaynakSayisi ? oturum.kaynakSayisi[b] : null;
    const meta = BOYUT[b];

    const uyarilar = [];
    if (guven !== null && guven < K.score.minDimConfidence) {
      uyarilar.push({
        tur: 'dusuk_guven',
        metin: 'Bu boyutta beklenen ölçümlerin bir kısmı oluşmadı; skor daha az veriye dayanıyor.'
      });
    }
    if (tut !== null && tut !== undefined && tut < K.tutarlilik.esik) {
      uyarilar.push({
        tur: 'dusuk_tutarlilik',
        metin: 'Bu boyutu ölçen farklı oyunlar birbirinden ayrıştı. Skor tek bir yönü değil, ortalamayı temsil ediyor — tek başına ağırlık verilmemeli.'
      });
    }
    if (kaynak !== null && kaynak !== undefined && kaynak < 2) {
      uyarilar.push({
        tur: 'tek_kaynak',
        metin: 'Bu boyut tek bir oyundan ölçüldü; ölçülen şeyin ne kadarının oyuna ait olduğu ayrılamıyor.'
      });
    }

    return {
      boyut: b, ad: meta.ad, olcer: meta.olcer,
      skor, guven, tutarlilik: tut === undefined ? null : tut, kaynakSayisi: kaynak,
      yon: skor >= 50 ? 'yuksek' : 'dusuk',
      okuma: skor >= 50 ? meta.yuksek : meta.dusuk,
      bedel: meta.bedel,
      havuzKonumu: havuzKonumu(dagilim, b, skor),
      uyarilar
    };
  });

  /* ---- eksik ölçüm ---- */
  const eksik = Object.keys(oturum.metrikler).filter(k => oturum.metrikler[k] === null);
  const guvenler = motor.boyutlar.map(b => oturum.guven[b]).filter(g => g !== null);
  const ortGuven = guvenler.length ? guvenler.reduce((a, b) => a + b, 0) / guvenler.length : 0;

  return {
    uretildi: new Date().toISOString(),
    ornek: !!aday.ornek,

    /* Kimlik — YAŞ ARALIĞI YOK (bkz. dosya başındaki 2. kural). */
    aday: {
      id: aday.id,
      ad: aday.ad,
      sehir: aday.sehir,
      egitim: aday.egitim,
      durum: aday.durum,
      roller: aday.roller,
      sektorler: aday.sektorler,
      /* Telefon teklif kanalıdır ve havuz rızası bunu kapsar; yine de ayrı
         alanda duruyor ki panelde ayrı ele alınabilsin. */
      iletisim: { telefon: aday.telefon || null }
    },

    oturum: {
      id: oturum.id,
      tarih: oturum.basladiAt,
      motorSurumu: oturum.motorSurumu,
      oturumSayisi: oturumlar.length,
      dogrulamaKodu: oturum.rapor ? oturum.rapor.dogrulamaKodu : null
    },

    boyutlar,

    olcumKalitesi: {
      ortalamaGuven: Math.round(ortGuven * 100) / 100,
      dusukGuvenBoyutlari: boyutlar.filter(b => b.uyarilar.some(u => u.tur === 'dusuk_guven')).map(b => b.boyut),
      dusukTutarlilikBoyutlari: boyutlar.filter(b => b.uyarilar.some(u => u.tur === 'dusuk_tutarlilik')).map(b => b.boyut),
      olusmayanOlcumSayisi: eksik.length,
      olusmayanOlcumler: eksik,
      toplamOlcum: Object.keys(oturum.metrikler).length
    },

    /* ---- savunulabilirlik ----
       Bu bölüm raporun en önemli parçasıdır ve KISALTILAMAZ: kuruma ne
       vermediğimizi söylemeden ne verdiğimizi söylemek yanıltıcı olur. */
    savunulabilirlik: {
      neDegil: [
        'Bu bir yetenek, zekâ ya da performans testi değildir.',
        'Bu rapor "işe alınmalı" ya da "alınmamalı" demez ve diyemez. Eşik koymak ve karar vermek kurumun işidir.',
        'Skorlar 0–100 arası bir KONUMDUR, popülasyon yüzdeliği değildir. Norm havuzu henüz kurulmadı.'
      ],
      nasilOlculdu: [
        'Aday altı mini oyun oynadı; kararlarından ' + motor.metrikAdlari.length +
          ' davranış ölçümü türetildi ve HEXACO’nun altı boyutuna yansıtıldı.',
        'Oyunlar hangi boyutu ölçtüğünü adaya söylemez; ölçüm baskı altında verilen kararlardan gelir.',
        'Ölçüm motoru sürümü: ' + oturum.motorSurumu + '. Her oturuma yazılır, ağırlıklar değişirse geçmiş yeniden hesaplanabilir.'
      ],
      bilinenSinirlar: [
        'Doğrulama çalışması (dış ölçütle karşılaştırma) henüz yapılmadı.',
        'Karşılaştırma yalnızca BU HAVUZDAKİ adaylara göredir; genel nüfusa göre değildir.',
        'Adayın yaş aralığı yalnızca ölçümün adil çalıştığını denetlemek için toplanır ve kuruma iletilmez.',
        'Tek oturum, tek zaman. Test–tekrar güvenilirliği için aday 6–12 ay sonra tekrar oynatılabilir.'
      ]
    }
  };
}

/* ── KARŞILAŞTIRMA (görev 16) ────────────────────────────────────────────────
   Yan yana koymak SIRALAMAK DEĞİLDİR. Bu fonksiyon bilerek bir "kazanan"
   üretmez, toplam puan hesaplamaz, adayları sıralamaz — çağıranın verdiği
   sırayı korur.

   Sebebi ürünün en temel kuralı: rapor "işe alınmalı" demez. Karşılaştırmaya
   bir toplam puan koysaydık, o puan fiilen bir tavsiye olurdu ve kurum
   raporundaki bütün ihtiyat dili anlamını yitirirdi.

   Verilen şey: her boyutta kimin nerede durduğu, ve o boyutta karşılaştırmanın
   GÜVENİLİR OLUP OLMADIĞI. İkincisi olmadan yan yana sayılar yanıltır —
   düşük güvenle ölçülmüş 72 ile tam güvenle ölçülmüş 68 aynı şey değildir.
   ─────────────────────────────────────────────────────────────────────────── */
function karsilastir(db, adayIdler, opts) {
  const o = opts || {};
  const dagilim = o.dagilim || db.kurum.havuzDagilimi();

  const adaylar = [];
  for (const adayId of adayIdler) {
    const r = uret(db, adayId, { dagilim });
    if (!r) continue;
    adaylar.push({
      adayId: r.aday.id,
      ad: r.aday.ad,
      sehir: r.aday.sehir,
      egitim: r.aday.egitim,
      durum: r.aday.durum,
      roller: r.aday.roller,
      ornek: r.ornek,
      oturumTarihi: r.oturum.tarih,
      boyutlar: r.boyutlar.reduce((acc, b) => {
        acc[b.boyut] = {
          skor: b.skor, guven: b.guven, tutarlilik: b.tutarlilik,
          kaynakSayisi: b.kaynakSayisi, uyariSayisi: b.uyarilar.length
        };
        return acc;
      }, {}),
      olcumKalitesi: r.olcumKalitesi
    });
  }

  /* Boyut başına: aralık ve karşılaştırmanın güvenilir olup olmadığı. */
  const boyutlar = motor.boyutlar.map(b => {
    const skorlar = adaylar.map(a => a.boyutlar[b].skor);
    const enDusuk = Math.min.apply(null, skorlar);
    const enYuksek = Math.max.apply(null, skorlar);
    const fark = enYuksek - enDusuk;

    /* Ölçümü zayıf olan aday varsa o boyutta karşılaştırma yapılmamalı. */
    const zayif = adaylar.filter(a => a.boyutlar[b].uyariSayisi > 0).map(a => a.adayId);

    /* Fark ölçüm gürültüsünden küçükse "aralarında fark yok" demek daha
       dürüsttür. Eşik kalibrasyonla birlikte duruyor. */
    const anlamli = fark >= motor.GH.KAL.karsilastirma.enAzFark;

    return {
      boyut: b,
      ad: BOYUT[b].ad,
      enDusuk, enYuksek, fark,
      anlamliFark: anlamli,
      zayifOlculenler: zayif,
      /* Karşılaştırılabilir mi: hem fark anlamlı hem kimsenin ölçümü zayıf değil. */
      guvenilir: anlamli && zayif.length === 0
    };
  });

  return {
    uretildi: new Date().toISOString(),
    adaylar,
    boyutlar,
    /* Panelde de yazılı olsun diye burada: metin tek yerde dursun. */
    not: 'Karşılaştırma bir sıralama değildir. Bu tablo toplam puan üretmez ve ' +
         'aday sıralamaz; hangi boyutta kimin nerede durduğunu ve o boyutta ' +
         'karşılaştırmanın güvenilir olup olmadığını gösterir.'
  };
}

module.exports = { uret, karsilastir, BOYUT, havuzKonumu };
