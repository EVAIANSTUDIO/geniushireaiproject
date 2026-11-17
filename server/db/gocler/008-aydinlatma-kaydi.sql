-- 008 — aydinlatma metni sunum kaydi; ACIK RIZA DEGIL.
-- Adaya verilen bilginin surumu ve sunuldugu an denetim icin tutulur.
-- Eski gocler degistirilmez; aday silindiginde kayit da silinir.
CREATE TABLE aydinlatma_kaydi (
  id           TEXT PRIMARY KEY,
  aday_id      TEXT NOT NULL REFERENCES aday(id) ON DELETE CASCADE,
  metin_surumu TEXT NOT NULL,
  at           INTEGER NOT NULL
);
CREATE INDEX aydinlatma_aday_ix ON aydinlatma_kaydi(aday_id, at);
