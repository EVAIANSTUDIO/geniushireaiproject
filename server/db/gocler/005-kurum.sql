-- 005-kurum.sql — kurum tarafı (görev 13-14).
--
-- Kurum kullanıcısı ADAY DEĞİLDİR ve aday kimliğiyle karışmaz: ayrı tablo,
-- ayrı jeton, ayrı çerez. Tek bir kimlik tablosu kullanmak, bir adayın
-- kurum uçlarına erişmesini yalnızca bir bayrak kontrolüne bırakırdı — o
-- bayrak bir gün unutulur. Ayrı tablo bunu şemada imkânsız kılar.
--
-- Giriş yine şifresiz: aynı sihirli bağlantı mantığı, yine yalnızca özet
-- saklanır. Kod paylaşılmıyor ama kural aynı.

CREATE TABLE kurum (
  id             TEXT PRIMARY KEY,
  ad             TEXT NOT NULL,
  ornek          INTEGER NOT NULL DEFAULT 0 CHECK (ornek IN (0,1)),
  olusturuldu_at INTEGER NOT NULL
);

CREATE TABLE kurum_kullanici (
  id             TEXT PRIMARY KEY,
  kurum_id       TEXT NOT NULL REFERENCES kurum(id) ON DELETE CASCADE,
  eposta         TEXT NOT NULL UNIQUE,
  ad             TEXT,
  olusturuldu_at INTEGER NOT NULL
);

CREATE TABLE kurum_anahtari (
  id             TEXT PRIMARY KEY,
  kullanici_id   TEXT NOT NULL REFERENCES kurum_kullanici(id) ON DELETE CASCADE,
  ozet           TEXT NOT NULL UNIQUE,      -- sha256(anahtar)
  olusturuldu_at INTEGER NOT NULL,
  gecerli_bitis  INTEGER NOT NULL,
  kullanildi_at  INTEGER
);

CREATE TABLE kurum_oturumu (
  id               TEXT PRIMARY KEY,
  kullanici_id     TEXT NOT NULL REFERENCES kurum_kullanici(id) ON DELETE CASCADE,
  ozet             TEXT NOT NULL UNIQUE,    -- sha256(jeton)
  olusturuldu_at   INTEGER NOT NULL,
  gecerli_bitis    INTEGER NOT NULL,
  sonlandirildi_at INTEGER
);
CREATE INDEX kurum_oturumu_kullanici_ix ON kurum_oturumu(kullanici_id);

-- Kurumun havuzda gördüğü adayları izlemesi (görev 16'nın kısa listesi buraya
-- oturacak). Şimdilik yalnızca "açıldı" kaydı: kimin hangi profili gördüğü
-- KVKK tarafında hesabı verilebilir olmalı.
CREATE TABLE kurum_goruntuleme (
  id           TEXT PRIMARY KEY,
  kullanici_id TEXT NOT NULL REFERENCES kurum_kullanici(id) ON DELETE CASCADE,
  aday_id      TEXT NOT NULL REFERENCES aday(id) ON DELETE CASCADE,
  at           INTEGER NOT NULL
);
CREATE INDEX kurum_goruntuleme_ix ON kurum_goruntuleme(kullanici_id, at);
