/* server/gonderici.js — e-posta gönderimi.

   Lokalde GERÇEK POSTA GÖNDERİLMEZ: mesaj konsola basılır ve son N tanesi
   bellekte tutulur (testler ve demo için). Gerçek servis A8'de gelecek —
   sunucunun kendi postası kullanılmayacak: spam'e düşer, günlük sınırı vardır.

   Arayüz kasten dar: `gonder({ kime, konu, metin, bag })`. A8 geldiğinde
   yalnızca bu dosyanın içi değişir. */

'use strict';

const CFG = require('./config.js');

const kutu = [];   // sahte gelen kutusu

function gonder(mesaj) {
  const kayit = Object.assign({ at: Date.now() }, mesaj);
  kutu.push(kayit);
  if (kutu.length > CFG.sahteKutuSiniri) kutu.shift();

  if (CFG.gondericiSessiz) return kayit;
  console.log('\n┌─ [sahte e-posta] ────────────────────────────────');
  console.log('│ kime : ' + kayit.kime);
  console.log('│ konu : ' + kayit.konu);
  if (kayit.bag) console.log('│ bağ  : ' + kayit.bag);
  if (kayit.metin) console.log('│ ' + String(kayit.metin).split('\n').join('\n│ '));
  console.log('└──────────────────────────────────────────────────\n');
  return kayit;
}

const sonuncu = (kime) => {
  for (let i = kutu.length - 1; i >= 0; i--) if (!kime || kutu[i].kime === kime) return kutu[i];
  return null;
};

module.exports = { gonder, sonuncu, kutu, temizle: () => { kutu.length = 0; } };
