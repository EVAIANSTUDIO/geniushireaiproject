/* Aydinlatma SUNUM kaydi. 'Okudum, kabul ediyorum' ya da riza degildir.
   Kullanici arayuzunun sundugu metnin surumu ile tarihli denetim izi tutulur.
   Metnin gercekte sunulmasi arayuzun sorumlulugudur; salt API bayragi ispat
   icin tek basina yeterli degildir. */

'use strict';
const id = require('./id.js');

module.exports = function aydinlatmaRepo(db) {
  const satirdan = r => r ? ({
    id: r.id, adayId: r.aday_id, metinSurumu: r.metin_surumu, at: r.at
  }) : null;
  function kaydet(adayId, surum) {
    if (typeof surum !== 'string' || !/^[a-zA-Z0-9._-]{1,40}$/.test(surum))
      throw new Error('aydinlatma metin surumu gecersiz');
    const at = Date.now();
    db.yaz('INSERT INTO aydinlatma_kaydi (id, aday_id, metin_surumu, at) VALUES (?,?,?,?)',
      id.uret(at), adayId, surum, at);
    return son(adayId);
  }
  const son = adayId => satirdan(db.tek(
    'SELECT * FROM aydinlatma_kaydi WHERE aday_id=? ORDER BY at DESC, id DESC LIMIT 1',
    adayId));
  const gecmis = adayId => db.hepsi(
    'SELECT * FROM aydinlatma_kaydi WHERE aday_id=? ORDER BY at, id', adayId).map(satirdan);
  return { kaydet, son, gecmis };
};
