/* server/routes/health.js — sunucu ayakta mı?
   İçeriği kasten sığdır: veritabanına ya da başka bir servise bakmaz.
   Bağımlılık sağlığı (görev 2'den sonra) ayrı bir uca yazılır ki
   "ayakta" ile "sağlıklı" karışmasın. */

'use strict';

const CFG = require('../config.js');
const respond = require('../respond.js');

module.exports = function health(req, res) {
  const payload = { ok: true, service: CFG.service, api: CFG.apiVersion,
                    time: new Date().toISOString() };
  /* Production health should not disclose runtime or process uptime. */
  if (!CFG.production) {
    payload.node = process.version;
    payload.uptimeSec = Math.round(process.uptime());
  }
  respond.json(res, 200, payload);
};
