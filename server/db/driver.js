/* server/db/driver.js — SQLite'ı bilen TEK dosya.
   ────────────────────────────────────────────────────────────────────────
   PostgreSQL'e geçilecek gün DEĞİŞECEK DOSYA BUDUR. Başka hiçbir yerde
   `node:sqlite` import edilmez; repo dosyaları yalnız buradaki arayüzü görür:
     ac(yol) -> { calistir, tek, hepsi, yaz, islem, kapat, ham }
   Bu kural bozulursa geçiş "tek dosyalık iş" olmaktan çıkar.
   ──────────────────────────────────────────────────────────────────────── */

'use strict';

const fs = require('fs');
const path = require('path');

/* node:sqlite Node 22'de deneysel; uyarı her açılışta ekrana düşmesin.
   Yalnızca BU uyarı susturulur, diğer uyarılar aynen görünür. */
const _emit = process.emitWarning;
process.emitWarning = function (w, ...rest) {
  const t = String(w || '');
  const tur = (rest[0] && rest[0].type) || rest[0];
  if (tur === 'ExperimentalWarning' && /SQLite/i.test(t)) return;
  return _emit.call(process, w, ...rest);
};
const { DatabaseSync } = require('node:sqlite');
process.emitWarning = _emit;

function ac(yol) {
  if (yol !== ':memory:') fs.mkdirSync(path.dirname(yol), { recursive: true });

  let db;
  try {
    db = new DatabaseSync(yol);
    db.exec('PRAGMA user_version');          // ilk gerçek dosya erişimi
  } catch (e) {
    /* SQLite dosya kilidi (fcntl) ister. Ağ sürücüsü, FUSE bağlaması ve bazı
       bulut klasörleri bunu vermez; hata ham haliyle anlaşılmaz. */
    if (String(e && e.code) === 'ERR_SQLITE_ERROR' && /I\/O|lock|readonly/i.test(String(e.message))) {
      throw new Error(
        'veritabanı açılamadı: ' + yol + '\n' +
        '  ' + e.message + '\n' +
        '  Bu klasör SQLite\'ın ihtiyaç duyduğu dosya kilidini desteklemiyor\n' +
        '  (ağ sürücüsü / bulut klasörü / sanal bağlama olabilir).\n' +
        '  Çözüm: veritabanını yerel bir diske al —  GH_DB=C:\\gh\\geniushire.db node server.js');
    }
    throw e;
  }

  /* Yabancı anahtarlar SQLite'ta bağlantı başına açılır — kapalı kalırsa
     "silme = bağı koparmak" kuralı sessizce çalışmaz. */
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('PRAGMA busy_timeout = 5000');

  /* WAL okuma/yazma eşzamanlılığını iyileştirir ama paylaşılan bellek ister:
     ağ sürücüsünde, kapsayıcı bağlamasında ve bazı sanal dosya sistemlerinde
     çalışmaz. Başarısız olursa klasik günlüğe düşülür — WAL bir hız
     ayarıdır, doğruluk şartı değil. Sessizce geçilmez, kayda geçer. */
  let gunluk = 'delete';
  try {
    db.exec('PRAGMA journal_mode = WAL');
    db.exec('PRAGMA synchronous = NORMAL');
    gunluk = 'wal';
  } catch {
    try { db.exec('PRAGMA journal_mode = DELETE'); } catch { /* varsayılan kalsın */ }
    db.exec('PRAGMA synchronous = FULL');
  }

  let islemDerinlik = 0;

  const api = {
    /* Çok ifadeli ham SQL — yalnız şema/göç için. */
    calistir(sql) { db.exec(sql); return api; },

    /* Tek satır ya da undefined. */
    tek(sql, ...p) { return db.prepare(sql).get(...p); },

    /* Satır dizisi. */
    hepsi(sql, ...p) { return db.prepare(sql).all(...p); },

    /* Yazma; { changes, lastInsertRowid } döner. */
    yaz(sql, ...p) { return db.prepare(sql).run(...p); },

    /* İşlem. İç içe çağrılar tek dış işleme katılır (savepoint yok:
       ihtiyaç doğmadan karmaşıklık eklenmiyor). fn hata atarsa geri alınır. */
    islem(fn) {
      if (islemDerinlik > 0) return fn(api);
      db.exec('BEGIN IMMEDIATE');
      islemDerinlik++;
      try {
        const r = fn(api);
        db.exec('COMMIT');
        return r;
      } catch (e) {
        try { db.exec('ROLLBACK'); } catch { /* zaten kapanmış */ }
        throw e;
      } finally {
        islemDerinlik--;
      }
    },

    /* SQLite consistent snapshot: WAL files must NEVER be copied blindly.
       VACUUM INTO accepts a bound path and snapshots live DB atomically.
       Target must not exist; only operations scripts use this. */
    yedekle(hedef) {
      const full = path.resolve(hedef);
      if (fs.existsSync(full)) throw new Error('yedek hedefi zaten var');
      db.prepare('VACUUM INTO ?').run(full);
      return full;
    },

    kapat() { try { db.exec('PRAGMA optimize'); } catch { /* yok say */ } db.close(); },

    /* Hangi günlük kipinde açıldık — teşhis için. */
    gunlukKipi: () => gunluk,

    /* Kaçış kapısı — yalnız yedek/bakım betikleri için. Repo dosyaları kullanmaz. */
    ham: db
  };

  return api;
}

module.exports = { ac };
