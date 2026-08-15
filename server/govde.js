/* server/govde.js — istek gövdesini JSON olarak okur.

   Sınır aşıldığında gövde okunmaya DEVAM EDİLMEZ (sınırı okuduktan sonra
   reddetmek sınırı hiç koymamakla aynı şeydir), ama bağlantı hemen koparılmaz:
   önce 413 cevabı yazılır, soket ondan SONRA kapanır. Yoksa istemci "fetch
   failed" görür ve neden reddedildiğini asla öğrenemez. */

'use strict';

const CFG = require('./config.js');
const { girdiHatasi } = require('./dogrulama.js');

function jsonOku(req, res) {
  return new Promise((coz, red) => {
    const tur = String(req.headers['content-type'] || '');
    if (!/^application\/json\b/.test(tur)) {
      return red(girdiHatasi('gövde application/json olmalı', 415, 'desteklenmeyen_tur'));
    }

    /* Content-Length biliniyorsa tek bayt okumadan reddet. */
    const bildirilen = Number(req.headers['content-length']);
    if (Number.isFinite(bildirilen) && bildirilen > CFG.bodyLimitBytes) {
      return red(sinirHatasi(req, res));
    }

    let boyut = 0, bitti = false;
    const parcalar = [];

    req.on('data', (p) => {
      if (bitti) return;
      boyut += p.length;
      if (boyut > CFG.bodyLimitBytes) {
        bitti = true;
        req.pause();
        return red(sinirHatasi(req, res));
      }
      parcalar.push(p);
    });

    req.on('error', (e) => { if (!bitti) { bitti = true; red(e); } });

    req.on('end', () => {
      if (bitti) return;
      bitti = true;
      const ham = Buffer.concat(parcalar).toString('utf8').trim();
      if (!ham) return coz({});
      try {
        const o = JSON.parse(ham);
        if (o === null || typeof o !== 'object' || Array.isArray(o)) {
          return red(girdiHatasi('gövde bir JSON nesnesi olmalı'));
        }
        coz(o);
      } catch {
        red(girdiHatasi('gövde geçerli JSON değil'));
      }
    });
  });
}

/* Cevap yazıldıktan SONRA soketi kapatır: istemci 413'ü okuyabilsin. */
function sinirHatasi(req, res) {
  if (res && !res.headersSent) {
    res.setHeader('Connection', 'close');
    res.once('finish', () => { try { req.destroy(); } catch { /* zaten kapalı */ } });
  }
  return girdiHatasi('gövde çok büyük (en fazla ' + CFG.bodyLimitBytes + ' bayt)',
                     413, 'govde_buyuk');
}

module.exports = { jsonOku };
