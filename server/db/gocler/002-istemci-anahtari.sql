-- 002-istemci-anahtari.sql — tekrar gönderimde mükerrer oturum olmasın.
--
-- Ön yüz ağ hatasında kuyruğa alıp tekrar deniyor (görev 4). Tekrar denenen
-- istek sunucuya ULAŞMIŞ ama cevabı kaybolmuş olabilir; anahtarsız her deneme
-- yeni bir oturum açardı ve aday havuzda ikiye bölünürdü.
--
-- `istemci_anahtari` tarayıcıda oturum başında üretilir ve tekrar denemelerde
-- AYNI kalır. Benzersiz indeks mükerreri şemada engelliyor; repo katmanı da
-- var olan oturumu geri döndürüyor.

ALTER TABLE oturum ADD COLUMN istemci_anahtari TEXT;

-- Kısmi indeks: eski satırlarda NULL var, NULL'lar benzersizlik dışında kalır.
CREATE UNIQUE INDEX oturum_istemci_anahtari_ix
  ON oturum(istemci_anahtari) WHERE istemci_anahtari IS NOT NULL;
