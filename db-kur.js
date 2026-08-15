#!/usr/bin/env node
/* db-kur.js — boş veritabanını tek komutla kurar.

     node db-kur.js              bekleyen göçleri uygular (kurulu ise dokunmaz)
     node db-kur.js --sifirla    veritabanı dosyasını SİLİP sıfırdan kurar
     node db-kur.js --durum      şema sürümünü ve tablo sayılarını yazar
     GH_DB=/yol/x.db node db-kur.js

   Tablolar elle değil `server/db/gocler/*.sql` ile kurulur (A2). */

'use strict';

const fs = require('fs');
const path = require('path');
const CFG = require('./server/config.js');
const db = require('./server/db');
const goc = require('./server/db/goc.js');

const arg = new Set(process.argv.slice(2));
const yol = CFG.dbPath;

if (arg.has('--sifirla')) {
  for (const ek of ['', '-wal', '-shm']) {
    const p = yol + ek;
    if (fs.existsSync(p)) { fs.unlinkSync(p); console.log('silindi: ' + path.basename(p)); }
  }
}

const bag = db.ac(yol, { log: m => console.log('  ' + m) });

if (arg.has('--durum')) {
  const tablolar = bag.ham.hepsi(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name");
  console.log('veritabanı : ' + yol);
  console.log('şema sürümü: ' + bag.semaSurumu());
  for (const t of tablolar) {
    const c = bag.ham.tek('SELECT COUNT(*) AS c FROM "' + t.name + '"').c;
    console.log('  ' + t.name.padEnd(16) + String(c).padStart(7) + ' satır');
  }
} else {
  console.log('veritabanı hazır: ' + yol);
  console.log('şema sürümü    : ' + bag.semaSurumu());
  console.log('aday ' + bag.aday.sayi() + ' · oturum ' + bag.oturum.sayi() +
              ' · anonim ölçüm ' + bag.silme.anonimSayi());
}

bag.kapat();
