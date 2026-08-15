-- 001-ilk-sema.sql — GeniusHire ilk şema (B1)
--
-- İlkeler (ROADMAP "Veri modeli ilkeleri"):
--   1. Kimlik anahtarı değişmeyen iç ID'dir. E-posta ve telefon değiştirilebilir
--      alanlardır; hiçbir yabancı anahtar e-postaya bağlı değildir.
--   2. Kimlik ile ölçüm ayrı tablolarda durur.
--   3. Metrikler ADAYA DEĞİL OTURUMA bağlanır (aday 6-12 ay sonra tekrar oynar;
--      yeni oturum eskisini ezmemeli, test-tekrar güvenilirliği kaybolmasın).
--   4. Silme = bağı koparmak. Ölçüm `anonim_olcum`a KOPYALANIR, kimlik kaydı
--      TÜMÜYLE silinir; kopyada oturum/aday id'si taşınmaz.
--   5. Form alanları skorlamaya girmez — yalnızca filtreleme ve M8 denetimi.
--   6. Rıza onay kutusu değil, tarihli ve sürümlü bir kayıttır (yalnızca ekleme).
--   7. Serbest metin mümkün olduğunca yok; her şey sorgulanabilir etiket.

-- ─────────────────────────── kimlik ───────────────────────────

CREATE TABLE aday (
  id                TEXT PRIMARY KEY,          -- iç ID, değişmez, sır değil
  eposta            TEXT NOT NULL UNIQUE,      -- küçük harf + kırpılmış
  eposta_dogrulandi INTEGER NOT NULL DEFAULT 0 CHECK (eposta_dogrulandi IN (0,1)),
  ad                TEXT,
  telefon           TEXT,                      -- normalleştirilmiş (+90…)
  sehir             TEXT,
  egitim            TEXT CHECK (egitim IS NULL OR egitim IN ('hs','assoc','ba','ma','phd')),
  durum             TEXT CHECK (durum  IS NULL OR durum  IN ('active','open','no')),
  yas_araligi       TEXT CHECK (yas_araligi IS NULL OR yas_araligi IN ('u25','2534','3544','4554','55p')),
  ornek             INTEGER NOT NULL DEFAULT 0 CHECK (ornek IN (0,1)),  -- sentetik demo verisi
  olusturuldu_at    INTEGER NOT NULL,
  guncellendi_at    INTEGER NOT NULL
);
CREATE INDEX aday_durum_ix  ON aday(durum);
CREATE INDEX aday_sehir_ix  ON aday(sehir);
CREATE INDEX aday_telefon_ix ON aday(telefon);   -- B9 mükerrer tespiti

-- Çoklu seçimler ayrı tabloda: sorgulanabilir olsun, satır içinde liste durmasın.
CREATE TABLE aday_rol (
  aday_id TEXT NOT NULL REFERENCES aday(id) ON DELETE CASCADE,
  rol     TEXT NOT NULL,
  sira    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (aday_id, rol)
);
CREATE INDEX aday_rol_rol_ix ON aday_rol(rol);

CREATE TABLE aday_sektor (
  aday_id TEXT NOT NULL REFERENCES aday(id) ON DELETE CASCADE,
  sektor  TEXT NOT NULL,
  PRIMARY KEY (aday_id, sektor)
);
CREATE INDEX aday_sektor_sektor_ix ON aday_sektor(sektor);

-- Rıza: yalnızca EKLENİR, hiç güncellenmez. Güncel durum = en son satır.
-- KVKK'da ispat yükü bizde; metin sürümü olmadan eski rızalar savunulamaz.
CREATE TABLE riza (
  id           TEXT PRIMARY KEY,
  aday_id      TEXT NOT NULL REFERENCES aday(id) ON DELETE CASCADE,
  tur          TEXT NOT NULL,                  -- 'havuz' = kurumlara önerilme
  verildi      INTEGER NOT NULL CHECK (verildi IN (0,1)),
  metin_surumu TEXT NOT NULL,
  at           INTEGER NOT NULL
);
CREATE INDEX riza_aday_ix ON riza(aday_id, tur, at);

-- ─────────────────────────── ölçüm ───────────────────────────

CREATE TABLE oturum (
  id             TEXT PRIMARY KEY,
  aday_id        TEXT NOT NULL REFERENCES aday(id) ON DELETE CASCADE,
  motor_surumu   TEXT NOT NULL,                -- her oturuma yazılır (B1 kuralı)
  tohum          INTEGER,
  basladi_at     INTEGER NOT NULL,
  bitti_at       INTEGER,
  gecersiz       INTEGER NOT NULL DEFAULT 0 CHECK (gecersiz IN (0,1)),  -- M9
  gecersiz_sebep TEXT,
  ornek          INTEGER NOT NULL DEFAULT 0 CHECK (ornek IN (0,1)),
  olusturuldu_at INTEGER NOT NULL
);
CREATE INDEX oturum_aday_ix  ON oturum(aday_id, basladi_at);
CREATE INDEX oturum_motor_ix ON oturum(motor_surumu);   -- B8 toplu yeniden skorlama

-- Uzun biçim: satır başına bir metrik. Sözleşme büyüdüğünde (M4) şema
-- değişmez. deger NULL = "bu davranış hiç gözlenmedi" — 0.5 DEĞİL (E1 kuralı).
CREATE TABLE ham_metrik (
  oturum_id TEXT NOT NULL REFERENCES oturum(id) ON DELETE CASCADE,
  ad        TEXT NOT NULL,
  deger     REAL CHECK (deger IS NULL OR (deger >= 0 AND deger <= 1)),
  PRIMARY KEY (oturum_id, ad)
);

CREATE TABLE oyun_suresi (
  oturum_id TEXT NOT NULL REFERENCES oturum(id) ON DELETE CASCADE,
  oyun      TEXT NOT NULL,
  ms        INTEGER NOT NULL,
  PRIMARY KEY (oturum_id, oyun)
);

-- Hesaplanmış skor. Ham metrik tek kaynak; bu tablo türevdir ve
-- ağırlıklar değişince (M7/B8) ham metrikten yeniden üretilir.
CREATE TABLE boyut_skoru (
  oturum_id TEXT NOT NULL REFERENCES oturum(id) ON DELETE CASCADE,
  boyut     TEXT NOT NULL CHECK (boyut IN ('H','E','X','A','C','O')),
  skor      INTEGER NOT NULL CHECK (skor >= 0 AND skor <= 100),  -- konum, YÜZDELİK DEĞİL
  ham       REAL    NOT NULL CHECK (ham >= 0 AND ham <= 1),
  guven     REAL    NOT NULL CHECK (guven >= 0 AND guven <= 1),
  PRIMARY KEY (oturum_id, boyut)
);

-- Cihaz/giriş bilgisi: yalnız M8 yanlılık denetimi için. Skorlamaya girmez.
CREATE TABLE cihaz_bilgisi (
  oturum_id    TEXT PRIMARY KEY REFERENCES oturum(id) ON DELETE CASCADE,
  isaretleyici TEXT,                            -- coarse | fine | unknown
  ekran_w      INTEGER,
  ekran_h      INTEGER,
  dpr          REAL,
  dokunmatik   INTEGER CHECK (dokunmatik IS NULL OR dokunmatik IN (0,1)),
  ua           TEXT                             -- 120 karaktere kırpılmış
);

-- ─────────────────────────── rapor ───────────────────────────
--
-- Rapor metni SAKLANMAZ: dile bağlı ve anlatı motorundan yeniden üretilir.
-- Saklanan, raporu yeniden kurmaya yeten yapısal çekirdektir.
CREATE TABLE rapor (
  id              TEXT PRIMARY KEY,
  oturum_id       TEXT NOT NULL UNIQUE REFERENCES oturum(id) ON DELETE CASCADE,
  motor_surumu    TEXT NOT NULL,
  arketip         TEXT NOT NULL,
  guven           REAL NOT NULL CHECK (guven >= 0 AND guven <= 1),
  dusuk_guven     INTEGER NOT NULL DEFAULT 0 CHECK (dusuk_guven IN (0,1)),
  -- Halka açık doğrulama kodu (B4). GİRİŞ ANAHTARI DEĞİLDİR ve profili açmaz.
  dogrulama_kodu  TEXT NOT NULL UNIQUE,
  olusturuldu_at  INTEGER NOT NULL
);

-- ─────────────────────────── anonim ───────────────────────────
--
-- Silme talebinden sonra KALAN. Kimliğe hiçbir referans yoktur:
--   · yeni id üretilir, oturum/aday id'si TAŞINMAZ
--   · tam zaman damgası değil AY saklanır
--   · tam şehir değil BÖLGE saklanır
--   · serbest metin yok
-- Bu tablonun hiçbir sütunu başka bir tabloya JOIN edilemez. Kasıtlıdır.
CREATE TABLE anonim_olcum (
  id           TEXT PRIMARY KEY,
  motor_surumu TEXT NOT NULL,
  ay           TEXT,                            -- 'YYYY-MM'
  yas_araligi  TEXT,                            -- kaba kova
  bolge        TEXT,                            -- kaba kova
  egitim       TEXT,                            -- kaba kova
  guven        REAL,
  metrikler    TEXT NOT NULL,                   -- JSON {ad: 0..1|null}
  boyutlar     TEXT NOT NULL,                   -- JSON {H:0..100,…}
  eklendi_at   INTEGER NOT NULL
);
CREATE INDEX anonim_kova_ix ON anonim_olcum(motor_surumu, yas_araligi, bolge, egitim);
