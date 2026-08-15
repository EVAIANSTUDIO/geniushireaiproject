# GeniusHire — lokal demo görev listesi

Bu dosya **tek bir hedefin** iş listesidir: lokalde uçtan uca çalışan,
yatırımcıya gösterilebilir bir sistem. `ROADMAP.md` işin tamamının haritasıdır;
bu dosya o haritadan kesilmiş, sırayla yürünecek bir patikadır.

**Oluşturulma tarihi:** 7 Ağustos 2026

---

## Hedef — bitiş çizgisi

Lokalde çalışan bir sistem:

- Aday altı oyunu oynar, **skorları gerçek veritabanına** yazılır (tarayıcı
  hafızasına değil)
- Aday raporu üretilir ve tekrar açılabilir
- Veritabanında **100 örnek aday + 100 sonuç** hazır durur
- **Kurum panelinden** filtreleme yapılır, uygun adaylar listelenir,
  karşılaştırılır ve kısa listeye alınır

**Kapsam dışı (bilerek):** oyun cilası, görsel makyaj, animasyon, ses tasarımı.
Sistem çirkin ama tam çalışır olacak.

---

## Bu listeyi bağlayan kararlar

Aşağıdakiler 7 Ağustos 2026'da karara bağlandı. Görevler bunlara göre yazıldı.

### Çalışma ortamı: Node.js (PHP değil)

ROADMAP'in A bölümü "paylaşımlı cPanel + PHP" diyor ve VPS'i reddediyordu.
Reddin gerekçesi şuydu: *"VPS'in tek gerçek ödülü, skorlama motorunun tarayıcıda
ve sunucuda aynı dosya olması — ve Faz 1'de bu kullanılmıyor."*

Karar değişti çünkü **hedef artık Türkiye merkezli bir VPS.** O ödül masada:

- Skorlama motoru (`src/40-hexaco.js`) zaten JavaScript. Node ile sunucu **aynı
  dosyayı** kullanır. PHP ile motoru bir kez daha yazmak ve iki kopyayı sonsuza
  kadar senkron tutmak gerekirdi — sayıların kendisi ürün olan bir işte bu
  kabul edilemez bir hata kaynağı.
- Test altyapısı (`bot-test.js`) zaten Node'da. 100 örnek adayı üretecek olan da o.
- Geliştirme makinesinde Node var (v22.22.3), PHP yok.
- `node:sqlite` ve `node:http` **yerleşik** — sıfır bağımlılık. `SOZLESME.md`'nin
  "bağımlılık yok" kuralı bozulmuyor.

Kaybedilen: paylaşımlı hosting'e kurabilme esnekliği. VPS kararıyla birlikte
bu bir kayıp değil.

### Veritabanı: SQLite

- Ücretsiz, kurulumsuz, ayrı servis yok, açık port yok, kullanıcı/şifre yönetimi yok
- **Saldırı yüzeyi yok** — internete bakan bir veritabanı sunucusu bulunmuyor
- **Yedek = tek dosya kopyalamak.** ROADMAP'te A5 (yedek) gerçek veri toplamanın
  önünde sert bir kilit; SQLite bunu neredeyse bedava çözüyor
- Yük hesabı: test başına bir yazma. Yılda 50 bin aday = günde ~140 yazma.
  SQLite bunun binlerce katını kaldırır
- Yetmediği gün (birden fazla sunucu ya da ~100 bin+ aday) **PostgreSQL'e
  geçilir.** Tüm veritabanı erişimi bu geçişi tek dosyalık iş yapacak ince bir
  katmanın arkasında duracak

### CV kapsamı: değişiklik yok

ROADMAP'teki karar aynen geçerli: **okul adı, şirket adı, iş geçmişi, yetenek
matrisi sorulmaz.** CV dosyası yüklenmez. Kurum panelinde CV alanı bulunmaz.
Gerekçe ROADMAP'te — ürünü klasik bir CV motoruna çevirir ve yok etmek
istediğimiz prestij vekilini sisteme geri sokar.

---

## Çalışma kadansı

Aynı anda **tek görev.** Her görevde:

1. Kod yazılır
2. `node test.js` — hepsi yeşil
3. `CHANGELOG.md`'ye satır eklenir
4. Bu dosyada görev `[x]` işaretlenir
5. bugi'ye "bitti, sıradakine geçeyim mi" diye sorulur — **onay gelmeden bir
   sonraki göreve geçilmez**

Bir görev beklenenden büyük çıkarsa bölünür ve bu dosyaya yazılır.

---

## Görevler

### Temel — sistem ayağa kalksın

- [x] **1. Yerel sunucu iskeleti** ✅ 7 Ağustos 2026
  Stack kararını (Node + SQLite) gerekçesiyle `ROADMAP.md`'nin A bölümüne ve
  `SOZLESME.md`'ye işle. `server/` klasörünü kur: `node:http` ile statik dosya
  sunumu + `/api/health`. Sıfır bağımlılık.
  *Bitti kriteri:* `node server.js` çalışıyor, tarayıcıda mevcut arayüz
  açılıyor, `/api/health` cevap veriyor, üç test yeşil.

- [x] **2. Veri modeli ve şema** ✅ 7 Ağustos 2026
  Tablolar: aday, oturum, ham metrik, boyut skoru, rapor, rıza kaydı, cihaz
  bilgisi. ROADMAP'teki veri modeli ilkelerine uyar: değişmeyen iç ID,
  kimlik/ölçüm ayrımı, silme = bağı koparmak. Veritabanı erişimi tek bir ince
  katmanın arkasında (PostgreSQL geçişi için).
  *Bitti kriteri:* şema dosyası var, boş veritabanı tek komutla kuruluyor,
  şema testi geçiyor.

- [x] **3. Kayıt ve oturum API'si** ✅ 7 Ağustos 2026
  E-posta ile ilk kayıt, oturum açma, 30 metriğin ve boyut skorlarının
  saklanması, oyunlardan sonraki kısa formun kaydı, rıza kaydı.
  *Bitti kriteri:* uçtan uca bir oturum API üzerinden yazılıp geri okunabiliyor;
  API testi var.

- [x] **4. Ön yüzü API'ye bağla** ✅ 8 Ağustos 2026
  Şu an tarayıcı hafızasında duran veri gerçek veritabanına gidiyor. Ağ hatası
  durumunda veri kaybolmuyor (yerel kuyruk + tekrar deneme).
  *Bitti kriteri:* oyun oynanıp bitirildiğinde kayıt veritabanında görünüyor;
  sunucu kapalıyken oynanan oturum sunucu açılınca gönderiliyor.

- [x] **5. Şifresiz giriş (sihirli bağlantı)** ✅ 8 Ağustos 2026
  Tek kullanımlık, süresi dolan giriş anahtarı. Lokalde e-posta göndermek yerine
  bağlantıyı konsola/ekrana basan sahte gönderici. Rapor doğrulama kodu ile
  giriş anahtarı **ayrı** tutulur.
  *Bitti kriteri:* aday e-postasını girip bağlantıyla geçmiş raporuna
  ulaşabiliyor; anahtar ikinci kullanımda reddediliyor.

### Ölçüm — sözleşmeyi tamamla

- [x] **6. M5 — hızdan bağımsızlık denetimi** ✅ 8 Ağustos 2026
  30 metriğin her biri için "mutlak tepki hızına duyarlı mı" kaydı çıkarılır;
  duyarlı olan yeniden tanımlanır.
  *Bitti kriteri:* `docs/metrics.md`'de her metrik için kayıt var, duyarlı metrik
  kalmadı, bot testi doğruluyor.

- [x] **7. M4 — ikincil ölçüm kaynakları** ✅ 8 Ağustos 2026
  X ve O için ikinci kaynak (şu an %87–88 tek oyuna bağlılar), H için **farklı
  mekanik türünden** kaynak (H'nin %92'si "çubuk ayarlama" mekaniğinden geliyor;
  sorun sayı değil çeşitlilik). Sözleşme değişikliğidir: önce `SOZLESME.md`
  tablosu ve `GH.METRICS`, sonra kod.
  *Bitti kriteri:* hiçbir boyut tek oyuna %80'den fazla bağlı değil, H'nin
  kaynakları en az iki farklı mekanik türünden, `docs/coverage.md` güncel,
  bot testi geçiyor.

- [x] **8. M6 — simülasyon bataryası** ✅ 8 Ağustos 2026
  1000 sentetik oyuncu profili üretilip skor dağılımı çıkarılır; tavan-taban
  sıkışması ölçülür.
  *Bitti kriteri:* dağılım özeti var, uçlarda kümelenme sayısal olarak
  raporlanmış.

- [x] **9. M7 — kalibrasyon** ✅ 8 Ağustos 2026
  `scoreGain`, bant eşikleri, normalizasyon sabitleri koddan dışarı alınır ve
  M6 dağılımına göre ayarlanır.
  *Bitti kriteri:* tüm kalibrasyon sayıları tek yerde, sentetik dağılım makul
  yayılıyor, uçlarda kümelenme yok.

- [x] **10. M9 — dikkatsiz oyun tespiti** ✅ 8 Ağustos 2026
  Aşırı hızlı karar, sıfır varyans, tutarsız örüntü → geçersiz oturum bayrağı.
  *Bitti kriteri:* bayrak üretiliyor, rapor yerine tekrar oynama öneriliyor,
  bot testinde "dikkatsiz bot" profili yakalanıyor.

- [x] **11. M10 — iç tutarlılık göstergesi** ✅ 8 Ağustos 2026
  Aynı boyutu ölçen iki kaynağın uyumu hesaplanıp rapora yansıtılır.
  *Bitti kriteri:* her boyut için tutarlılık değeri var, düşükse rapor bunu
  açıkça söylüyor.

### Havuz

- [x] **12. 100 örnek aday** ✅ 8 Ağustos 2026
  Sentetik ama tutarlı 100 aday: isim, şehir, eğitim seviyesi, rol ailesi
  (en fazla 3), sektör, durum, yaş aralığı — ve her biri için gerçek oyun
  mantığından geçmiş bir oturum. Hepsi veritabanına yazılır.
  *Bitti kriteri:* tek komutla 100 aday + 100 sonuç kuruluyor; dağılım gerçekçi
  (hepsi ortalama değil, uçlar var); veriler açıkça "örnek" olarak işaretli.

### Kurum tarafı

- [x] **13. Kurum raporu** ✅ 8 Ağustos 2026
  Aday raporundan **farklı** bir belge: karşılaştırma, güven (boyut başına),
  eksik ölçüm uyarısı, savunulabilirlik notu. "İşe alınmalı/alınmamalı" demez.
  *Bitti kriteri:* bir aday için kurum raporu üretiliyor, aday raporundan ayrı
  şablon kullanıyor, güven düşükse bunu söylüyor.

- [x] **14. Kurum paneli — iskelet ve aday listesi** ✅ 8 Ağustos 2026
  Kurum girişi, aday listesi, sayfalama, tek adayın kurum raporunu açma.
  *Bitti kriteri:* panelde 100 aday listeleniyor, bir adayın raporu açılıyor.

- [x] **15. Filtreleme** ✅ 9 Ağustos 2026
  Rol ailesi, şehir, eğitim seviyesi, durum (aktif arıyor / bakınıyor) ve
  boyut bantları. Filtreler birleşebilir.
  *Bitti kriteri:* çoklu filtre birlikte çalışıyor, sonuç sayısı doğru,
  filtre testi var.

- [x] **16. Karşılaştırma ve kısa liste** ✅ 9 Ağustos 2026
  Seçilen adayların yan yana karşılaştırılması; kısa listeye ekleme/çıkarma;
  kısa listenin saklanması.
  *Bitti kriteri:* 2–5 aday yan yana karşılaştırılabiliyor, kısa liste
  kalıcı olarak saklanıyor.

- [x] **17. Pozisyon profili ve öneri sıralaması** ✅ 9 Ağustos 2026
  Kurum bir rol ailesi (ve isterse boyut tercihleri) tanımlar; sistem havuzdan
  uygun adayları sıralar. Sıralamanın **neden** o sırada olduğu görünür.
  *Bitti kriteri:* bir pozisyon için sıralı aday listesi çıkıyor, her aday için
  kısa gerekçe gösteriliyor, düşük güvenli ölçümler işaretli.

### Kapanış

- [x] **18. Uçtan uca test ve demo senaryosu** ✅ 9 Ağustos 2026
  Temiz veritabanından başlayıp aday kaydı → oyun → rapor → kurum filtreleme →
  kısa liste akışının tamamını süren otomatik test. Ayrıca yatırımcıya
  gösterirken adım adım izlenecek senaryo metni.
  *Bitti kriteri:* uçtan uca test yeşil; `docs/demo-senaryosu.md` var.

- [x] **19. Belgeleri güncelle** ✅ 9 Ağustos 2026
  `ROADMAP.md` (tamamlanan M görevleri, B ve C dallarının durumu),
  `CHANGELOG.md`, `README.md`, `SOZLESME.md` (dosya yapısı değişti).
  *Bitti kriteri:* dört belge de gerçeği anlatıyor.

---

## Bu listede bilerek olmayanlar

| Ne | Neden |
|---|---|
| Oyun cilası (G dalı) | Hedef çalışırlık, güzellik değil. Cila ölçüm donmadan başlamaz |
| M3 — paradigma haritalaması | Araştırma işi, kod değil. Demoyu bloke etmiyor |
| M8 — yanlılık analizi | Gerçek insan verisi ister; sentetik veriyle yapılamaz |
| M12 — doğrulama ön çalışması | 50–100 gerçek gönüllü ister. Uzmanın ikinci incelemesi buna bağlı |
| Gerçek e-posta gönderimi (A8) | Lokalde sahte gönderici yeterli. Servis seçimi VPS aşamasında |
| Domain, SSL, VPS, yedek (A hattı) | "Sonra konuşacağız" denen aşama |
| KVKK metinleri ve hukuki onay | Gerçek veri toplanmadan önce, danışmanla |
| Ödeme, faturalama, şirket | Faz 2. Faz 1'de gelir yok |

---

## Sonraki adım

**Liste bitti.** On dokuz görevin tamamı işaretli; lokal demo hattı uçtan uca
çalışıyor ve `node test.js` ile sürülüyor.

Buradan sonrası GOREVLER.md'nin değil **ROADMAP.md**'nin işidir. Sıradaki
kapılar orada:

- **◆ M12 — doğrulama ön çalışması.** 50–100 gerçek gönüllü. Uzmanın ikinci
  incelemesi buna bağlı; şu ana kadarki her sayı simülasyondan. En büyük açık.
- **A dalı — canlıya çıkış.** Domain, VPS, SSL, yedek, gerçek e-posta gönderimi.
  "Sonra konuşacağız" denen aşama; artık sonrası.
- **KVKK metinleri ve hukuki onay.** Gerçek veri toplanmadan ÖNCE, danışmanla.
- **G dalı — oyun cilası.** Bilerek ertelendi, iptal edilmedi. Ölçüm tasarımı
  (M) bitmeden başlamaz.
- **M3, M8, C4, C5.** Ertelenmiş ama iptal edilmemiş işler.

Yeni bir göreve başlarken önce `SOZLESME.md` ve `ROADMAP.md` okunur; hangi kapıdan
girileceğine bugi karar verir.
