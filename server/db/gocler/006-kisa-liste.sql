-- 006-kisa-liste.sql — kurumun kısa listesi (görev 16).
--
-- Kısa liste KURUMA aittir, kullanıcıya değil: aynı kurumdaki iki kişi aynı
-- pozisyona bakıyorsa birbirinin listesini görmeli. Kişiye bağlasaydık, iki
-- meslektaş aynı adayı iki kez değerlendirir ve kimin neyi elediği kaybolurdu.
-- Kimin eklediği yine de saklanıyor — hesabı verilebilsin diye.
--
-- UNIQUE(kurum_id, aday_id): aynı aday listeye iki kez giremez. Tekrar ekleme
-- hata değil, sessizce aynı satırdır (idempotent).

CREATE TABLE kisa_liste (
  id           TEXT PRIMARY KEY,
  kurum_id     TEXT NOT NULL REFERENCES kurum(id) ON DELETE CASCADE,
  aday_id      TEXT NOT NULL REFERENCES aday(id) ON DELETE CASCADE,
  ekleyen_id   TEXT REFERENCES kurum_kullanici(id) ON DELETE SET NULL,
  not_metni    TEXT,
  at           INTEGER NOT NULL,
  UNIQUE (kurum_id, aday_id)
);
CREATE INDEX kisa_liste_kurum_ix ON kisa_liste(kurum_id, at);
