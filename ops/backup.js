#!/usr/bin/env node
/* ops/backup.js — safe SQLite snapshot and restore rehearsal (no writes
   to production DB). Source may use WAL; never copy .db by itself.
   Usage:
     node ops/backup.js create [source] [destination-dir]
     node ops/backup.js verify <backup.db>
     node ops/backup.js drill <backup.db>
   Use encrypted offsite retention managed outside this repo. */

'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const driver = require('../server/db/driver.js');
const CFG = require('../server/config.js');

const inside = (p, root) => p === root || p.startsWith(root + path.sep);

function inspect(file) {
  const p = path.resolve(file);
  if (!fs.existsSync(p) || !fs.statSync(p).isFile()) throw new Error('yedek dosyasi bulunamadi');
  const db = driver.ac(p);
  try {
    const integrity = db.tek('PRAGMA integrity_check');
    if (!integrity || integrity.integrity_check !== 'ok')
      throw new Error('SQLite integrity_check basarisiz');
    const foreignKeys = db.hepsi('PRAGMA foreign_key_check');
    if (foreignKeys.length) throw new Error('Yedek yabanci anahtar butunlugu bozuk');
    const schema = db.tek('SELECT MAX(surum) AS s FROM sema_surumu');
    const aday = db.tek('SELECT COUNT(*) AS n FROM aday');
    const oturum = db.tek('SELECT COUNT(*) AS n FROM oturum');
    return { schema: schema?.s || 0, aday: aday.n, oturum: oturum.n };
  } finally { db.kapat(); }
}

async function digest(file) {
  const sha = crypto.createHash('sha256');
  for await (const chunk of fs.createReadStream(file)) sha.update(chunk);
  return sha.digest('hex');
}

function ensurePrivate(targetDir, source) {
  const dir = path.resolve(targetDir);
  const src = path.resolve(source);
  const served = path.resolve(CFG.root);
  if (inside(dir, served) || inside(dir, path.dirname(src)))
    throw new Error('Yedek yeri web kokunde veya aktif veritabani klasorunde olamaz');
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  fs.chmodSync(dir, 0o700);
  return dir;
}

async function createBackup(source, destinationDir) {
  if (!source || !destinationDir) throw new Error('GH_DB ve GH_BACKUP_DIR gerekli');
  const src = path.resolve(source);
  if (!fs.existsSync(src) || !fs.statSync(src).isFile())
    throw new Error('Kaynak veritabani dosyasi yok');
  const dir = ensurePrivate(destinationDir, src);
  const stamp = new Date().toISOString().replace(/[.:]/g, '-');
  const name = 'geniushire-' + stamp + '-' + crypto.randomBytes(4).toString('hex') + '.db';
  const dest = path.join(dir, name);
  const temporary = dest + '.partial';
  const oldUmask = process.umask(0o077);
  let db;
  try {
    db = driver.ac(src);
    db.yedekle(temporary);
    db.kapat(); db = null;
    fs.chmodSync(temporary, 0o600);
    const sourceState = inspect(src);
    const backupState = inspect(temporary);
    // A live database may acquire new rows while the backup runs.
    // Do not compare counts against a moving source, only backup integrity.
    if (backupState.schema < 1 || backupState.schema > sourceState.schema)
      throw new Error('Yedek sema surumu gecersiz');
    const sha256 = await digest(temporary);
    fs.renameSync(temporary, dest);
    const info = {
      format: 1, createdAt: new Date().toISOString(), file: name,
      bytes: fs.statSync(dest).size, sha256, schema: backupState.schema,
      counts: { aday: backupState.aday, oturum: backupState.oturum }
    };
    const manifest = dest + '.json';
    fs.writeFileSync(manifest, JSON.stringify(info, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
    fs.chmodSync(manifest, 0o600);
    return { backup: dest, manifest, info };
  } finally {
    if (db) db.kapat();
    process.umask(oldUmask);
    if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
  }
}

async function verifyBackup(file) {
  const p = path.resolve(file);
  const state = inspect(p);
  const manifest = p + '.json';
  if (fs.existsSync(manifest)) {
    const info = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    if (path.basename(p) !== info.file ||
        fs.statSync(p).size !== info.bytes ||
        await digest(p) !== info.sha256 ||
        info.schema !== state.schema ||
        info.counts.aday !== state.aday ||
        info.counts.oturum !== state.oturum)
      throw new Error('Yedek ozeti/sha256 dogrulamasi basarisiz');
  }
  return state;
}

async function restoreDrill(file) {
  const state = await verifyBackup(file);
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gh-restore-drill-'));
  const target = path.join(tempDir, 'restore.db');
  try {
    fs.copyFileSync(path.resolve(file), target, fs.constants.COPYFILE_EXCL);
    fs.chmodSync(target, 0o600);
    const restored = inspect(target);
    if (state.schema !== restored.schema ||
        state.aday !== restored.aday || state.oturum !== restored.oturum)
      throw new Error('Geri yukleme provasi veri sayilari uyusmuyor');
    return restored;
  } finally { fs.rmSync(tempDir, { force: true, recursive: true }); }
}

async function main(argv) {
  const [action, arg, output] = argv;
  if (action === 'create') {
    const b = await createBackup(arg || CFG.dbPath, output || CFG.backupDir);
    console.log('Yedek dogrulandi: ' + path.basename(b.backup) +
      ' / SHA256: ' + b.info.sha256);
    return;
  }
  if (action === 'verify' || action === 'drill') {
    if (!arg) throw new Error('yedek dosyasi gerekli');
    const state = action === 'verify' ? await verifyBackup(arg) : await restoreDrill(arg);
    console.log(action + ' basarili: schema=' + state.schema +
      ', aday=' + state.aday + ', oturum=' + state.oturum);
    return;
  }
  throw new Error('Kullanim: create [db] [backup-dir] | verify <file.db> | drill <file.db>');
}

if (require.main === module) {
  main(process.argv.slice(2)).catch(err => {
    // Paths may reveal infrastructure; do not print raw stack or DB content.
    console.error('Yedekleme basarisiz: ' + err.message);
    process.exitCode = 1;
  });
}
module.exports = { createBackup, verifyBackup, restoreDrill, inspect, digest };
