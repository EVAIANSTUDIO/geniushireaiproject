/* server/db/kimlik.js — giriş anahtarları ve jetonlar.

   Kural: sır saklanmaz, ÖZETİ saklanır. Üretilen değer bir kez döner ve bir
   daha hiçbir yerden okunamaz. Veritabanı sızsa bile kimse giriş yapamaz. */

'use strict';

const crypto = require('node:crypto');
const id = require('./id.js');

/* Anahtarlar 32 bayt rastgele; url-güvenli base64. Tahmin edilemez. */
const sirUret = () => crypto.randomBytes(32).toString('base64url');
const ozetle  = (s) => crypto.createHash('sha256').update(String(s), 'utf8').digest('hex');

/* Sabit zamanlı karşılaştırma gerekmiyor: eşleşme özet üzerinden indeksli
   sorguyla yapılıyor, dize karşılaştırması yok. */

module.exports = function kimlikRepo(db) {

  function jetonUret(adayId, tur, omurMs) {
    const jeton = sirUret();
    const simdi = Date.now();
    db.yaz(`INSERT INTO giris_oturumu (id, aday_id, ozet, tur, olusturuldu_at, gecerli_bitis)
            VALUES (?,?,?,?,?,?)`,
      id.uret(simdi), adayId, ozetle(jeton), tur, simdi, simdi + omurMs);
    return jeton;
  }

  /* Geçerliyse { adayId, tur } döner; süresi dolmuş / sonlandırılmışsa null. */
  function jetonDogrula(jeton) {
    if (!jeton) return null;
    const r = db.tek('SELECT * FROM giris_oturumu WHERE ozet=?', ozetle(jeton));
    if (!r) return null;
    if (r.sonlandirildi_at) return null;
    if (r.gecerli_bitis < Date.now()) return null;
    return { adayId: r.aday_id, tur: r.tur, gecerliBitis: r.gecerli_bitis };
  }

  function jetonSonlandir(jeton) {
    if (!jeton) return false;
    const r = db.yaz('UPDATE giris_oturumu SET sonlandirildi_at=? WHERE ozet=? AND sonlandirildi_at IS NULL',
      Date.now(), ozetle(jeton));
    return r.changes > 0;
  }

  /* ---------- sihirli bağlantı ---------- */

  function girisAnahtariUret(adayId, omurMs) {
    const anahtar = sirUret();
    const simdi = Date.now();
    return db.islem(() => {
      /* Yeni anahtar istendiğinde eskiler yakılır: posta kutusunda biriken
         eski bağlantılar sonsuza kadar geçerli kalmasın. */
      db.yaz(`UPDATE giris_anahtari SET kullanildi_at=?
              WHERE aday_id=? AND kullanildi_at IS NULL`, simdi, adayId);
      db.yaz(`INSERT INTO giris_anahtari (id, aday_id, ozet, olusturuldu_at, gecerli_bitis)
              VALUES (?,?,?,?,?)`,
        id.uret(simdi), adayId, ozetle(anahtar), simdi, simdi + omurMs);
      return anahtar;
    });
  }

  /* Tek kullanımlık: başarıyla tüketilirse adayId döner, ikinci çağrıda null.
     Tüketme ve okuma tek işlemde — iki sekme aynı anda tıklarsa biri kazanır. */
  function girisAnahtariKullan(anahtar) {
    if (!anahtar) return null;
    return db.islem(() => {
      const oz = ozetle(anahtar);
      const r = db.tek('SELECT * FROM giris_anahtari WHERE ozet=?', oz);
      if (!r) return null;
      if (r.kullanildi_at) return null;               // ikinci kullanım
      if (r.gecerli_bitis < Date.now()) return null;  // süresi dolmuş
      const y = db.yaz('UPDATE giris_anahtari SET kullanildi_at=? WHERE id=? AND kullanildi_at IS NULL',
        Date.now(), r.id);
      if (!y.changes) return null;                    // yarış: başkası tüketti
      return { adayId: r.aday_id };
    });
  }

  /* Süresi geçmiş kayıtları siler. Açılışta ve elle çağrılabilir. */
  function temizle() {
    const simdi = Date.now();
    const a = db.yaz('DELETE FROM giris_anahtari WHERE gecerli_bitis < ?', simdi);
    const o = db.yaz('DELETE FROM giris_oturumu  WHERE gecerli_bitis < ?', simdi);
    return { anahtar: a.changes, oturum: o.changes };
  }

  return { jetonUret, jetonDogrula, jetonSonlandir,
           girisAnahtariUret, girisAnahtariKullan, temizle, ozetle };
};
