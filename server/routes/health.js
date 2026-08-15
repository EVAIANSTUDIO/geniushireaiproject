/* server/routes/health.js — sunucu ayakta mı?
   İçeriği kasten sığdır: veritabanına ya da başka bir servise bakmaz.
   Bağımlılık sağlığı (görev 2'den sonra) ayrı bir uca yazılır ki
   "ayakta" ile "sağlıklı" karışmasın. */

'use strict';

const CFG = require('../config.js');
const respond = require('../respond.js');

module.exports = function health(req, res) {
  respond.json(res, 200, {
    ok: true,
    service: CFG.service,
    api: CFG.apiVersion,
    node: process.version,
    uptimeSec: Math.round(process.uptime()),
    time: new Date().toISOString()
  });
};
