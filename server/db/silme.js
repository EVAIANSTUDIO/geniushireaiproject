/* server/db/silme.js — KVKK silme hakkı (B6).
   ────────────────────────────────────────────────────────────────────────
   SİLME = BAĞI KOPARMAK, İSMİ BOŞALTMAK DEĞİL.

   İsmi çıkarılmış ama hâlâ aday kaydına bağlı veri KVKK'da *takma
   adlaştırılmış* sayılır ve hâlâ kişisel veridir — silme talebi onu da kapsar.
   Yalnızca bağı tamamen kopmuş, geri dönüşü olmayan kayıt anonimdir.

   Uygulama (tek işlem):
     1. Her oturumun ölçümü `anonim_olcum`a kopyalanır — YENİ id ile.
        Oturum id'si, aday id'si, tam zaman damgası, tam şehir TAŞINMAZ.
     2. Aday satırı silinir; yabancı anahtarlar oturum/metrik/skor/rapor/rıza/
        cihaz kayıtlarını CASCADE ile götürür.

   Kopyada yalnız kaba kova kalır (yaş aralığı, bölge, eğitim, ay). Gerekçe:
   M8'in yanlılık analizi grup değişkeni ister, anonimlik ayrıntı istemez.
   ──────────────────────────────────────────────────────────────────────── */

'use strict';

const id = require('./id.js');
const { bolgeBul } = require('./bolge.js');
const CFG = require('../config.js');

function ay(ms) {
  if (!Number.isFinite(ms)) return null;
  const d = new Date(ms);
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
}

module.exports = function silmeRepo(db, bag) {

  /* Adayı siler, ölçümünü anonim olarak bırakır.
     { silindi, anonimlestirilen } döner. */
  function adayiSil(adayId) {
    /* Canlida eski anonimlestirme yolunu otomatik calistirmayiz:
       arastirma riza ve yeniden tanimlama riski incelemeden sonra ele alinacak.
       Kisisel veri silme talebinde bagli kayitlar TAMAMEN silinir. */
    if (CFG.kvkkKati) return { ...adayiTamSil(adayId), anonimlestirilen: 0 };
    return db.islem(() => {
      const aday = db.tek('SELECT * FROM aday WHERE id=?', adayId);
      if (!aday) return { silindi: false, anonimlestirilen: 0 };

      const oturumlar = db.hepsi('SELECT * FROM oturum WHERE aday_id=?', adayId);
      let sayac = 0;

      for (const o of oturumlar) {
        const metrikler = {};
        for (const m of db.hepsi('SELECT ad, deger FROM ham_metrik WHERE oturum_id=?', o.id)) {
          metrikler[m.ad] = m.deger;
        }
        const boyutlar = {};
        let guvenToplam = 0, n = 0;
        for (const b of db.hepsi('SELECT * FROM boyut_skoru WHERE oturum_id=?', o.id)) {
          boyutlar[b.boyut] = b.skor; guvenToplam += b.guven; n++;
        }

        db.yaz(`INSERT INTO anonim_olcum
                  (id, motor_surumu, ay, yas_araligi, bolge, egitim, guven,
                   metrikler, boyutlar, eklendi_at)
                VALUES (?,?,?,?,?,?,?,?,?,?)`,
          id.uret(),                                   // YENİ id — oturum id'si taşınmaz
          o.motor_surumu,
          ay(o.bitti_at || o.basladi_at),              // ay, tam zaman damgası değil
          aday.yas_araligi,                            // kaba kova
          aday.sehir ? bolgeBul(aday.sehir) : null,    // bölge, tam şehir değil
          aday.egitim,                                 // kaba kova
          n ? guvenToplam / n : null,
          JSON.stringify(metrikler),
          JSON.stringify(boyutlar),
          Date.now());
        sayac++;
      }

      db.yaz('DELETE FROM aday WHERE id=?', adayId);   // CASCADE gerisini götürür
      return { silindi: true, anonimlestirilen: sayac };
    });
  }

  /* KVKK erişim talebi: adayın tam verisi (B6). Rapor değil, HER ŞEY. */
  function disaAktar(adayId) {
    const aday = bag.aday.bul(adayId);
    if (!aday) return null;
    return {
      aday,
      riza: bag.riza.gecmis(adayId),
      aydinlatma: bag.aydinlatma.gecmis(adayId),
      oturumlar: bag.oturum.adayinkiler(adayId),
      olusturuldu: new Date().toISOString()
    };
  }

  /* Ilgili kisinin kendisinin talep ettigi TAM SILME: yeni anonim veri
     kopyasi olusturmaz; kimlik, oturum, riza, notice ve rapor CASCADE silinir.
     Eskiden anonimlestirilmis kayitlarin kaynagini geri bulamaz. */
  function adayiTamSil(adayId) {
    const sonuc = db.yaz('DELETE FROM aday WHERE id=?', adayId);
    return { silindi: sonuc.changes > 0 };
  }

  const anonimSayi = () => db.tek('SELECT COUNT(*) AS c FROM anonim_olcum').c;

  return { adayiSil, adayiTamSil, disaAktar, anonimSayi };
};
