/* server/kimlik.js — HTTP tarafında kimlik: çerez oku, çerez yaz, yetki iste.

   Jeton çerezde durur ve `httpOnly`'dir: JavaScript okuyamaz, dolayısıyla bir
   XSS jetonu çalamaz. `SameSite=Lax` başka sitelerin bizim adımıza istek
   yapmasını engeller. */

'use strict';

const CFG = require('./config.js');
const { girdiHatasi } = require('./dogrulama.js');

const CEREZ = 'gh_jeton';

function cerezleriCoz(basliK) {
  const out = {};
  for (const parca of String(basliK || '').split(';')) {
    const i = parca.indexOf('=');
    if (i < 0) continue;
    const ad = parca.slice(0, i).trim();
    if (ad) out[ad] = decodeURIComponent(parca.slice(i + 1).trim());
  }
  return out;
}

const jetonuAl = (req) => cerezleriCoz(req.headers.cookie)[CEREZ] || null;

function jetonuYaz(res, jeton, omurMs) {
  const parcalar = [
    CEREZ + '=' + encodeURIComponent(jeton),
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=' + Math.floor(omurMs / 1000)
  ];
  if (CFG.guvenliCerez) parcalar.push('Secure');
  ekle(res, 'Set-Cookie', parcalar.join('; '));
}

function jetonuSil(res) {
  ekle(res, 'Set-Cookie', CEREZ + '=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
}

function ekle(res, ad, deger) {
  const mevcut = res.getHeader(ad);
  res.setHeader(ad, mevcut ? [].concat(mevcut, deger) : [deger]);
}

/* İstekteki jetonun sahibini döner ya da null. */
function kim(req) {
  if (!req.gh.kimCache) {
    req.gh.kimCache = { deger: req.gh.db.kimlik.jetonDogrula(jetonuAl(req)) || null };
  }
  return req.gh.kimCache.deger;
}

/* Bu isteğin `adayId` üzerinde hakkı var mı?

   Kasıtlı olarak "aday var mı" ile "yetkin var mı" AYNI cevabı veriyor (403):
   yetkisiz biri hangi ID'lerin var olduğunu 404/403 farkından öğrenmemeli. */
function gerektir(req, adayId, opts) {
  const o = opts || {};
  const sahip = kim(req);
  if (!sahip) throw girdiHatasi('giriş gerekli', 401, 'giris_gerekli');
  if (adayId && sahip.adayId !== adayId) {
    throw girdiHatasi('bu kayda erişim yok', 403, 'yetkisiz');
  }
  if (o.dogrulanmis && sahip.tur !== 'giris') {
    throw girdiHatasi('e-posta doğrulaması gerekli', 403, 'dogrulama_gerekli');
  }
  return sahip;
}

module.exports = { CEREZ, cerezleriCoz, jetonuAl, jetonuYaz, jetonuSil, kim, gerektir };
