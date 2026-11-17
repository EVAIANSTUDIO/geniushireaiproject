/* server/db/index.js — veritabanı erişiminin TEK kapısı.
   Sunucu kodu `require('./db')` der, dosya yolunu ve sürücüyü bilmez.
   Repo işlevleri (aday, oturum, riza, silme) buradan sarkar. */

'use strict';

const CFG = require('../config.js');
const driver = require('./driver.js');
const goc = require('./goc.js');

function ac(yol, opts) {
  const db = driver.ac(yol || CFG.dbPath);
  if (!opts || opts.goc !== false) goc.uygula(db, opts && opts.log);

  const bag = {
    ham: db,
    islem: (fn) => db.islem(fn),
    kapat: () => db.kapat(),
    semaSurumu: () => goc.mevcutSurum(db)
  };

  bag.aday   = require('./aday.js')(db);
  bag.oturum = require('./oturum.js')(db);
  bag.riza   = require('./riza.js')(db);
  bag.aydinlatma = require('./aydinlatma.js')(db);
  bag.kimlik = require('./kimlik.js')(db);
  bag.kurum  = require('./kurum.js')(db);
  bag.silme  = require('./silme.js')(db, bag);

  return bag;
}

module.exports = { ac };
