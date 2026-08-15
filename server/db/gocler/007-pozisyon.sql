-- 007-pozisyon.sql — pozisyon profili (görev 17).
--
-- Kurum "bu rol için hangi üç şey önemli" der; sistem havuzu ona göre sıralar.
-- Profil KURUMA aittir, kullanıcıya değil — kısa listeyle aynı gerekçe: aynı
-- pozisyona bakan iki meslektaş aynı tanımı görmeli, yoksa iki farklı sıralama
-- çıkar ve hangisinin doğru olduğu tartışılamaz.
--
-- `rol` bir FİLTREDİR, puan değildir. Rol eşleşmesini uyum puanına katsaydık
-- "biraz uyan" bir rol, boyut tercihinin bir kısmını telafi ederdi — kimsenin
-- savunamayacağı bir takas. Rol ya aranıyordur ya aranmıyordur.
--
-- `tercihler` JSON: [{ "boyut": "C", "yon": "yuksek", "agirlik": 3 }]
-- En fazla dört tercih (GH.KAL.siralama.enFazlaTercih) — altı boyutun hepsine
-- ağırlık vermek toplam puan üretmektir, görev 16'da reddedildi.
--
-- `filtre` JSON: havuz filtresiyle AYNI biçim (sehir/egitim/durum/sektor/boyut).
-- Ayrı bir filtre dili icat etmedik; iki dil olsaydı biri diğerinden sapardı.
--
-- UNIQUE(kurum_id, ad): aynı kurumda iki "Kıdemli Ürün Yöneticisi" olmaz —
-- olsaydı hangi tanıma göre sıralandığı kaybolurdu.

CREATE TABLE pozisyon (
  id             TEXT PRIMARY KEY,
  kurum_id       TEXT NOT NULL REFERENCES kurum(id) ON DELETE CASCADE,
  ad             TEXT NOT NULL,
  rol            TEXT,
  filtre         TEXT,
  tercihler      TEXT NOT NULL,
  olusturan_id   TEXT REFERENCES kurum_kullanici(id) ON DELETE SET NULL,
  at             INTEGER NOT NULL,
  guncellendi_at INTEGER NOT NULL,
  UNIQUE (kurum_id, ad)
);
CREATE INDEX pozisyon_kurum_ix ON pozisyon(kurum_id, guncellendi_at DESC);
