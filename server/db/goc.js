/* server/db/goc.js — göç düzeni (A2).
   Tablolar elle değil, `gocler/` altındaki numaralı .sql dosyalarıyla kurulur
   ve değişir. Uygulanan her göç `sema_surumu` tablosuna yazılır; bir göç
   ikinci kez çalışmaz. Lokal ile sunucu şeması böylece aynı kalır.

   Kural: uygulanmış bir göç dosyası ASLA düzenlenmez — yeni numara eklenir.
   Düzenlenen dosya, göçü çoktan almış veritabanlarında sessizce uygulanmaz. */

'use strict';

const fs = require('fs');
const path = require('path');

const KLASOR = path.join(__dirname, 'gocler');
const DESEN = /^(\d{3})-([a-z0-9-]+)\.sql$/;

function gocleriOku() {
  if (!fs.existsSync(KLASOR)) return [];
  return fs.readdirSync(KLASOR)
    .map(dosya => {
      const m = DESEN.exec(dosya);
      if (!m) return null;
      return { surum: Number(m[1]), ad: m[2], dosya, yol: path.join(KLASOR, dosya) };
    })
    .filter(Boolean)
    .sort((a, b) => a.surum - b.surum);
}

function tabloyuKur(db) {
  db.calistir(`
    CREATE TABLE IF NOT EXISTS sema_surumu (
      surum        INTEGER PRIMARY KEY,
      ad           TEXT NOT NULL,
      uygulandi_at INTEGER NOT NULL
    )`);
}

function mevcutSurum(db) {
  tabloyuKur(db);
  const r = db.tek('SELECT MAX(surum) AS s FROM sema_surumu');
  return (r && r.s) || 0;
}

/* Bekleyen göçleri sırayla uygular. Her göç KENDİ işleminde çalışır:
   biri patlarsa öncekiler yerinde kalır, hata net olur.
   Uygulananların listesini döner. */
function uygula(db, log) {
  tabloyuKur(db);
  const uygulanmis = new Set(db.hepsi('SELECT surum FROM sema_surumu').map(r => r.surum));
  const yapilan = [];

  for (const g of gocleriOku()) {
    if (uygulanmis.has(g.surum)) continue;
    const sql = fs.readFileSync(g.yol, 'utf8');
    db.islem(() => {
      db.calistir(sql);
      db.yaz('INSERT INTO sema_surumu (surum, ad, uygulandi_at) VALUES (?,?,?)',
        g.surum, g.ad, Date.now());
    });
    yapilan.push(g);
    if (log) log('göç uygulandı: ' + g.dosya);
  }
  return yapilan;
}

module.exports = { uygula, mevcutSurum, gocleriOku };
