-- 004-tutarlilik.sql — M10: boyut başına iç tutarlılık.
--
-- Güven ("kaç ölçüm oluştu") ile tutarlılık ("oluşanlar aynı şeyi mi söylüyor")
-- ayrı sorulardır ve ayrı saklanır. Bir boyut tam güvenle ölçülüp yine de
-- tutarsız olabilir.
--
-- NULL geçerli bir değerdir: o boyutu yalnız TEK oyun ölçmüşse "kaynaklar
-- uyuşuyor mu" sorusu sorulamaz. 0 ile doldurmak "uyuşmuyor" demek olurdu —
-- eksik ölçümü 0.5 ile doldurmakla aynı hata.

ALTER TABLE boyut_skoru ADD COLUMN tutarlilik REAL
  CHECK (tutarlilik IS NULL OR (tutarlilik >= 0 AND tutarlilik <= 1));

-- Kaç ayrı oyun o boyutu ölçtü. Tutarlılığın okunabilmesi için gerekli:
-- 2 kaynaktan 0.5 ile 4 kaynaktan 0.5 aynı şey değildir.
ALTER TABLE boyut_skoru ADD COLUMN kaynak_sayisi INTEGER;
