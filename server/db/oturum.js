/* server/db/oturum.js — ÖLÇÜM tarafı.
   Metrikler adaya değil OTURUMA bağlanır: aday 6-12 ay sonra tekrar oynar ve
   yeni oturum eskisini ezmemelidir (test-tekrar güvenilirliği).

   Skorlama burada YAPILMAZ ama YAPILABİLİR: motor `server/motor.js` üzerinden
   ön yüzle aynı dosyadan gelir. Faz 1'de skoru ön yüz hesaplar; sunucu yalnız
   yazar. B8 (toplu yeniden skorlama) geldiğinde ham metrikten `yenidenSkorla`
   ile üretilecek. */

'use strict';

const id = require('./id.js');
const motor = require('../motor.js');

module.exports = function oturumRepo(db) {

  /* Metrik adları sözleşmeye uymalı. Sessizce kabul edilen bir yazım hatası
     havuzu bozar ve geri dönüşü yoktur — kapıda durdurulur. */
  function metrikleriDenetle(metrikler) {
    const bilinmeyen = Object.keys(metrikler || {}).filter(ad => !motor.metrikVarMi(ad));
    if (bilinmeyen.length) {
      throw new Error('sözleşmede olmayan metrik: ' + bilinmeyen.join(', '));
    }
  }

  /* Bir oturumu bütün olarak yazar: metrikler, süreler, skorlar, cihaz.
     Tek işlem — yarım oturum diye bir şey olmaz. */
  function kaydet(adayId, oturum) {
    const o = oturum || {};
    metrikleriDenetle(o.metrikler);

    return db.islem(() => {
      /* Tekrar gönderim: aynı istemci anahtarı varsa yeni oturum AÇILMAZ,
         var olan döner. Ağ hatasında kuyruğa alınıp tekrar denenen istek
         adayı havuzda ikiye bölmesin. */
      if (o.istemciAnahtari) {
        const varolan = db.tek('SELECT id FROM oturum WHERE istemci_anahtari=?', o.istemciAnahtari);
        if (varolan) return bul(varolan.id);
      }

      const simdi = Date.now();
      const oid = id.uret(simdi);

      db.yaz(`INSERT INTO oturum
                (id, aday_id, motor_surumu, tohum, basladi_at, bitti_at,
                 gecersiz, gecersiz_sebep, ornek, olusturuldu_at, istemci_anahtari)
              VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        oid, adayId,
        o.motorSurumu || motor.surum,
        o.tohum == null ? null : (o.tohum | 0),
        o.basladiAt || simdi,
        o.bittiAt == null ? null : o.bittiAt,
        o.gecersiz ? 1 : 0,
        o.gecersizSebep || null,
        o.ornek ? 1 : 0,
        simdi,
        o.istemciAnahtari || null);

      /* null geçerli bir değerdir: "bu davranış gözlenmedi" (E1 kuralı).
         Bu yüzden eksik metrik atlanmaz, NULL olarak YAZILIR — "ölçülmedi" ile
         "hiç gönderilmedi" ayrımı sonradan kurtarılamaz. */
      for (const ad of motor.metrikAdlari) {
        const v = (o.metrikler || {})[ad];
        const sayi = (typeof v === 'number' && isFinite(v)) ? Math.min(1, Math.max(0, v)) : null;
        db.yaz('INSERT INTO ham_metrik (oturum_id, ad, deger) VALUES (?,?,?)', oid, ad, sayi);
      }

      for (const [oyun, bilgi] of Object.entries(o.oyunlar || {})) {
        const ms = typeof bilgi === 'number' ? bilgi : (bilgi && bilgi.ms);
        if (Number.isFinite(ms)) {
          db.yaz('INSERT INTO oyun_suresi (oturum_id, oyun, ms) VALUES (?,?,?)', oid, oyun, ms | 0);
        }
      }

      if (o.cihaz) {
        const c = o.cihaz;
        db.yaz(`INSERT INTO cihaz_bilgisi
                  (oturum_id, isaretleyici, ekran_w, ekran_h, dpr, dokunmatik, ua)
                VALUES (?,?,?,?,?,?,?)`,
          oid, c.pointer || c.isaretleyici || null,
          (c.w | 0) || null, (c.h | 0) || null,
          Number.isFinite(c.dpr) ? c.dpr : null,
          c.touch == null ? null : (c.touch ? 1 : 0),
          c.ua ? String(c.ua).slice(0, 120) : null);
      }

      skorYaz(oid, o.skor || motor.skorla(o.metrikler || {}), o.metrikler || {});
      return bul(oid);
    });
  }

  function skorYaz(oturumId, skor, metrikler) {
    /* M10: tutarlılık ham metrikten hesaplanır, skorla birlikte yazılır.
       Ayrı saklanıyor çünkü güvenden farklı bir soruyu cevaplıyor. */
    const tut = motor.tutarlilik(metrikler || {});
    db.yaz('DELETE FROM boyut_skoru WHERE oturum_id=?', oturumId);
    for (const b of motor.boyutlar) {
      const ay = (tut.ayrinti && tut.ayrinti[b]) || {};
      db.yaz(`INSERT INTO boyut_skoru (oturum_id, boyut, skor, ham, guven, tutarlilik, kaynak_sayisi)
              VALUES (?,?,?,?,?,?,?)`,
        oturumId, b,
        Math.round(skor.dims[b]),
        skor.raw[b],
        skor.dimConfidence[b],
        tut[b] === null || tut[b] === undefined ? null : tut[b],
        ay.kaynakSayisi === undefined ? null : ay.kaynakSayisi);
    }
  }

  /* Ham metrikten yeniden hesaplar (M7 kalibrasyonu / B8 için).
     Ham metrik tek kaynaktır; boyut_skoru türevdir. */
  function yenidenSkorla(oturumId) {
    return db.islem(() => {
      const m = metrikleriGetir(oturumId);
      const skor = motor.skorla(m);
      skorYaz(oturumId, skor, m);
      db.yaz('UPDATE oturum SET motor_surumu=? WHERE id=?', motor.surum, oturumId);
      return skor;
    });
  }

  function metrikleriGetir(oturumId) {
    const out = {};
    for (const r of db.hepsi('SELECT ad, deger FROM ham_metrik WHERE oturum_id=?', oturumId)) {
      out[r.ad] = r.deger === null ? null : r.deger;
    }
    return out;
  }

  function bul(oturumId) {
    const r = db.tek('SELECT * FROM oturum WHERE id=?', oturumId);
    if (!r) return null;
    const boyutlar = {}, guven = {}, ham = {}, tutarlilik = {}, kaynakSayisi = {};
    for (const b of db.hepsi('SELECT * FROM boyut_skoru WHERE oturum_id=?', oturumId)) {
      boyutlar[b.boyut] = b.skor; guven[b.boyut] = b.guven; ham[b.boyut] = b.ham;
      tutarlilik[b.boyut] = b.tutarlilik;
      kaynakSayisi[b.boyut] = b.kaynak_sayisi;
    }
    const c = db.tek('SELECT * FROM cihaz_bilgisi WHERE oturum_id=?', oturumId);
    return {
      id: r.id, adayId: r.aday_id, motorSurumu: r.motor_surumu, tohum: r.tohum,
      basladiAt: r.basladi_at, bittiAt: r.bitti_at,
      gecersiz: !!r.gecersiz, gecersizSebep: r.gecersiz_sebep, ornek: !!r.ornek,
      metrikler: metrikleriGetir(oturumId),
      boyutlar, guven, ham, tutarlilik, kaynakSayisi,
      oyunlar: Object.fromEntries(
        db.hepsi('SELECT oyun, ms FROM oyun_suresi WHERE oturum_id=?', oturumId).map(x => [x.oyun, x.ms])),
      cihaz: c ? { isaretleyici: c.isaretleyici, w: c.ekran_w, h: c.ekran_h,
                   dpr: c.dpr, dokunmatik: c.dokunmatik === null ? null : !!c.dokunmatik, ua: c.ua } : null,
      rapor: raporGetir(oturumId)
    };
  }

  const adayinkiler = (adayId) =>
    db.hepsi('SELECT id FROM oturum WHERE aday_id=? ORDER BY basladi_at DESC', adayId).map(r => bul(r.id));

  /* ---------- rapor ---------- */

  /* Doğrulama kodu halka açıktır ve profili açmaz (B4). Giriş anahtarıyla
     karıştırılmaz — o gizli, tek kullanımlık ve süreli (görev 5). */
  function raporOlustur(oturumId, rapor) {
    const r = rapor || {};
    return db.islem(() => {
      const o = db.tek('SELECT motor_surumu FROM oturum WHERE id=?', oturumId);
      if (!o) throw new Error('oturum yok: ' + oturumId);

      /* Rapor bir kez üretilir. Doğrulama kodu paylaşım kartında yayımlanıyor;
         tekrar gönderimde kodun değişmesi yayımlanmış kodu geçersiz kılardı.
         Var olan rapor olduğu gibi döner. */
      const varolan = raporGetir(oturumId);
      if (varolan) return varolan;

      for (let deneme = 0; deneme < 8; deneme++) {
        const kod = r.dogrulamaKodu || id.dogrulamaKodu();
        if (db.tek('SELECT 1 AS v FROM rapor WHERE dogrulama_kodu=?', kod)) {
          if (r.dogrulamaKodu) throw new Error('doğrulama kodu zaten kullanımda');
          continue;
        }
        db.yaz(`INSERT INTO rapor (id, oturum_id, motor_surumu, arketip, guven,
                                   dusuk_guven, dogrulama_kodu, olusturuldu_at)
                VALUES (?,?,?,?,?,?,?,?)`,
          id.uret(), oturumId, r.motorSurumu || o.motor_surumu,
          String(r.arketip || ''), Number(r.guven || 0),
          r.dusukGuven ? 1 : 0, kod, Date.now());
        return raporGetir(oturumId);
      }
      throw new Error('benzersiz doğrulama kodu üretilemedi');
    });
  }

  function raporSatirdan(r) {
    if (!r) return null;
    return { id: r.id, oturumId: r.oturum_id, motorSurumu: r.motor_surumu,
             arketip: r.arketip, guven: r.guven, dusukGuven: !!r.dusuk_guven,
             dogrulamaKodu: r.dogrulama_kodu, olusturulduAt: r.olusturuldu_at };
  }

  const raporGetir  = (oturumId) => raporSatirdan(db.tek('SELECT * FROM rapor WHERE oturum_id=?', oturumId));
  const raporKodla  = (kod) => raporSatirdan(db.tek('SELECT * FROM rapor WHERE dogrulama_kodu=?', String(kod || '').toUpperCase()));
  const sayi        = () => db.tek('SELECT COUNT(*) AS c FROM oturum').c;

  return { kaydet, bul, adayinkiler, metrikleriGetir, yenidenSkorla,
           raporOlustur, raporGetir, raporKodla, sayi, metrikleriDenetle };
};
