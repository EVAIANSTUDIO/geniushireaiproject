-- 003-kimlik.sql — şifresiz giriş (B3 / görev 5).
--
-- İKİ AYRI KOD VARDIR VE KARIŞTIRILMAZ (ROADMAP):
--   · rapor doğrulama kodu — HALKA AÇIK, paylaşım kartında durur, yalnızca
--     "bu rapor gerçek" der. `rapor.dogrulama_kodu` sütununda, burada değil.
--   · giriş anahtarı — GİZLİ, tek kullanımlık, süresi dolar, yalnız e-postadaki
--     bağlantının içinde. Aşağıdaki tablo budur.
--
-- Ne anahtarın ne jetonun KENDİSİ saklanır; yalnızca SHA-256 özeti. Veritabanı
-- dosyası sızarsa (yedek, disk, çalıntı laptop) kimse kimsenin hesabına
-- giremesin. Özet tek yönlü; elimizdeki değerle giriş yapılamaz.

CREATE TABLE giris_anahtari (
  id             TEXT PRIMARY KEY,
  aday_id        TEXT NOT NULL REFERENCES aday(id) ON DELETE CASCADE,
  ozet           TEXT NOT NULL UNIQUE,      -- sha256(anahtar)
  olusturuldu_at INTEGER NOT NULL,
  gecerli_bitis  INTEGER NOT NULL,
  kullanildi_at  INTEGER                    -- doluysa anahtar yanmıştır
);
CREATE INDEX giris_anahtari_aday_ix ON giris_anahtari(aday_id, olusturuldu_at);

-- Giriş jetonu. İki katman (ROADMAP: "havuz doğrulanmış / doğrulanmamış"):
--   · 'oyun'  — kayıt anında verilir, e-posta DOĞRULANMAMIŞTIR. Aday kendi
--               oturumunu yazıp raporunu görebilir, başkasınınkine dokunamaz.
--   · 'giris' — sihirli bağlantı kullanıldı, e-posta DOĞRULANMIŞTIR.
CREATE TABLE giris_oturumu (
  id               TEXT PRIMARY KEY,
  aday_id          TEXT NOT NULL REFERENCES aday(id) ON DELETE CASCADE,
  ozet             TEXT NOT NULL UNIQUE,    -- sha256(jeton)
  tur              TEXT NOT NULL CHECK (tur IN ('oyun','giris')),
  olusturuldu_at   INTEGER NOT NULL,
  gecerli_bitis    INTEGER NOT NULL,
  sonlandirildi_at INTEGER
);
CREATE INDEX giris_oturumu_aday_ix ON giris_oturumu(aday_id);
