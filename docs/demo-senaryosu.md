# Demo senaryosu

Yatırımcıya / kuruma gösterirken adım adım izlenecek metin. Yaklaşık **12–15
dakika**. Her adımda *ne göstereceğin* ve *ne söyleyeceğin* ayrı.

Bu senaryonun bilgisayarda karşılığı `uctan-uca-test.js`'tir: aşağıdaki on iki
adımın tamamını gerçek HTTP üzerinden yürütür. Demo çökerse test de kırılır —
yani "demoda çalışıyordu" durumu yok.

---

## 0. Hazırlık (demo başlamadan, kapalı kapı ardında)

```bash
node test.js                    # yeşil olmadan demoya girilmez
node db-kur.js --sifirla        # temiz veritabanı
node ornek-veri.js              # 100 örnek aday (havuz dolsun)
node server.js                  # http://127.0.0.1:8787
```

İki sekme aç: **aday** `http://127.0.0.1:8787/` · **kurum**
`http://127.0.0.1:8787/panel.html`.

Kurum girişi için e-posta: `panel@ornek.gh`. Lokal demoda posta gönderilmez;
giriş bağlantısı ekranda görünür.

> **Dürüstlük notu — atlanmaz.** Havuzdaki 100 aday sentetiktir ve panelde
> "ÖRNEK" etiketiyle işaretlidir. Bunu sen söyle; karşı taraf fark etmeden
> devam edersen demonun tamamı güvenilirliğini kaybeder.

---

## 1. Problem (60 sn, ekransız)

> "İşe alımda CV, kişinin ne yaptığını değil ne yazdığını gösterir. Kişilik
> envanterleri de kişinin kendini nasıl gördüğünü ölçer — ve aday hangi cevabın
> 'doğru' olduğunu bilir. Biz üçüncü bir şey deniyoruz: kişi oynarken karar
> versin, biz kararı ölçelim. Ölçtüğümüz şey beyan değil, davranış."

---

## 2. Aday tarafı — oyun (3–4 dk)

Aday sekmesinde kaydol, bir-iki oyunu **gerçekten oyna**. Slayt gösterme, oyna.

Söylenecekler:

- "Ekranda hiçbir yerde hangi özelliğin ölçüldüğü yazmıyor. Yazsaydı aday ona
  göre oynardı — ölçüm o anda ölür."
- "Ani ve açıklanamayan kayıp yok; her riskin öncesinde uyarı var. Ölçtüğümüz
  şey refleks değil, tercih."
- "Efektler kararın **sonrasına** konuyor. Öncesine koysaydık dikkat karardan
  efekte kayardı."

## 3. Aday raporu (1–2 dk)

Rapor ekranını aç.

- "Rapor **sayı göstermiyor** ve boyut adı geçmiyor. Adaya 'senin uyumluluğun
  62' demek, ona taşıyamayacağı bir etiket vermektir."
- "Anlatı davranış üzerinden kuruluyor: 'şunu yaptın, bu şu anlama gelebilir' —
  'sen şusun' değil."
- Doğrulama kodunu göster: "Bu kod raporun gerçekten bizim ürettiğimizi kanıtlar.
  Kodu doğrulayan üçüncü taraf **profili görmez** — sadece raporun sahici
  olduğunu görür."

---

## 4. Kurum paneli — havuz ve filtre (2 dk)

Kurum sekmesine geç, giriş yap.

- "Havuzda yalnızca üç şartı birden sağlayan aday var: **havuz rızası vermiş**,
  **e-postası doğrulanmış**, **geçerli bir ölçümü var**. Bu tanım kodda tek bir
  yerde duruyor; sayım ile liste aynı tanımı kullanmak zorunda."
- Filtreyi aç: iki şehir + bir rol seç. "Alan içinde 'veya', alanlar arasında
  've'. İki şehir seçmek daraltmaz, genişletir — kutuyu işaretleyen insanın
  beklentisi budur."
- Bir boyut bandı ekle (ör. Özdisiplin 60–100). "Bant, adayın **son geçerli**
  oturumuna bakıyor — kartta gördüğün skorun geldiği yere."

## 5. Kurum raporu (2 dk)

Bir adayın satırına tıkla.

- "Bu, adayın gördüğü rapor **değil**. Ayrı belge: sayı var, boyut adı var ve
  **bedel dili** var — her yüksekliğin bir maliyeti yazıyor."
- Ölçüm kalitesi bloğunu göster: "Güven ve tutarlılık ayrı iki şey. Güven 'kaç
  ölçüm oluştu' der; tutarlılık 'aynı şeyi ölçen farklı oyunlar birbiriyle
  uyuşuyor mu' der. Uyuşmuyorsa bunu **kuruma söylüyoruz**."
- Savunulabilirlik bloğunu **oku**: "Bu bir zekâ testi değildir. Bu rapor 'işe
  alınmalı' demez ve diyemez. Bunlar 0–100 arası bir konumdur, yüzdelik
  değildir — norm havuzu henüz yok."

> Bu blok demonun en güçlü yeridir. Ne veremediğimizi söylemek, verdiğimiz şeyi
> inandırıcı kılan tek şeydir.

---

## 6. Karşılaştırma ve kısa liste (2 dk)

Üç aday seç → **Karşılaştır**.

- "Tabloda **toplam puan yok, kazanan yok.** Boyut boyut kim nerede duruyor, ve
  o boyutta karşılaştırmanın **güvenilir olup olmadığı**."
- Bir boyutta "anlamlı fark yok" satırını göster: "Sekiz puanın altındaki farkı
  fark saymıyoruz. Saysaydık ölçüm gürültüsünü karar gerekçesine çevirmiş
  olurduk."
- Kısa listeye ekle: "Liste kuruma ait, kişiye değil — aynı pozisyona bakan
  meslektaş da görüyor. Kimin eklediği ayrıca kayıtlı."

## 7. Pozisyon profili ve sıralama (2 dk)

**Pozisyonlar** sekmesi → yeni pozisyon → ör. *Kalite Mühendisi*: Özdisiplin
yüksek (çok önemli), Dürüstlük yüksek (orta), Dışadönüklük düşük (az) → **Sırala**.

- "Sıra, kurumun kendi yazdığı tercihe göre havuzu **okuma sırası**. 'Şunu işe
  al' değil, 'önce şuna bak'."
- Gerekçe rozetlerini göster: "Her adayın yanında neden orada olduğu yazıyor.
  Gerekçe üretemiyorsak sıra da üretmiyoruz."
- Kademe başlıklarını göster: "Aralarında sekiz puandan az fark olan adaylar
  aynı kademede. 1., 2., 3. diye dizmek 74 ile 71 arasında savunamayacağımız bir
  fark iddia etmek olurdu."
- En fazla dört boyut sınırını söyle: "Altı boyutun hepsine ağırlık vermek bir
  toplam puan üretmektir. Bu ürün toplam puan üretmez."
- Varsa "sıralanamayan adaylar" bloğunu göster: "Aradığın boyutu ölçemediğimiz
  adayları sessizce elemiyoruz, ayrı gösteriyoruz — sessizce elemek, senin
  görmediğin bir eleme yapmaktır."

---

## 8. Kapanış: ne yapmadığımız (2 dk) — **en önemli bölüm**

Aday sekmesine dön, **rızayı geri çek**. Kurum sekmesini yenile.

- Aday havuzdan düştü. **Kısa listeden de düştü.** "Rızayı geri çekmenin,
  verinin zaten kaydedildiği tek yerde işe yaramaması, rızayı anlamsız kılardı."
- Rıza geçmişini anlat: "Eski rıza satırı silinmiyor, üstüne yazılıyor. İspat
  kaybolmuyor."
- Yaş aralığı: "Adaydan yaş aralığı alıyoruz ama **kuruma iletmiyoruz**. Yalnız
  testin farklı yaş gruplarında adil çalıştığını denetlemek için. Bunu adaya
  yazılı olarak söylüyoruz, kodda o alan kurum tarafında hiç okunmuyor ve test
  sızıntıyı ayrıca arıyor."
- Silme: "Aday silinmek isterse kimliği gider, ölçüm anonim tarafa taşınır —
  havuz istatistiği geçmişe dönük değişmez ama kişiye geri dönülemez."

Son cümle:

> "Bu sistemin ne söylediğinden çok, **ne söylemeyi reddettiği** önemli. İşe
> alma kararını vermiyoruz; kararı verecek insana, savunabileceği bir girdi
> veriyoruz."

---

## 9. Beklenen sorular ve dürüst cevaplar

| Soru | Cevap |
|---|---|
| Bu ölçüm doğrulandı mı? | **Hayır.** Dış ölçütle karşılaştırma (M12) yapılmadı; 50–100 gerçek gönüllü gerekiyor. Şu ana kadarki her sayı simülasyondan. Bunu raporun içinde de yazıyoruz. |
| Yüzdelik veriyor musunuz? | Hayır. Norm havuzu yok. Verdiğimiz şey 0–100 arası bir konum ve "bu havuzdaki N adaya göre" etiketi. |
| Yanlılık testi yaptınız mı? | Henüz hayır (M8) — gerçek insan verisi ister. Yaş aralığını tam da bunun için topluyoruz. |
| Aday sistemi kandırabilir mi? | Kısmen. Oyun hangi boyutu ölçtüğünü söylemiyor, ama tekrar tekrar oynayan biri yön bulabilir. Dikkatsiz/otomatik oyunu tespit edip oturumu geçersiz işaretliyoruz (M9). |
| Kaç sürüyor? | Altı oyun, toplam ~12 dakika. |
| Kaç metrik? | 33 davranış ölçümü, altı boyuta yansıyor. Boyut başına en az iki farklı oyun — tek oyunla ölçülen boyut bir eksikliktir ve kapatılıyor. |
| Sunucu maliyeti? | Ön yüz tek bir HTML dosyası, sunucuda sıfır işlem gücü. Sunucu üç iş yapıyor: sayıları kaydet, skoru hesapla, panele döndür. |

---

## 10. Demoda **yapılmayacaklar**

- Sentetik havuzu gerçek havuz gibi göstermek
- "Şu adayı işe alın" demek ya da sistemin bunu söylediğini ima etmek
- Skorlara "yüzdelik" demek
- Doğrulama çalışmasının yapıldığını ima etmek
- Oyunların cilasız olduğunu saklamak — cila bilerek ertelendi, ölçüm tasarımı
  bitmeden başlamıyor
