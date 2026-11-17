/* server/router.js — küçük yönlendirici.
   Birebir yollar (`/api/kayit`) ve tek seviyeli parametre (`/api/oturum/:id`)
   destekler. Desen dili bilerek fakir: ihtiyaç doğmadan karmaşıklık eklenmiyor.
   Parametreler `req.gh.params` içine konur. */

'use strict';

const respond = require('./respond.js');
const CFG = require('./config.js');
const { safeLogPath } = require('./guvenlik.js');

function parcala(yol) {
  return yol.split('/').filter(Boolean);
}

function createRouter() {
  const rotalar = [];   // { parcalar, yontem, isleyici }

  function add(yontem, desen, isleyici) {
    const m = yontem.toUpperCase();
    rotalar.push({ parcalar: parcala(desen), yontem: m, desen, isleyici });
    if (m === 'GET') rotalar.push({ parcalar: parcala(desen), yontem: 'HEAD', desen, isleyici });
    return api;
  }

  function esles(rota, parcalar) {
    if (rota.parcalar.length !== parcalar.length) return null;
    const params = {};
    for (let i = 0; i < parcalar.length; i++) {
      const p = rota.parcalar[i];
      if (p[0] === ':') params[p.slice(1)] = decodeURIComponent(parcalar[i]);
      else if (p !== parcalar[i]) return null;
    }
    return params;
  }

  /* İsteği karşıladıysa true döner.
     Yol eşleşip yöntem eşleşmiyorsa 405 + Allow verilir; 404 ile karıştırılmaz. */
  function handle(req, res) {
    const parcalar = parcala(req.gh.path);
    const yolEslesenler = [];

    for (const rota of rotalar) {
      const params = esles(rota, parcalar);
      if (!params) continue;
      yolEslesenler.push(rota.yontem);
      if (rota.yontem !== req.method) continue;

      req.gh.params = params;
      try {
        const r = rota.isleyici(req, res);
        /* async işleyici: hatası yutulmasın. */
        if (r && typeof r.catch === 'function') r.catch(err => hata(err, req, res));
      } catch (err) {
        hata(err, req, res);
      }
      return true;
    }

    if (yolEslesenler.length) {
      respond.notAllowed(res, [...new Set(yolEslesenler)].filter(y => y !== 'HEAD'));
      return true;
    }
    return false;
  }

  function hata(err, req, res) {
    /* Girdi hataları kullanıcının suçu; 400 döner ve mesajı görünür.
       Diğer her şey 500 ve ayrıntısı yalnız kayda düşer. */
    if (err && err.ghDurum) {
      respond.fail(res, err.ghDurum, err.ghKod || 'gecersiz_girdi', err.message);
      return;
    }
    const safe = safeLogPath(req.gh.path);
    if (CFG.production) console.error('[gh] beklenmeyen rota hatasi ' + req.method + ' ' + safe);
    else console.error('[gh] rota hatası ' + req.method + ' ' + safe, err);
    respond.serverError(res);
  }

  const api = {
    add, handle,
    /* Kayıtlı desenler — `belge-test.js` README'nin uç tablosunu buradan
       denetler. Elle tutulan bir uç listesi bir gün gerçekten eskir. */
    desenler: () => rotalar.filter(r => r.yontem !== 'HEAD')
                           .map(r => ({ yontem: r.yontem, desen: r.desen })),
    get:  (p, h) => add('GET', p, h),
    post: (p, h) => add('POST', p, h)
  };
  return api;
}

module.exports = { createRouter };
