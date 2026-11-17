/* server/db/riza.js — rıza kaydı.
   Rıza bir onay kutusu DEĞİL, tarihli ve sürümlü bir kayıttır. KVKK'da ispat
   yükü bizdedir: metin bir gün güncellenince eski rızaların hangi sürüme ait
   olduğu bilinmek zorunda.

   Bu yüzden tablo YALNIZCA EKLENİR. Geri çekme de bir satırdır (verildi=0);
   eski satır güncellenmez, silinmez. Güncel durum = en son satır.

   Hizmetin kendisi ayrı açık rıza kutusu değildir. İki isteğe bağlı amaç:
     · 'havuz' — kurumlar ile profil paylaşımı / önerilme
     · 'arastirma' — oyun verisinin model doğrulaması için ikincil analizi.
   Birine izin vermek diğerinin yerine geçmez; verilmemiş izin = hayır. */

'use strict';

const id = require('./id.js');

const TURLER = ['havuz', 'arastirma'];

module.exports = function rizaRepo(db) {

  function kaydet(adayId, tur, verildi, metinSurumu, at) {
    if (!TURLER.includes(tur)) throw new Error('bilinmeyen rıza türü: ' + tur);
    const s = String(metinSurumu || '').trim();
    if (!s) throw new Error('metin sürümü zorunlu — sürümsüz rıza ispat edilemez');
    if (!db.tek('SELECT 1 AS v FROM aday WHERE id=?', adayId)) throw new Error('aday yok: ' + adayId);

    const kayit = id.uret();
    db.yaz('INSERT INTO riza (id, aday_id, tur, verildi, metin_surumu, at) VALUES (?,?,?,?,?,?)',
      kayit, adayId, tur, verildi ? 1 : 0, s, at || Date.now());
    return sonKayit(adayId, tur);
  }

  function satirdan(r) {
    if (!r) return null;
    return { id: r.id, adayId: r.aday_id, tur: r.tur, verildi: !!r.verildi,
             metinSurumu: r.metin_surumu, at: r.at };
  }

  /* En son satır güncel durumdur. Eşit zaman damgasında id sıralaması karar
     verir — id zaman sıralı üretildiği için doğru satırı seçer. */
  const sonKayit = (adayId, tur) => satirdan(db.tek(
    'SELECT * FROM riza WHERE aday_id=? AND tur=? ORDER BY at DESC, id DESC LIMIT 1', adayId, tur));

  const verdiMi = (adayId, tur) => { const s = sonKayit(adayId, tur); return !!(s && s.verildi); };

  const gecmis = (adayId, tur) => db.hepsi(
    tur ? 'SELECT * FROM riza WHERE aday_id=? AND tur=? ORDER BY at, id'
        : 'SELECT * FROM riza WHERE aday_id=? ORDER BY at, id',
    ...(tur ? [adayId, tur] : [adayId])).map(satirdan);

  return { kaydet, sonKayit, verdiMi, gecmis, TURLER };
};
