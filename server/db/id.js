/* server/db/id.js — iç ID üretimi.
   Zaman sıralı + çakışmaya dayanıklı (ULID biçimi: 48 bit ms + 80 bit rastgele,
   Crockford base32, 26 karakter). Sıralı olması önemli: birincil anahtar
   üzerindeki eklemeler B-ağacının sonuna düşer, indeks parçalanmaz.

   ID bir sır DEĞİLDİR (ROADMAP). Giriş anahtarı ayrı üretilir (görev 5). */

'use strict';

const crypto = require('node:crypto');

const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';   // I, L, O, U yok — karıştırılmasın

function base32(bytes, uzunluk) {
  let bits = 0, deger = 0, out = '';
  for (const b of bytes) {
    deger = (deger << 8) | b;
    bits += 8;
    while (bits >= 5) { out += ABC[(deger >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += ABC[(deger << (5 - bits)) & 31];
  return out.slice(0, uzunluk);
}

function uret(simdi) {
  const ms = Number.isFinite(simdi) ? simdi : Date.now();
  const zaman = Buffer.alloc(6);
  zaman.writeUIntBE(ms, 0, 6);
  return base32(zaman, 10) + base32(crypto.randomBytes(10), 16);
}

/* Halka açık rapor doğrulama kodu: XXXX-XXXX, okunabilir alfabeyle.
   Benzersizliği veritabanı zorlar; çakışmada çağıran yeniden üretir. */
function dogrulamaKodu() {
  const b = crypto.randomBytes(8);
  const s = base32(b, 8);
  return s.slice(0, 4) + '-' + s.slice(4, 8);
}

module.exports = { uret, dogrulamaKodu };
