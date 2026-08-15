/* server/pozisyon.js — POZİSYON PROFİLİ VE ÖNERİ SIRALAMASI (görev 17).

   ── EN ÖNEMLİ CÜMLE ─────────────────────────────────────────────────────────
   Bu dosya bir SIRALAMA üretir, bir KARAR değil. Sıra, kurumun kendi yazdığı
   tercihe göre havuzu okuma sırasıdır — "önce şuna bak" demektir, "şunu işe al"
   değil. Ürünün en eski kuralı hâlâ geçerli: sistem işe alınmalı/alınmamalı
   demez.

   Sıralama bu kuralı arkadan delebilecek TEK özelliktir, çünkü sıralı bir liste
   kendi başına bir tavsiye gibi okunur. Bu yüzden üç koruma kodun içine
   gömülüdür ve testlidir:

   1. **Gerekçe olmadan sıra yok.** Her adayın uyum puanı, hangi tercihten kaç
      puan geldiğini gösteren bir `gerekce` dizisiyle birlikte döner. Gerekçe
      üretilemiyorsa sıra da üretilmez.
   2. **Tercih olmadan sıralama yok.** Boş tercihle çağrılırsa hata verir.
      Ölçütsüz bir sıra, keyfî bir sırayı otorite gibi gösterir.
   3. **Gürültü kadar fark sıra değildir.** Uyum farkı eşiğin altında kalan
      adaylar AYNI KADEMEDE gösterilir (`GH.KAL.siralama.kademeFarki`, görev
      16'daki `enAzFark` ile aynı sayı). 1., 2., 3. diye dizmek, 74 ile 71
      arasında savunulamayacak bir fark iddia etmektir.

   ── ZAYIF ÖLÇÜM AŞAĞI İTİLMEZ ───────────────────────────────────────────────
   Bir adayın ilgili boyutu düşük güvenle ölçülmüşse uyum puanı CEZALANDIRILMAZ;
   yalnızca işaretlenir. Cezalandırmak, bizim ölçüm eksiğimizin faturasını adaya
   kesmek olurdu — ve kurum bunu hiç göremezdi. İşaretlemek ise kurumu "bu
   sayıya ne kadar güvenmeliyim" sorusuyla baş başa bırakır; doğru soru budur.
   ─────────────────────────────────────────────────────────────────────────── */

'use strict';

const motor = require('./motor.js');
const { BOYUT } = require('./kurum-rapor.js');
const v = require('./dogrulama.js');

const YONLER = { yuksek: 'yüksek', dusuk: 'düşük' };

/* Tercih listesini doğrular ve normalleştirir. Sunucu kendi veritabanından
   okuduğuna da güvenmez: profil bir kez yanlış yazıldıysa her sıralama yanlış
   çıkar ve kimse fark etmez. */
function tercihleriDogrula(ham) {
  const K = motor.GH.KAL.siralama;
  const liste = [].concat(ham || []);
  if (!liste.length) {
    throw v.girdiHatasi('sıralama için en az bir boyut tercihi gerekli', 400, 'tercih_yok');
  }
  if (liste.length > K.enFazlaTercih) {
    throw v.girdiHatasi('en fazla ' + K.enFazlaTercih + ' boyut tercih edilebilir — ' +
      'hepsine ağırlık vermek toplam puan üretmektir', 400, 'cok_tercih');
  }
  const gorulen = new Set();
  return liste.map(t => {
    const boyut = String(t && t.boyut || '').toUpperCase();
    if (motor.boyutlar.indexOf(boyut) < 0) {
      throw v.girdiHatasi('bilinmeyen boyut: ' + boyut, 400, 'gecersiz_boyut');
    }
    if (gorulen.has(boyut)) {
      throw v.girdiHatasi('aynı boyut iki kez tercih edilemez: ' + boyut, 400, 'tekrar_boyut');
    }
    gorulen.add(boyut);
    const yon = String(t.yon || 'yuksek');
    if (!YONLER[yon]) {
      throw v.girdiHatasi('yön "yuksek" ya da "dusuk" olmalı', 400, 'gecersiz_yon');
    }
    const a = Math.round(Number(t.agirlik) || K.enAzAgirlik);
    const agirlik = Math.max(K.enAzAgirlik, Math.min(K.enFazlaAgirlik, a));
    return { boyut, yon, agirlik };
  });
}

/* Bir adayın tek bir tercihe uyumu.
   Yön "yuksek" ise skorun kendisi, "dusuk" ise aynasıdır. Başka bir eğri
   (eşik, kare, sigmoid) kullanmıyoruz: her biri kuruma açıklanamayacak bir
   varsayım ekler. Düz doğru en azından savunulabilir. */
function katki(skor, yon) {
  return yon === 'dusuk' ? 100 - skor : skor;
}

function adayUyumu(aday, tercihler, K) {
  const gerekce = [];
  let toplamAgirlik = 0, toplamPuan = 0;
  let olculmeyen = 0;

  for (const t of tercihler) {
    const skor = aday.boyutlar[t.boyut];
    const guven = aday.guven ? aday.guven[t.boyut] : null;
    const tut = aday.tutarlilik ? aday.tutarlilik[t.boyut] : null;

    if (skor === undefined || skor === null) { olculmeyen++; continue; }

    const p = katki(skor, t.yon);
    toplamAgirlik += t.agirlik;
    toplamPuan += p * t.agirlik;

    const zayifSebep = [];
    if (guven !== null && guven !== undefined && guven < K.score.minDimConfidence) zayifSebep.push('düşük güven');
    if (tut !== null && tut !== undefined && tut < K.tutarlilik.esik) zayifSebep.push('kaynaklar ayrışmış');

    gerekce.push({
      boyut: t.boyut,
      ad: BOYUT[t.boyut].ad,
      yon: t.yon,
      agirlik: t.agirlik,
      skor,
      katki: p,
      guven: guven === undefined ? null : guven,
      tutarlilik: tut === undefined ? null : tut,
      zayif: zayifSebep.length > 0,
      /* Metin tek yerde: panel de rapor da aynı cümleyi göstersin. */
      metin: BOYUT[t.boyut].ad + ' ' + YONLER[t.yon] + ' arandı, ölçülen ' + skor +
             (t.yon === 'dusuk' ? ' (aranan yöne katkı ' + p + ')' : '') +
             (zayifSebep.length ? ' — ' + zayifSebep.join(', ') : '')
    });
  }

  /* Hiçbir tercih ölçülememişse uyum YOK — 0 değil. 0 yazmak "hiç uymuyor"
     demektir; doğrusu "bilmiyoruz". */
  const uyum = toplamAgirlik > 0 ? Math.round(toplamPuan / toplamAgirlik) : null;
  const zayifOlanlar = gerekce.filter(g => g.zayif).map(g => g.boyut);

  return {
    uyum,
    gerekce,
    olculmeyenTercih: olculmeyen,
    zayifOlculenler: zayifOlanlar,
    /* Sıra güvenilir mi: bütün tercihler ölçülmüş ve hiçbiri zayıf değil. */
    guvenilir: uyum !== null && olculmeyen === 0 && zayifOlanlar.length === 0
  };
}

/* Kademelere böler: bir aday, kademenin BAŞINDAKİ adaydan eşik kadar
   geride kalınca yeni kademe başlar. Komşuya değil kademe başına bakılıyor;
   komşuya bakılsaydı 8'er puanlık zincirle 30 puan aşağıya kadar herkes aynı
   kademede kalırdı ve kademe anlamını yitirirdi. */
function kademele(sirali, esik) {
  const kademeler = [];
  let acik = null;
  for (const a of sirali) {
    if (!acik || (acik.enYuksek - a.uyum) >= esik) {
      acik = { kademe: kademeler.length + 1, enYuksek: a.uyum, enDusuk: a.uyum, adaylar: [] };
      kademeler.push(acik);
    }
    acik.enDusuk = a.uyum;
    acik.adaylar.push(a.adayId);
    a.kademe = acik.kademe;
  }
  return kademeler;
}

/* ── ANA İŞLEV ───────────────────────────────────────────────────────────────
   `pozisyon`: { ad, rol, filtre, tercihler }. Kayıtlı profilden de gelebilir,
   tek seferlik de olabilir — ikisi de aynı yoldan geçsin diye ayrı imza yok. */
function sirala(db, pozisyon, opts) {
  const o = opts || {};
  const K = motor.GH.KAL;
  const tercihler = tercihleriDogrula(pozisyon && pozisyon.tercihler);

  /* Rol bir FİLTREDİR, puan değil (bkz. göç 007). Havuz filtresiyle aynı dil. */
  const filtre = Object.assign({}, pozisyon.filtre || {});
  if (pozisyon.rol) filtre.rol = [].concat(filtre.rol || [], pozisyon.rol);

  const havuz = db.kurum.havuzHepsi(filtre, o.sinir);
  const degerlendirilen = [];
  const olculemeyen = [];

  for (const aday of havuz.adaylar) {
    const u = adayUyumu(aday, tercihler, K);
    const satir = {
      adayId: aday.adayId, ad: aday.ad, sehir: aday.sehir, egitim: aday.egitim,
      durum: aday.durum, roller: aday.roller, ornek: aday.ornek,
      oturumTarihi: aday.oturumTarihi,
      boyutlar: aday.boyutlar, guven: aday.guven, tutarlilik: aday.tutarlilik,
      uyum: u.uyum, gerekce: u.gerekce, zayifOlculenler: u.zayifOlculenler,
      olculmeyenTercih: u.olculmeyenTercih, guvenilir: u.guvenilir
    };
    if (u.uyum === null) olculemeyen.push(satir); else degerlendirilen.push(satir);
  }

  /* Sıralama: uyuma göre azalan. Eşitlikte adayId — rastgele değil, KARARLI:
     aynı sorgu iki kez çalıştığında sıra değişirse kurum haklı olarak sisteme
     güvenmeyi bırakır. */
  degerlendirilen.sort((a, b) => (b.uyum - a.uyum) || (a.adayId < b.adayId ? -1 : 1));
  const kademeler = kademele(degerlendirilen, K.siralama.kademeFarki);

  return {
    uretildi: new Date().toISOString(),
    pozisyon: {
      id: pozisyon.id || null, ad: pozisyon.ad || null, rol: pozisyon.rol || null,
      filtre: pozisyon.filtre || {}, tercihler
    },
    toplam: degerlendirilen.length,
    havuzToplami: db.kurum.havuzSayisi({}),
    sinirDayandi: havuz.sinirDayandi,
    kademeSayisi: kademeler.length,
    kademeFarki: K.siralama.kademeFarki,
    kademeler,
    adaylar: degerlendirilen,

    /* Tercih edilen boyutu hiç ölçülememiş adaylar. Listeden düşürülmüyorlar,
       AYRI gösteriliyorlar: sessizce elemek, kurumun görmediği bir eleme
       yapmaktır — ve elenen kişi bizim ölçemediğimiz için eleniyor olurdu. */
    olculemeyenler: olculemeyen,

    not: 'Bu bir okuma sırasıdır, bir karar değildir. Sıra yalnızca yukarıdaki ' +
         'tercihlere göre hesaplandı; deneyim, teknik yeterlilik ve mülakat ' +
         'bu sıraya girmiyor. Uyum farkı ' + K.siralama.kademeFarki +
         ' puanın altında kalan adaylar aynı kademede gösterilir — aralarında ' +
         'ölçümle savunulabilir bir fark yoktur.'
  };
}

module.exports = { sirala, tercihleriDogrula, adayUyumu, kademele, katki };
