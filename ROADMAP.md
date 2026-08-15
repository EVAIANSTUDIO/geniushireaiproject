# GeniusHire — geliştirme ağacı

Bu dosya işin tamamının haritasıdır. `SOZLESME.md` *nasıl* çalışacağımızı, bu dosya
*ne* yapacağımızı ve *hangi sırayla* yapacağımızı söyler.

## Bu dosya nasıl kullanılır

- Aynı anda **tek görev** açılır. Görev bitmeden bir sonrakine geçilmez.
- Bir görev ancak "bitti kriteri" karşılandığında `[x]` işaretlenir.
- Her görev sonunda: `node build.js && node dom-test.js && node bot-test.js`
  üçü de yeşil, CHANGELOG.md güncel, commit atılmış.
- Bağımlılığı karşılanmamış göreve başlanmaz. Kapılar (◆) aşılmadan alt dal açılmaz.
- Bir görev beklenenden büyük çıkarsa bölünür ve bu dosyaya yazılır.

Durum işaretleri: `[x]` bitti · `[ ]` bekliyor · `◆` karar kapısı (kod değil, cevap gerekir)

---

## Ürün kararları — sabit

Bunlar tartışıldı ve karara bağlandı. Değiştirmek için önce bu bölüm güncellenir.

### Kuzey yıldızı

> **İki taraf da zaman kazanır: aday doğru işe daha çabuk ulaşır, kurum yanlış
> adayı daha erken eler.**

Bir işe alım sürecini aylardan haftalara indirmek; İK'nın kazandığı zaman ve
paranın bir kısmına talip olmak. Ürün bunun dışına çıkmaz.

### Vaat ne değildir

- "En iyi adayı buluyoruz" **değil**. Kişilik ölçümü başarıyı yordamakta zayıftır.
- Vaat: **elemeyi öne çekmek.** Yanlış adayın kalabalık yaratmasını önlemek ve
  doğru adayın CV vekilleri yüzünden haksızca elenmesini engellemek.
- Bu iki şey normalde birbirine terstir. Aynı anda iyileşmelerinin tek yolu,
  sisteme CV'de olmayan bir bilgi eklemektir.

### Ürünün değeri nereden geliyor

**Ölçümün CV'ye dik olmasından.** Bugünkü ilk eleme okul adı, mezuniyet yılı,
kariyer boşluğu, önceki şirketin markası gibi vekil göstergelerle yapılıyor.
Bizim ölçümümüz bu vekillerin tekrarıysa hiçbir değeri yoktur. L bölümündeki
geçerlilik çalışmasının kanıtlaması gereken asıl şey budur — HEXACO-60
korelasyonundan bile önce.

### Ölçüm duruşu

- Ölçtüğümüz şey **refleks değil, baskı altında yargı**. Süre baskısı adayın
  "hangi cevap iyi görünür" diye düşünmesini engellemek içindir, el hızını
  ölçmek için değil. Bu ayrım hem daha doğru hem daha savunulabilir.
- Ölçüm **mutlak hızdan değil, kişinin kendi içindeki değişimden** gelir.
  (Örnek: balonda "ne kadar hızlı tıkladı" değil, "kaçıncı pompada durdu,
  kayıptan sonra davranışı nasıl değişti".) Yavaş oynayan da hızlı oynayan da
  aynı bilgiyi üretir, çünkü karşılaştırma kişinin kendisiyleydir.
- **Yaşa göre ayrı test seti yok.** Korunan bir özelliğe dayanarak farklı
  muamele etmek, işe alım bağlamında savunulamaz. Yaş dayanıklılığı tasarım
  seviyesinde çözülür, sonradan düzeltme katsayısıyla değil.
- Hedef kitle odağı: motive, iş arayan, 40 yaş altı beyaz yaka. Ama **ölçüm 50
  yaşında da çalışacak şekilde kurulur.** Odak daralır, kısıt daralmaz.
  (Executive segmenti şimdilik kapsam dışı: o adaylar test edilmez, aranır.)

### Aday tarafı

- Test **ücretsiz**. Adaydan kısa vadede **hiç gelir yok**.
- **Kayıt ikiye bölünür** (D2 revize edildi):
  - **Oyunlardan önce: yalnızca e-posta.** Tek alan, kaçış sebebi minimum.
  - **Oyunlardan sonra, raporu görmeden hemen önce:** aşağıdaki kısa form.
    Gerekçe: 20 dakika oynamış biri raporunu görmek için ne sorarsan doldurur;
    oyundan önce sorarsan henüz hiçbir şeye yatırım yapmamış biri vazgeçer.
    Aynı veri toplanır, tamamlanma oranı çok daha yüksek olur.

  | Alan | Tip | Zorunlu | Niçin var |
  |---|---|---|---|
  | İsim | metin | evet | kimlik, rapor |
  | Şehir | seçim | evet | eşleştirme ("5'i sizin şehrinizde") |
  | Eğitim seviyesi | seçim (lise / önlisans / lisans / yüksek lisans / doktora) | evet | kaba kova; **okul adı sorulmaz** |
  | Aradığı rol ailesi | çoklu seçim, **en fazla 3** | evet | eşleştirmenin omurgası |
  | Sektör tercihi | çoklu seçim, en fazla 3 | hayır | ikincil filtre |
  | Durum | seçim (aktif arıyorum / bakınıyorum / aramıyorum) | evet | havuz tazeliği (B10) |
  | Telefon | metin (+90 kalıplı) | hayır | teklif kanalı, mükerrer tespiti (B9) |
  | Yaş aralığı | seçim | evet | **yalnızca M8 yanlılık denetimi** |

  - **Okul adı, şirket adı, iş geçmişi, yetenek matrisi sorulmaz.** Gerekçe:
    ürünü klasik bir İK/CV motoruna çevirir ve tam da yok etmek istediğimiz
    prestij vekilini (okul markası) sisteme geri sokar. Biz CV elemesinin
    göremediği tarafı satıyoruz; CV'yi kurum kendi eler.
  - Yaş aralığının yanında sebebi açıkça yazılır: *"yalnızca testin adil
    çalıştığını denetlemek için; skorlamaya girmiyor ve kuruma iletilmiyor."*
  - Serbest metin mümkün olduğunca kullanılmaz — sorgulanamaz. "Yazılım bilen
    adaylar" diye arayacaksan o bilginin etiket olması gerekir.
  - Telefon "uygun pozisyonlar için sana ulaşalım mı?" sorusuyla istenir.
    İsteğe bağlıdır ama teklif bekleyen adayın vermemesi için sebep yoktur.
    **Faz 1'de hiçbir yere mesaj atılmaz, yalnızca toplanır.**
- **Kimlik: değişmeyen iç ID.** Her aday bir GeniusHire ID'si alır ve tüm
  kayıtlar (oturum, metrik, rapor, rıza) ona bağlanır. E-posta ve telefon
  **değiştirilebilir alanlardır**, anahtar değildir — insanlar adres değiştirir,
  anahtar e-posta olursa adres değiştiği gün kişinin geçmişi kopar.
- **ID bir sır değildir, kullanıcıya "sakla" diye verilmez.** Giriş bağlantısı
  zaten posta kutusunda; üstüne kaybedilecek bir anahtar eklemenin güvenlik
  faydası yok. İki ayrı kod vardır ve karıştırılmaz:
  - **Rapor doğrulama kodu** — halka açık, paylaşım kartında durur, yalnızca
    "bu rapor gerçek, arketip şu, tarih şu" bilgisini açar. Profili açmaz (B4).
  - **Giriş anahtarı** — gizli, tek kullanımlık, süresi dolar. Yalnızca
    e-postaya giden bağlantının içindedir, hiçbir yerde gösterilmez.
- **Kimlik ile ispat aynı şey değildir.** İsim ve ID kişiyi tarif eder,
  ispatlamaz — ikisi de gizli değil. Giriş için yalnızca kişinin *kontrol
  ettiği* bir kanal kabul edilir (posta kutusu). "ID + isim" ile giriş
  reddedilmiştir: paylaşım kartındaki kodu gören herkes hesaba girebilirdi.
- **Faz 1'de e-posta kurtarma akışı yok.** SMS mesaj başına ücretli, e-posta
  bizim hacmimizde bedava. Posta kutusuna erişimi tamamen giden aday nadir bir
  durumdur; elle çözülür ya da yeniden oynamasına izin verilir (D3 istisnası).
- E-posta saklanırken **küçük harfe çevrilir ve kırpılır.** Sağlayıcıya özgü
  numaralara (Gmail'de nokta/artı yok sayma) girilmez — bazı sağlayıcılarda
  bunlar gerçekten farklı kutulardır, birleştirmek iki kişiyi tek kayda çakar.
- Telefon saklanırken **normalleştirilir** (boşluk, parantez, `+90`/`0`/`90`
  önekleri tek biçime). Yoksa mükerrer tespiti hiç çalışmaz.
- **Şifresiz giriş (sihirli bağlantı).** Klasik "üye ol → şifre belirle →
  e-postanı doğrula" akışı Faz 1'i öldürür. Aday e-postasını girer, oynar,
  raporu ekranda görür ve aynı rapor e-postasına gider; **o e-postadaki bağlantı
  giriş anahtarıdır.** Şifre yok, doğrulama ekranı yok, "üyelik" hissi yok — ama
  arka planda tam bir hesap var. Hesap gerekli çünkü: taşınabilir profil, KVKK
  silme/erişim talebinin kimlik doğrulaması, ve teklif akışı.
  - Yan fayda: doğrulama bir engel değil ödülün kendisi olur.
  - Yan fayda: **havuz iki katmana ayrılır** — doğrulanmış ve doğrulanmamış.
    Kuruma sunulan "aktif aday" sayısına yalnızca doğrulanmışlar girer; betikle
    atılan sahte kayıtlar satılabilir havuza dokunamaz.
  - Bedeli: **A8 (işlem e-postası) kritik yola çıkar.** Giriş mekanizması
    e-postaysa, postalar spam'e düşerse insanlar hesabına giremez.
- Aday raporu **nitel** — metrik yok, yüzdelik yok, sayı yok.
- Aday raporunda ve paylaşım kartında **negatif yok.** Yalnızca öne çıkan güçlü
  yan. Bedel/gerilim dili sadece kurum tarafında görünür.
  Gerekçe: aday bizim ücretsiz reklamımız; ayrıca erken aşamada ölçümün güveni
  düşükken birine olumsuz bir şey söylemek olumlu bir şey söylemekten zararlıdır.
- Adaya verilen karşılaştırmalı bilgi yüzdelik değil, **rol yakınlığı**:
  "senin örüntün şu tür işlere yakın, şu tür işlere uzak."
- **Profil taşınabilir.** Aday bir kez oynar, her başvuruda değil. Bu hem terk
  sorununu çözer hem 1. dalın 2. dalı beslediği yerdir.
- **Tekrar oynatma:** 6–12 ay sonra, tamamen farklı oyunlarla, aynı metriklerle.
  Hem sahte gelişimi engeller hem bize test-tekrar güvenilirliği kazandırır.
- Aday talep ederse **tam verisine erişir** (KVKK: kişinin kendisi hakkında
  işlenen veriyi öğrenme hakkı). Varsayılan rapor pozitif, talep hâlinde tam veri.
- **Asimetri gizlenmez.** Aday, kuruma daha ayrıntılı bir profil sunulduğunu
  rıza ekranından bilir.

### Veri modeli ilkeleri

- **Form alanları hiçbir zaman skorlamaya girmez.** Eğitim seviyesi, yaş
  aralığı, şehir, rol tercihi — skorlama motoru bunları görmez bile. Bir gün
  "eşleştirmeyi iyileştirelim" diye bu alanları modele katarsak, ürünün tek
  değer iddiasını kendi elimizle yok eder ve CV vekillerini yeniden üreten bir
  sistem oluruz. Bu alanlar yalnızca **filtreleme** (kim aranıyor) ve
  **denetim** (M8 yanlılık analizi) için vardır.
- **Metrikler adaya değil oturuma bağlanır.** Bir aday birden çok oturuma sahip
  olabilir (6–12 ay sonra tekrar oynar). Metrikler adaya bağlanırsa yeni oturum
  eskisini ezer ve test-tekrar güvenilirliği kazancı kaybedilir. Profil,
  "adayın şu tarihteki hali"dir.
- **Kimlik ile ölçüm ayrı durur.** Aday KVKK hakkını kullanıp silme talep
  ettiğinde, kimlik ve 33 ölçüm aynı satırdaysa norm havuzu her talepte erir.
- **Silme = bağı koparmak, ismi boşaltmak değil.** KVKK'da ismi çıkarılmış ama
  aday kaydına hâlâ bağlı veri *takma adlaştırılmış* sayılır ve **hâlâ kişisel
  veridir** — silme talebi onu da kapsar. Yalnızca bağı tamamen kopmuş,
  geri dönüşü olmayan kayıt *anonim*dir ve saklanabilir.
  Uygulama: silme anında ölçüm satırı kimliğe ait hiçbir referans taşımayacak
  şekilde anonim tabloya kopyalanır, orijinal kayıt tümüyle silinir.
- **Anonim kayıtta yalnızca kaba kova saklanır.** Tam doğum tarihi değil yaş
  aralığı, tam şehir değil bölge, serbest metin hiç yok. Gerekçe: M8'in yanlılık
  analizi grup değişkeni ister, anonimlik ise ayrıntı istemez; kaba kova ikisini
  birden karşılar.
- **Rıza bir onay kutusu değil, tarihli ve sürümlü bir kayıttır.** Saklanan üç
  alan: ne zaman, hangi metin sürümüyle, neye onay verdi. KVKK'da ispat yükü
  bizde; metin bir gün güncellenince eski rızaların hangi sürüme ait olduğu
  bilinmek zorunda.
- **Rıza sade tutulur — ekranda tek bir isteğe bağlı kutu.** Farklı amaçları tek
  onaya paketlemek savunulamaz, ama bizim ayrımımız ikiyi geçmiyor:
  (1) testi yapmak ve raporu almak — hizmetin kendisi, ayrı kutu gerekmiyor;
  (2) havuzda kalmak ve kurumlara önerilmek — isteğe bağlı, ayrı.

### Kurum tarafı

- Gelir tamamen buradan gelir.
- Kurum raporu **karşılaştırmalı ve bedelli**: her güçlü yanın maliyeti yazılır.
- Çıktı **tek sıralama listesi değil, iki taraflı**: "bunlara dikkat" ve
  "bunları atlamayın". Tek skorla sıralamak haksız elemeyi önlemez, sadece
  elemeyi başka bir sayıya devreder.
- **Kurumun adayı havuza ancak adayın kendi rızasıyla girer.** Kurumdan izin
  alınmaz, adaydan alınır — veri zaten adayındır. Kurum "ben vermedim, aday
  verdi" diyebileceğimiz konumda kalır.

### Kale (savunulabilir varlık)

Kale aday raporundan bilgi saklamak **değildir**. Kale şu üçüdür:

1. **Havuzun kendisi** — aday sayısı ve tazeliği
2. **Norm verisi** — bir adayın diğerlerine göre konumu (kuruma satılır)
3. **Eşleştirme yetkisi** — "şu role uygun 30 kişi" sorusunu sorabilmek

Bunların hiçbiri adaya cömert davranmakla kaybolmaz.

### Havuz stratejisi

- **Derinlik > büyüklük.** 50 bin kişi her role dağılmışsa hiçbir kurumu ikna
  etmez. Tek bir dikeyde 400 taze aday, o dikeydeki her şirkete kapı açar.
- Ölçü toplam test değil, **seçilen dikeyde son 3 ayda aktif aday sayısı.**
  Aday profili çabuk eskir; 18 ay önce test yapan kişi muhtemelen işe girdi.
- "Kuruma gitme anı" duyguyla değil bu sayıyla belirlenir.
- Lansman bir an değil kampanyadır; topluluk hazırlığı site açılmadan başlar.

---

## Fazlar

```
FAZ 1 — HAVUZ            gelir yok, varlık üretiliyor
  ürün: ücretsiz test + aday raporu + paylaşım kartı + site + havuz
  kapsam: M, G, R(aday), S, B1–B4, B6
  bitti sayılır: seçilen dikeyde hedef aday yoğunluğuna ulaşıldı

  ‖ paralel, sessiz: P — arkadaşın şirketinde ücretsiz pilot
    amaç gelir değil: sonuç verisi, ilk vaka, kurum raporunun sınanması

FAZ 2 — KURUM            ilk gelir
  ürün: kuruma toplu test hizmeti + aday önerme
  kapsam: R(kurum), C1–C5, B5, L1–L2

FAZ 3 — KURUMSAL         tekrarlayan gelir
  ürün: modüler, kuruma özel İK analiz yazılımı, aylık ücret
  kapsam: C6, L3–L5, kuruma özel modüller
```

Faz 1 bitmeden Faz 2'nin satışı yapılmaz. Sebebi: "gelin ürünümü deneyin"
cümlesi, "sizin aradığınız profilden 40 kişi hazır, 5'i sizin şehrinizde"
cümlesinin yanında hiçbir şeydir. Önce kovan balla dolar, sonra bal satılır.

**Ama:** havuz tek başına *ölçüm* inandırıcılığı üretmez. 50 bin test erişim
kanıtıdır, geçerlilik kanıtı değildir — çünkü sonuç verisi (kim alındı, kim
tuttu, kim 3 ayda ayrıldı) yalnızca kurum kullanımından çıkar. P dalı bu yüzden
Faz 1 ile paralel yürür.

---

## Ağaç

```
T0 TEMEL  [x]  (5 Ağustos 2026'da kuruldu — kod bu makinede yoktu, sıfırdan yazıldı)
├─ motor, 6 oyun, kabuk, testler, tek dosya çıktı
│
├─► M  ÖLÇÜM TASARIMI ......... oyun cilasından ÖNCE
│   ├─ M1  metrik sözlüğü
│   ├─ M2  kapsama analizi
│   ├─ M3  paradigma haritalaması
│   ├─ M4  ikincil ölçüm tasarımı ◆ (sözleşme değişikliği)
│   ├─ M5  hızdan-bağımsızlık denetimi
│   ├─ M6  simülasyon bataryası
│   ├─ M7  kalibrasyon
│   ├─ M8  yanlılık & adalet analizi
│   ├─ M9  dikkatsiz oyun tespiti
│   ├─ M10 iç tutarlılık göstergesi
│   ├─ M11 manipülasyon direnci
│   └─ M12 ◆ doğrulama ön çalışması (IPIP-HEXACO, 50-100 kişi)
│        │
│        ▼  ◆ M12 geçilmeden oyun CİLASINA başlanmaz
├─► G  OYUNLAR ................ M bitmeden başlama
│   ├─ G0 ortak oyun katmanı (juice, ses, geçiş, karakter)
│   ├─ G1 Kasa      ─┐
│   ├─ G2 Denge      │ karar-butonlu ikisi önce:
│   ├─ G3 Nabız      │ en çok "test" kokan yer orası
│   ├─ G4 Kalabalık  │
│   ├─ G5 Sıra       │
│   ├─ G6 Keşif     ─┘
│   ├─ G7 dünya çerçevesi (altı oyun = bir yerin altı köşesi)
│   └─ G8 performans bütçesi
│        │
│        ▼
├─► R  RAPOR & ARTEFAKT ....... M'e bağlı, G'den bağımsız (paralel gidebilir)
│   ├─ R1 aday raporu — nitel, pozitif, rol yakınlığı
│   ├─ R2 paylaşım kartı (PNG) ★ tek müşteri kazanma motoru
│   ├─ R3 PDF çıktı
│   ├─ R4 yöntem sayfası (halka açık)
│   ├─ R5 kurum raporu — karşılaştırmalı, bedelli, iki taraflı çıktı
│   └─ R6 güven & tutarlılık görselleştirmesi
│
├─► S  SİTE & KABUK ........... her an paralel gidebilir
│   ├─ S1 pazarlama ana sayfası
│   ├─ S2 gizlilik / KVKK / şartlar / rıza akışı
│   ├─ S3 performans bütçesi (ilk boya, font, offline)
│   ├─ S4 erişilebilirlik denetimi
│   ├─ S5 SEO + OG kartı
│   └─ S6 lansman kanalı hazırlığı ◆ (dikey seçimi burada kilitlenir)
│
├─► A  ALTYAPI & DAĞITIM ...... lokalde başlar, erken ve sık yayına gider
│   ├─ A1 lokal ortam (sunucunun birebir aynısı)
│   ├─ A2 şema göç düzeni
│   ├─ A3 ayarların koddan çıkarılması
│   ├─ A4 dağıtım akışı (build → yükle)
│   ├─ A5 sunucu dışına otomatik yedek ★ tek varlığın sigortası
│   ├─ A6 kayıt ucu kötüye kullanım koruması
│   ├─ A7 SSL + alan adı kurulumu
│   └─ A8 işlem e-postası (Faz 1 sonu)
│
├─► B  BACKEND & VERİ ......... B1–B4, B6 FAZ 1'İN İÇİNDE
│   ├─ B1 veri modeli (havuz / kurum ayrımı dahil)
│   ├─ B2 API (kaydet / getir) — Faz 1'de skorlama YOK
│   ├─ B3 aday hesabı
│   ├─ B4 rapor doğrulama uç noktası
│   ├─ B6 KVKK: saklama, silme, dışa aktarma, erişim
│   ├─ B7 sunucu performansı
│   ├─ B8 toplu yeniden skorlama betiği
│   ├─ B9 mükerrer aday tespiti
│   ├─ B10 aday durumu / tazelik
│   └─ B5 norm havuzu → yüzdelik skor        (Faz 2)
│
├─► P  PİLOT & KANIT .......... Faz 1 ile PARALEL, sessiz
│   ├─ P1 pilot mutabakatı (ücretsiz, tek pozisyon)
│   ├─ P2 elle raporlama akışı (panel beklemeden)
│   ├─ P3 sonuç verisi toplama protokolü
│   └─ P4 ilk vaka çalışması taslağı
│
├─► C  KURUMSAL PANEL ......... Faz 2
│   ├─ C1 kurum hesabı + aday daveti
│   ├─ C2 aday listesi & iki taraflı görünüm
│   ├─ C3 rol profili tanımlama
│   ├─ C4 ekip uyum görünümü
│   ├─ C5 dışa aktarım
│   └─ C6 faturalama                          (Faz 3)
│
└─► L  GÜVENİLİRLİK & SATIŞ
    ├─ L1 demo hesabı + örnek rapor
    ├─ L2 satış sayfası
    ├─ L3 diklik çalışması (ölçüm CV'yi tekrar ediyor mu?)
    ├─ L4 geçerlilik çalışması (HEXACO-60 korelasyon)
    ├─ L5 pilot kurumlar
    └─ L6 vaka çalışması
```

---

## M — Ölçüm tasarımı

Neden önce: oyunların ne ölçtüğü değişirse cilalanmış oyunu tekrar açmak gerekir.

**Oyun mekaniği ile oyun cilası ayrı şeylerdir.** Mekanik (oyuncu neye karar
veriyor, hangi davranış kaydediliyor) **ölçüm tasarımının parçasıdır** ve M'e
aittir. Cila (görsel, ses, tema, his) G'ye aittir ve bekler. T0'da zaten
oynanabilir altı oyun var; soru "hangisini yapalım" değil, "hangisine *yatırım*
yapalım".

Metrik sözleşmesi sayesinde motor, oyunlara hiç dokunmadan geliştirilip test
edilebilir — girdisi 0–1 arası 33 sayıdır ve o sayılar sentetik üretilebilir.
Tersi mümkün değil: M4 yeni metrik gerektirirse cilalanmış oyunu tekrar açmak
gerekir. Pahalı katman, ucuz katmanın gereksinimleri donmadan cilalanmaz.

**İş bölümü:** teoriyi, formülleri, simülasyonu ve istatistiği biz üretiriz;
psikometri tarafındaki uzmanlar **denetler ve kalibrasyonda destek verir**.
Onlardan iş yükü değil, kontrol ve onay beklenir. Kritik denetim noktaları:
**M1** (sözlük taslağı) ve **M12** (doğrulama sonuçları).

| # | İş | Bitti kriteri | Bağımlılık |
|---|---|---|---|
| M1 [x] | 29 metriğin sözlüğü: her biri için tanım, yön (yüksek ne demek), hesap formülü, hangi davranıştan türediği. **Taslak bitince psikometri tarafındaki uzmana gösterilir** — kavramsal hata (ör. "k_honest gerçekten dürüstlüğü mü yoksa risk iştahını mı ölçüyor") en ucuz burada yakalanır | `docs/metrics.md` dosyası var, `GH.METRICS` ile birebir örtüşüyor, testte doğrulanıyor, **uzman incelemesinden geçti** | — |

> **M1 durumu: KAPANDI (7 Ağustos 2026).** Sözlük uzman incelemesinden geçti.
>
> - **5 Ağustos:** sözlük yazıldı ve ön incelemeden geçirildi — `docs/metrics.md`
>   (o tarihte 30 metrik; M4 sonrası 33), inceleme kaydı `docs/uzman-incelemesi.md`. 19 açık sorunun 15'i
>   kapatıldı, 3'ü kısmen, 4 yeni bulgu eklendi ve uygulandı. Motor `hexaco-2`.
> - **7 Ağustos:** belge psikometri tarafındaki uzmana gösterildi. **Görüş
>   olumlu** — mevcut sürüm başarılı bulundu, bu haliyle devam edilmesi
>   önerildi. Uzman **ikinci doğrulama incelemesini bir miktar somut veri
>   elde edildiğinde** yapacak. Bu, M12'nin çıktısıdır: M12 sonuçları çıkmadan
>   ikinci inceleme talep edilmez.
>
> **Sonuç: M4 kapısı açıldı.** Sözleşme değişikliği (yeni metrik ekleme) artık
> bloke değil.
>
> Ön incelemeden uygulanan başlıca düzeltmeler:
> - **Eksik ölçüm artık `null`, `0.5` değil** — boyut ortalamasına girmiyor,
>   boyut başına güven hesaplanıyor. Yanlı eksikliği önlüyor (E1)
> - **`x_yield` eklendi** — A boyutunun tek oyuna bağlılığı kapatıldı (sözleşme değişikliği)
> - `o_variety`/`o_routine` yeniden tanımlandı — üçlü çakışma kırıldı
> - `c_haste` kişinin kendi medyanına göre — ayrımcılık riski giderildi
> - `n_reactivity` işaretli — HEXACO'da öfkenin A'ya ait olması gereği
| M2 [x] | Kapsama analizi: her boyut kaç farklı oyundan besleniyor, tek kaynağa bağlı olanlar hangileri | ✔ `docs/coverage.md` — boyut × oyun matrisi çıkarıldı, zayıf boyutlar listelendi | M1 |

> **M2 durumu: kapandı.** `docs/coverage.md`.
> - **Tek kaynağa bağlı boyut kalmadı** ✓ — A, `x_yield` ile kapatıldı
> - Ama **tek oyun baskınlığı** sürüyor: X %88 (kalabalik), O %87 (kesif), A %84 (denge)
> - **C aşırı beslenmiş olabilir** — altı oyundan, toplam ağırlığı diğerlerinin iki katı
> - **En incelikli bulgu:** H'nin ağırlığının %92'si aynı *mekanik türünden*
>   ("çubuk ayarlama") geliyor. Yöntem çeşitliliği oyun sayısının gösterdiğinden düşük.
>   M4'te H'ye farklı mekanik türünden kaynak eklenmeli — üçüncü bir çubuk oyunu değil.
| M3 | **Paradigma haritalaması:** altı oyunun her biri, varsa karşılık geldiği yerleşik davranışsal paradigmaya bağlanır (ör. şişen balon → BART ailesi). Karşılığı olmayan oyunlar işaretlenir | Her oyun için "hangi paradigma / hiçbiri" kaydı var; kaynaklar `docs/paradigms.md`'de | M1 |
| M4 [x] | Her boyut en az iki oyunda ölçülsün; hiçbir boyut tek oyuna %80'den fazla bağlı kalmasın; H farklı **mekanik türünden** de beslensin | ✔ **8 Ağu 2026** — 30 → 33 metrik (`a_voice`, `x_novelty`, `o_respect`). En yüksek tek oyun payı A %78; H çubuk %78 · mekânsal %22. `docs/coverage.md` güncel, bot testi geçiyor | M2, M3 |
| M5 [x] | **Hızdan-bağımsızlık denetimi:** her metriğin mutlak tepki hızına değil, kişinin kendi içindeki değişime dayandığı doğrulanır. Dayanan varsa yeniden tanımlanır | ✔ **8 Ağu 2026** — 33 metriğin her biri için kayıt `docs/metrics.md`de. On metrik duyarlı çıktı (boyut skorunda 37 puana kadar kayma), hepsi düzeltildi. `hiz-test.js` her çalıştırmada denetliyor; kalan kayma ≤ 1 puan | M1 |
| M6 [x] | Simülasyon bataryası: 1000 sentetik oyuncu profili üretip skor dağılımını çıkar | ✔ **8 Ağu 2026** — `node sim.js 1000 --yaz`; iki nüfus (gerçekçi + düzgün), dağılım, uçlarda kümelenme, erişilebilir aralık ve geri okuma `docs/m6-simulasyon.md`de. Bulgular: E geri okuma zayıf (r=0.21), C 21 puanlık aralığa sıkışıyor | M4 |
| M7 [x] | Kalibrasyon: skor kazancı, bant eşikleri, metrik normalizasyon sabitleri | ✔ **8 Ağu 2026** — hepsi `src/35-kalibrasyon.js`de. Boyut başına merkez+kazanç eklendi: altı boyut da ~50'de, ss ~15, uçlarda kümelenme ≤ %1.5, erişilebilir aralık ≥ 75 puan. `kal-test.js` denetliyor. Merkez/kazanç SENTETİKTİR, B5'te yenilenecek | M6 |
| M8 | **Yanlılık & adalet analizi:** yaş, cihaz türü, oyun alışkanlığı gibi değişkenlere göre skor farkı ölçülür; fark varsa kaynağı bulunur | Grup karşılaştırma raporu var; açıklanamayan sistematik fark kalmadı ya da belgelendi | M5, M7 |
| M9 [x] | Dikkatsiz / rastgele oyun tespiti: aşırı hızlı karar, sıfır varyans, tutarsız örüntü | ✔ **8 Ağu 2026** — `src/48-dikkat.js`. Üç işaret (aşırı hızlı, sıfır varyans, ölçüm oluşmaması), eşik iki bağımsız işaret. Sunucu kendi hesaplıyor; geçersiz oturumda rapor yerine tekrar oynama öneriliyor, ham metrik saklanıyor. Bot testinde dikkatsiz profil yakalanıyor, dört normal profil yakalanmıyor | M6 |
| M10 [x] | İç tutarlılık: aynı boyutu ölçen iki kaynağın uyumu hesaplanıp rapora yansıtılıyor | ✔ **8 Ağu 2026** — kaynak = OYUN; her oyunun o boyut hakkındaki tahmini çıkarılıp aralarındaki ağırlıklı sapma ölçülüyor. Güvenden AYRI saklanıyor (`boyut_skoru.tutarlilik`, göç 004) + `kaynak_sayisi`. Eşik 0.45 (nüfusun ~%23'ü). Rapor boyut adı vermeden açıkça uyarıyor | M4 |
| M11 | Manipülasyon direnci: tanıtım ekranından boyut etiketinin kaldırılması + kontrol denemeleri | Oyun oynanırken hiçbir yerde ölçülen boyutun adı geçmiyor | M1 |
| M12 ◆ | **Doğrulama ön çalışması — G'nin kapısı.** 50–100 gönüllü hem mevcut *ham* oyunları oynar hem IPIP-HEXACO anketini doldurur; altı boyut için korelasyona bakılır. Sonuçlar **uzmanın ikinci (doğrulama) incelemesine** sunulur — uzmanın 7 Ağustos'ta beklediğini söylediği "somut veri" budur | Korelasyon raporu var; hangi boyutların tuttuğu, hangilerinin tutmadığı belgelendi; **ikinci uzman görüşü alındı** | M7, M8 |

### M12 hakkında — neden burada, neden şimdi

Sentetik veriyle yapılabilen tek şey **iç tutarlılık**: dağılım makul mü, uçlarda
kümelenme var mı, aynı boyutu ölçen iki kaynak uyuşuyor mu. Bunların hiçbiri
"bu ölçüm gerçekten HEXACO'yu ölçüyor mu" sorusuna cevap vermez. O cevap
yalnızca gerçek insanlardan gelir.

Ve bu yüzden **oyun cilasından önce** olmalı: altı oyunu cilalamak aylar sürer.
Korelasyon sıfıra yakın çıkarsa o aylar boşa gitmiş olur. Aynı bilgiyi haftalar
içinde, çirkin ama oynanabilir T0 prototipiyle öğrenebiliriz. Düzeltme
gerekiyorsa, oyunlar henüz cilalanmamışken düzeltmek ucuzdur.

**Ölçüt aracı: IPIP-HEXACO** (HEXACO-PI-R değil).

- **HEXACO modeli/çerçevesi serbesttir** — altı boyut fikri, isimleri, literatür
  herkese açık. Ürünü bunun üzerine kurmakta hiçbir engel yok.
- **HEXACO-PI-R / HEXACO-60 anketi teliflidir.** Akademik olmayan kullanım —
  personel seçimi açıkça bu kapsamda — izin ve ücret gerektirir (uygulama başına
  ~2 CAD, asgari 50 uygulama) ve kullanıcıda psikoloji lisansüstü + ölçme dersi
  şartı arar.
- **IPIP-HEXACO kamu malıdır.** Aynı yazarların (Ashton, Lee, Goldberg) IPIP
  havuzundan geliştirdiği alternatif; psikometrik özellikleri tatmin edici
  bulunmuş; ücretsiz, izinsiz, **ticari kullanım dahil**, çevrilmesi ve
  uyarlanması serbest. Faz 1 için doğru araç bu.
- İleride kurumsal satışta "altın standart" iddiası istenirse HEXACO-PI-R
  birkaç yüz dolara lisanslanır — engel değil, sonraki aşama.
- **Türkçe çeviri kalitesi kritik.** Kötü çevrilmiş bir madde ölçümü bozar,
  korelasyonu düşürür ve "oyunlarımız çalışmıyor" diye yanlış sonuca vardırır.
  Çeviri uzman denetiminden geçer.

Kaynaklar: [HEXACO — non-academic use](https://hexaco.org/nonacademicuse.htm) ·
[Ashton, Lee & Goldberg (2007), IPIP–HEXACO](https://projects.ori.org/lrg/PDFs_papers/Ashton_Lee_Goldberg_2007_PAID.pdf)

**Uyarı:** 50–100 kişi kesin sonuç vermez. Aradığımız kesinlik değil, "tamamen
yanlış yoldayız" sinyali. Kesin geçerlilik iddiası L4'te, daha büyük örneklemle.

---

## G — Oyunlar

Kural: bir oyun görsel ve mekanik olarak tamamen değişebilir, **aynı metrikleri
aynı anlamda üretmeye devam ettiği sürece.** Her oyun görevinin son adımı,
bot testinin hâlâ geçtiğini doğrulamaktır.

Ek kural (M5'ten): hiçbir oyun mekaniği **el hızı / motor beceri** gerektirmez.
Süre baskısı, adayın kendini kurgulamasını engellemek içindir; onu yarıştırmak
için değil. Karar penceresi düşünmeye değil, hesap yapmaya kapalı olacak
kadar dardır.

| # | İş | Bitti kriteri | Bağımlılık |
|---|---|---|---|
| G0 | Ortak oyun katmanı: hit-stop, squash/stretch, iz efekti, ekran sarsıntısı, müzikal gam üzerine kurulu ses motoru, kabuk→sahne geçiş animasyonu, basit karakter/ifade sistemi | `src/` içinde ortak modül var, en az bir oyunda kullanılıyor, 60fps korunuyor | M bitti |
| G1 | **Kasa** → soygun odası. Buton yerine altını sürükleme; "denetim" yazısı yerine dönen güvenlik kamerası | Karar butonu kalmadı, metrikler aynı, bot testi geçiyor | G0 |
| G2 | **Denge** → yüzü olan rakip, sürüklenen pay çubuğu, tokmak; rakip karakterlerin tepkileri | Karar butonu kalmadı, metrikler aynı | G0 |
| G3 | **Nabız** → dalış teması, derinlik/basınç, nefes ve tik sesi | Metrikler aynı, telegraf süresi korunuyor | G0 |
| G4 | **Kalabalık** → festival sahnesi, kalabalığa yaklaştıkça yükselen uğultu, tek başına duraklarda sessizlik | Ses ile mesafe ilişkisi çalışıyor, metrikler aynı | G0 |
| G5 | **Sıra** → depo, damga vurma, el feneriyle kapak açma | Metrikler aynı, hız-doğruluk dengesi korunuyor | G0 |
| G6 | **Keşif** → ızgara yerine sis içinde harita, her bilinmeyene özel açılış | Metrikler aynı | G0 |
| G7 | Dünya çerçevesi: altı oyun bir yerin altı köşesi; harita ekranı liste olmaktan çıkıp mekân oluyor | Harita ekranı yeniden tasarlandı, oyunlar arası anlatı bağı var | G1–G6 |
| G8 | Performans bütçesi: orta segment cihazda 60fps, parçacık otomatik ölçekleme | Ölçüm yapıldı, düşük cihazda kare düşüşü yok | G7 |

---

## R — Rapor & artefakt

İki ayrı ürün var ve karıştırılmaz: **aday raporu** (nitel, pozitif, paylaşımlık)
ve **kurum raporu** (karşılaştırmalı, bedelli, karar verdiren).

| # | İş | Bitti kriteri | Bağımlılık |
|---|---|---|---|
| R1 | Aday raporu: arketip metinlerinin genişletilmesi, boyut çiftlerine özel yorumlar, **rol yakınlığı** anlatısı. Sayı yok, yüzdelik yok, negatif yok | 30 arketibin her biri için ayırt edici, pozitif ve isabetli metin var; hiçbirinde sayı geçmiyor | M7 |
| R2 | **Paylaşım kartı:** canvas → PNG, altıgen + arketip + kod, LinkedIn oranında. ★ Reklam bütçesi olmadığı için havuzu büyüten tek motor — kritik yolda | İndirilebilir/paylaşılabilir PNG üretiliyor, TR ve EN, tek tıkla paylaşım akışı çalışıyor | R1 |
| R3 | PDF çıktı: CV'ye iliştirilebilir rapor belgesi | Tek sayfalık düzgün PDF, yazdırma dostu | R1 |
| R4 | Yöntem sayfası: ölçümün nasıl çalıştığını halka açık anlatan sayfa. Asimetri (adaya pozitif / kuruma ayrıntılı) burada da açıkça yazılı | Sayfa yayında, iddialar `SOZLESME.md` dürüstlük kurallarına uyuyor | M1 |
| R5 | **Kurum raporu:** her güçlü yanın bedeliyle birlikte anlatımı; çıktı tek sıralama değil **iki taraflı** — "dikkat" listesi ve "atlamayın" listesi ayrı | Aynı aday havuzu üzerinde iki liste ayrı üretiliyor; hiçbir yerde "işe alın / almayın" ifadesi yok | R1, M10 |
| R6 | Güven ve tutarlılık görselleştirmesi | Rapor düşük güveni ve düşük tutarlılığı açıkça gösteriyor | M10 |

---

## S — Site & kabuk

| # | İş | Bitti kriteri | Bağımlılık |
|---|---|---|---|
| S1 | Pazarlama ana sayfası: aday ve kurum için iki ayrı giriş | Sayfa yayında, ölçüme yönlendiriyor | — |
| S2 | Gizlilik metni, KVKK aydınlatma, kullanım şartları, **rıza akışı** (havuza katılma ve kuruma ayrıntılı profil sunulması ayrı ayrı, açık şekilde) | Metinler yayında, uygulamadaki davranışla birebir uyumlu; rıza ekranı asimetriyi tek cümleyle söylüyor | — |
| S3 | Performans: font yükleme stratejisi, ilk boya, çevrimdışı davranış | İlk anlamlı boya hedefin altında, fontlar sayfayı bloklamıyor | — |
| S4 | Erişilebilirlik denetimi: kontrast, klavye, ekran okuyucu, dokunma hedefi | Tüm ekranlar klavyeyle gezilebiliyor, kontrastlar 4.5:1 üstü | — |
| S5 | SEO ve OG kartı | Paylaşımda düzgün önizleme çıkıyor | S1 |
| S6 ◆ | **Lansman kanalı hazırlığı:** dikey seçilir, o dikeyin toplulukları (LinkedIn grupları, Discord/Slack, bootcamp mezun ağları, üniversite bölümleri) tespit edilir, girilir, tanınırlık kurulur | En az üç canlı kanal var ve orada paylaşım yapmak spam sayılmayacak durumdayız | S1'den önce başlar |

---

## A — Altyapı & dağıtım

Kısıt: bütçe dar, ve **operatörün teknik yükü minimumda tutulmalı** — bu bir
konfor tercihi değil, tek kişilik bir ekipte sürdürülebilirlik şartı.
Faz 1 **Türkiye merkezli bir VPS'te** dönecek. **GoDaddy kullanılmayacak**
— sunucusu ABD'de olduğu için (bkz. D10). Sağlayıcı kararı canlıya çıkmadan
önce verilir; o güne kadar geliştirme lokalde sürer ve hiçbir şey ödenmez.

### ⚑ Karar değişikliği — 7 Ağustos 2026: PHP/paylaşımlı hosting yerine Node.js/VPS

**Eski karar:** paylaşımlı cPanel hosting + PHP 8.3+ + MySQL/MariaDB. VPS
gerekçeli olarak reddedilmişti; reddin dayanağı şuydu:

> *"VPS'in tek gerçek ödülü, skorlama motorunun tarayıcıda ve sunucuda aynı
> dosya olması — ve Faz 1'de bu kullanılmıyor."*

**Karar değişti çünkü hedef Türkiye merkezli bir VPS'e kaydı; o ödül artık
masada.** Yeni yığın: **Node.js + SQLite.**

- Skorlama motoru (`src/40-hexaco.js`) zaten JavaScript. Node ile sunucu **aynı
  dosyayı** kullanır. PHP ile motoru bir kez daha yazmak ve iki kopyayı sonsuza
  kadar senkron tutmak gerekirdi — **sayıların kendisi ürün olan** bir işte bu
  kabul edilemez bir hata kaynağıdır.
- Test altyapısı (`bot-test.js`, `dom-test.js`) zaten Node'da; 100 örnek adayı
  üretecek olan da odur.
- Geliştirme makinesinde Node var (v22.22.3), PHP yok.
- `node:http` ve `node:sqlite` **yerleşiktir** — sıfır bağımlılık. `SOZLESME.md`'nin
  "bağımlılık yok" kuralı bozulmuyor.

**Kararın bedeli, açıkça:** paylaşımlı hostingte sağlayıcının işi olan işletim
sistemi yamaları, güvenlik duvarı, sertifika yenileme, süreç izleme artık
operatöre geçiyor. Bu masaya yatırılmış ve kabul edilmiş bir maliyettir; kaybolup
gitmesin diye **A9** olarak bu hattın içine yazılmıştır.

### Sabitlenen kararlar

- **Barındırma modeli: Türkiye'de VPS.** Gerekçe yukarıda. Veri Türkiye'de kalır
  (D10'un asıl derdi buydu, sağlayıcı türü değil).
- **Yığın: Node.js (asgari 22 LTS) + SQLite.** Sürüm kuralı: geliştirme
  makinesindeki sürüm ile sunucudaki sürüm **aynı LTS ailesinde** olur (A1).
- **Veritabanı SQLite.** Kurulumsuz, ayrı servis yok, açık port yok,
  kullanıcı/şifre yönetimi yok. **İnternete bakan bir veritabanı sunucusu
  bulunmadığı için o yüzeyde saldırı yüzeyi yoktur.** Yedek = tek dosya
  kopyalamak; bu, A5'i neredeyse bedava çözer.
- **Çıkış kapısı açık tutulur: tüm veritabanı erişimi tek bir ince katmanın
  arkasındadır.** Yetmediği gün (birden fazla sunucu ya da ~100 bin+ aday)
  PostgreSQL'e geçiş tek dosyalık iş olmalıdır. Yük hesabı: test başına bir
  yazma; yılda 50 bin aday ≈ günde 140 yazma — SQLite bunun binlerce katını
  kaldırır.
- Kodda sürüme özgü egzotik özellik kullanılmaz; sağlayıcı değişirse taşınma
  "dök–yükle" olmalı, yeniden yazım değil.
- **Sunucu kodu kasten küçük tutulur.** Faz 1'de sunucu aptal bir depo olduğu
  için sunucu tarafı avuç içi kadar kalmalı. Bu bir estetik tercih değil, çıkış
  sigortası: bir gün başka bir çalışma ortamına geçmek gerekirse o dosyaları
  çevirmek bir günlük iş olur, proje olmaz.
- Mevcut GoDaddy paketi kapatılmıyor; oradaki 7-8 site yerinde kalır. Türkiye'ye
  taşınan yalnızca **aday verisi tutan bu proje**.
- **WordPress kullanılmaz.** Uygulama ayrı bir alt alan adında, düz statik HTML
  + küçük bir Node sunucusu. Gerekçe: tek bir WP kurulumu 2.000+ dosya, her
  ziyarette sorgu yükü ve sürekli güncellenmesi gereken bir saldırı yüzeyi.
  Bizim yöneteceğimiz içerik yok.
- **~~Faz 1'de sunucu skorlama yapmaz~~ → KARAR DEĞİŞTİ (8 Ağu 2026, GOREVLER
  görev 3).** Skoru artık **sunucu hesaplıyor** ve istemcinin gönderdiği skora
  güvenmiyor: ham metriklerden yeniden hesaplayıp karşılaştırıyor, tutmuyorsa
  oturumu `gecersiz` işaretliyor. Sebep, yükten değil güvenden: skorlamayı
  tarayıcıda bırakmak, havuza yazılan sayının doğruluğunu istemciye emanet
  etmek olurdu. Maliyeti yok — motor zaten tek dosya (`server/motor.js`
  `src/`i yükler), yani "iki dilde iki motor" riski hiç doğmadı.
- **Ham 33 metrik saklanır, hesaplanmış rapor tek kaynak değildir.** Gerekçe:
  M7 kalibrasyonu, M4 yeni metrikleri ve B5 norm geçişi geçmiş profillerin
  yeniden hesaplanmasını gerektirir. Ham veri yoksa 50 bin profil ölü veridir.
- **Her oturuma skorlama motoru sürümü yazılır.** Hangi ağırlıklarla
  hesaplandığı bilinmeden ne yeniden hesap yapılabilir ne kuruma savunulabilir.
- **Erken ve sık yayına çıkılır.** "Taşıma" diye tek ve korkutucu bir an olmaz;
  ilk haftadan itibaren sürekli yüklenir. Site duyurulmadığı sürece canlıda
  durmasının riski yoktur.

### Yük hesabı (neden en küçük VPS yetiyor)

Oyunlar tarayıcıda çalışır; bir aday 20 dakikalık oturumda sunucuya toplam 2-3
istek gönderir. Günde 500 aday ≈ dakikada 1 istek. Aday başı veri < 1 KB;
50 bin aday ≈ 50 MB. Uygulama bir avuç dosya. Yani darboğaz sunucu değil, trafik.

| # | İş | Bitti kriteri | Bağımlılık | Faz |
|---|---|---|---|---|
| A1 | Lokal ortam: Node.js (asgari 22 LTS) + SQLite; `node server.js` tek komutla ayağa kalkıyor. Sunucuda **aynı LTS ailesi** kullanılır. Windows→Linux büyük/küçük harf farkı da kapsanır | Lokalde çalışan kod sunucuda değişiklik gerektirmeden çalışıyor | — | 1 |
| A2 | Şema göç düzeni: tablolar elle değil göç dosyalarıyla oluşturulur ve değişir | Sıfırdan kurulum tek komutla yapılabiliyor; lokal ile sunucu şeması aynı | A1 | 1 |
| A3 | Ayarların koddan çıkarılması: veri tabanı yolu, alan adı, anahtarlar — hiçbiri kodda değil, ortam değişkeninden ya da depo dışındaki bir dosyadan gelir | Depoda tek bir sır yok; ortam değiştirmek dosya düzenlemekle oluyor | A1 | 1 |
| A4 | Dağıtım akışı: depo sunucuya çekilir, `node build.js` çalışır, süreç yöneticisi servisi yeniden başlatır; önde TLS'i sonlandıran bir ters vekil durur | Yükleme adımı yazılı, 5 dakikada tamamlanıyor, **geri alınabiliyor** | A2, A3 | 1 |
| A5 | **Sunucu dışına otomatik yedek:** her gece veritabanının **tutarlı** bir kopyası (yazma sırasında bozulmayan döküm) alınıp sunucu dışına indiriliyor. Sağlayıcının kendi yedeği **yeterli sayılmaz** — hesap askıya alınabilir, sağlayıcı batabilir, geri yükleme yanlış yapılabilir | Yedek dosyası sunucu dışında birikiyor; **geri yükleme bir kez denendi ve çalıştı** | A2 | 1 |
| A6 | **Kayıt ucu koruması:** hız sınırı, tuzak alan, aynı kaynaktan yığın kayıt engeli. (M9'dan farklı: M9 oyun içi davranışa bakar, bu kapının kendisini korur) | Betikle yığın sahte kayıt denemesi engelleniyor | B2 | 1 |
| A7 | SSL + alan adı: uygulama alt alan adında, `https` zorunlu. Sertifika ters vekil üzerinde **otomatik yenilenir** — elle yenileme bir kilittir, kabul edilmez | Tarayıcı uyarısı yok, `http` isteği `https`'e yönleniyor, yenileme kendiliğinden oluyor | A9 | 1 |
| A8 | **İşlem e-postası ★ kritik yolda** — giriş mekanizması e-posta olduğu için bu servis çalışmazsa kimse hesabına giremez. Sunucunun kendi postası kullanılmaz: spam'e düşer, günlük sınırı vardır. Ayrı bir işlem e-postası servisi + gönderen kimlik kayıtları (SPF/DKIM/DMARC). **Not: VPS bu sorunu çözmez** — yeni sunucu IP'sinin gönderim itibarı sıfırdır, hatta daha kötüdür | Rapor ve giriş bağlantısı gelen kutusuna düşüyor; teslim oranı izlenebiliyor | — | 1 |
| A9 | **VPS işletim yükü ← yeni, kararın bedeli.** Otomatik güvenlik yaması, güvenlik duvarı (yalnız 80/443/SSH), SSH'a şifreyle giriş kapalı, süreç yöneticisiyle çökme sonrası otomatik kalkış, disk ve bellek izleme + uyarı | Sunucu yeniden başlatıldığında uygulama kendiliğinden ayağa kalkıyor; yama akışı yazılı; disk dolmadan uyarı geliyor | A4 | 1 |

---

## B — Backend & veri

Mimari kısıt: ön yüz statik kalır, sunucu yalnızca sayı alır ve sayı döndürür.

**Not:** B1–B4 ve B6 Faz 1'in içindedir. Havuz kurmak veri tabanı ister; ürünün
Faz 1'deki asıl çıktısı zaten havuzun kendisidir. Yalnızca B5 (norm) Faz 2'ye kalır.

| # | İş | Bitti kriteri | Bağımlılık | Faz |
|---|---|---|---|---|
| B1 ✅ | **(7 Ağu 2026 — aday tarafı bitti; kurum ve davet C dalında)** Veri modeli: aday, oturum, ham metrik, hesaplanmış rapor, rıza kaydı, kurum, davet. **Havuz adayı ile kurum adayı aynı kayıtta ama farklı rıza bayrağıyla durur.** Kimlik anahtarı değişmeyen iç ID; e-posta ve telefon değiştirilebilir alanlardır | Şema dokümante, göç betiği var, rıza durumları ayrık, hiçbir yabancı anahtar e-postaya bağlı değil | — | 1 |
| B10 | **Aday durumu / tazelik:** aday "hâlâ arıyor mu" bilgisi tutulur ve güncellenebilir. Havuzun satılabilir ölçüsü toplam kayıt değil, **seçilen dikeyde son 3 ayda aktif aday** | Durum alanı var, aday kendi durumunu değiştirebiliyor, "aktif aday" sorgusu çalışıyor | B1 | 1 |
| B9 | **Mükerrer aday tespiti:** oyun sonrası formdaki isim / telefon / şehir / eğitim alanlarından dereceli eşleştirme. Aynı telefon = güçlü, isim+şehir+eğitim = orta, yalnız isim = zayıf. **Kayıt asla engellenmez, yalnızca işaretlenir** (iki gerçek kişiyi birleştirmek geri dönülmezdir). Güçlü eşleşme satılabilir aday sayımından düşülür | Şüpheli çiftler listeleniyor; "aktif aday" sayısı mükerrerlerden arındırılmış üretiliyor | B1 | 1 |
| B2 | API: oturumu kaydet, raporu getir. **Faz 1'de sunucu skorlamaz** — 30 ham sayı + motor sürümü olduğu gibi yazılır. (Node kararından sonra sunucu skorlayabilir hale geldi: motor `server/motor.js` ile `src/`ten yükleniyor. Faz 1'de yine de ön yüz hesaplar; sunucu tarafı B8 toplu yeniden skorlama için duruyor) | Uç noktalar çalışıyor; canlı akışta skorlama ön yüzde | B1 | 1 |
| B3 | Aday hesabı: **şifresiz, sihirli bağlantıyla giriş.** İki aşamalı kayıt (önce e-posta, oyun sonrası kalan alanlar). Doğrulanmış/doğrulanmamış katman ayrımı. Profilin taşınabilirliği; tekrar oynatma 6–12 ay sonra | Kayıt–oyna–rapor–geri dön akışı uçtan uca çalışıyor; şifre alanı hiçbir yerde yok; doğrulanmamış kayıtlar aktif havuz sayımına girmiyor | B2, A8 | 1 |
| B4 | Rapor doğrulama: kod girilince raporun gerçekliği teyit ediliyor | Halka açık doğrulama sayfası çalışıyor | B2, R2 | 1 |
| B6 | KVKK: saklama süresi, silme hakkı, veri dışa aktarma, **adayın tam verisine erişim talebi**. Silme = ölçümün anonim tabloya kopyalanıp kimlik kaydının tümüyle silinmesi (bağ koparılır, isim boşaltılmaz) | Kullanıcı verisini silebiliyor, indirebiliyor ve tam profilini talep edebiliyor; silme sonrası anonim kayıttan kişiye geri dönülemediği testle gösterildi | B1, S2 | 1 |
| B7 | Paylaşımlı hosting performansı: önbellek, sorgu maliyeti, diğer sitelere etki | Yük testi geçildi, sayfa başı sunucu maliyeti ölçüldü | B2 | 1 |
| B8 | **Toplu yeniden skorlama betiği:** ağırlıklar değiştiğinde tüm geçmiş oturumlar ham metriklerden yeniden hesaplanır. Canlı trafikten bağımsız, gece çalışır | 50 bin kayıtlık sentetik veri üzerinde yeniden hesap tamamlanıyor; eski ve yeni sürüm yan yana saklanıyor | B1, M7 | 1 |
| B5 | Norm havuzu: anonim metrik biriktirme, yüzdelik hesabı. **Aday raporunda görünmez, yalnızca kurum tarafında** | Yeterli örneklem sonrası kurum tarafı yüzdeliğe geçebiliyor | B2 | 2 |

---

## P — Pilot & kanıt

Faz 1 ile **paralel ve sessiz** yürür. Amaç gelir değil.

Neden gerekli: 50 bin test *erişim* kanıtıdır, *ölçüm* kanıtı değildir. Kimin
alındığı, kimin tuttuğu, kimin 3 ayda ayrıldığı bilgisi yalnızca kurum
kullanımından çıkar. Bu veri toplanmaya bugün başlamazsa Faz 2'de elimizde
sadece kalabalık olur, kanıt olmaz.

İkinci neden: adaya "sana teklif gelecek" dedik. 6 ay hiç teklif gelmezse havuz
soğur ve ağızdan ağıza etki tersine döner. Pilot, ilk gerçek görüşmeleri erken
üretir — hikâye hikâye olmaktan çıkar.

| # | İş | Bitti kriteri | Bağımlılık |
|---|---|---|---|
| P1 | Pilot mutabakatı: tek bir gerçek pozisyon, ücretsiz, yazılı kapsam ve veri kullanım izni | Karşı taraf onayladı, KVKK tarafı temiz | S2 |
| P2 | Elle raporlama akışı: kurum paneli beklemeden, adaylar test edilip kuruma rapor elle iletiliyor | Panel olmadan uçtan uca bir pilot dönebiliyor | R5 |
| P3 | Sonuç verisi protokolü: hangi aday hangi aşamada elendi, kim alındı, 3./6. ayda ne oldu | Sonuç alanları tanımlı, kurumdan düzenli geri bildirim akıyor | P1 |
| P4 | İlk vaka çalışması taslağı: süre kısaldı mı, hangi aday erken elendi, hangisi kurtarıldı | Yayımlanabilir taslak var (kurum onayı ayrı) | P3 |

---

## C — Kurumsal panel — Faz 2

| # | İş | Bitti kriteri | Bağımlılık |
|---|---|---|---|
| C1 ◐ | **(8 Ağu 2026 — kurum hesabı ve ayrı kimlik bitti; aday daveti yok)** Kurum hesabı ve aday daveti (link üretme, takip) | Kurum davet gönderip sonucu görebiliyor | B3 |
| C2 ✅ | **(9 Ağu 2026 — GOREVLER 14-16)** Aday listesi, filtreleme, **iki taraflı görünüm** ("dikkat" / "atlamayın"), yan yana karşılaştırma | Çok adaylı görünüm çalışıyor; tek skorla sıralama tek görünüm değil | C1, R5 |
| C3 ✅ | **(9 Ağu 2026 — GOREVLER 17)** Rol profili tanımlama: kurum kendi ideal profilini kurabiliyor | Özel rol profilleri uyum hesabına giriyor | C2 |
| C4 | Ekip uyum görünümü: mevcut ekibin profil dağılımı, eksik roller | Ekip görünümü çalışıyor | C3 |
| C5 | Dışa aktarım (CSV, PDF) | Kurum verisini indirebiliyor | C2 |
| C6 | Faturalama | Ödeme akışı çalışıyor | D4 |

---

## L — Güvenilirlik & satış

| # | İş | Bitti kriteri | Bağımlılık |
|---|---|---|---|
| L1 | Demo hesabı ve örnek rapor | Kurum kayıt olmadan ürünü görebiliyor | C2 |
| L2 | Satış sayfası / sunum | Tek sayfada değer önerisi, yöntem, fiyat | R4, L1 |
| L3 | **Diklik çalışması:** ölçümümüz CV'nin zaten söylediğini mi tekrar ediyor? Havuzda okul/şirket verisi tutmadığımız için kanıt **pilottan** gelir: kurumun kendi CV elemesiyle bizim sıralamamız karşılaştırılır. İkisi ayrışıyorsa diklik gösterilmiş olur — ve bu, korelasyon tablosundan çok daha ikna edici bir kanıttır | Pilot verisiyle karşılaştırma raporu var; ölçümün CV elemesinden farklı bir sıralama ürettiği gösterildi | P3 |
| L4 | Geçerlilik çalışması: M12'nin büyük ölçekli hali. Yeterli örneklemle korelasyon ölçülür; bu aşamada gerekirse HEXACO-PI-R lisanslanır | Korelasyon raporu yayında; iddialar veriyle destekli; uzman onayı alınmış | B5, M12 |
| L5 | Pilot kurumlar | En az üç kurum gerçek adayla kullandı, geri bildirim toplandı | L1, P4 |
| L6 | Vaka çalışması | Bir pilotun sonucu yayımlanabilir hâle geldi | L5 |

---

## Cevaplanmış kararlar

| # | Karar | Cevap |
|---|---|---|
| D1 | Ürün yönü: araç mı, pazar yeri mi? | **Önce pazar yeri (havuz), sonra araç.** Üç dal da yapılacak ama sıra: havuz → kuruma test hizmeti → kurumsal yazılım |
| D2 | Aday ne zaman kayıt olur? | **İkiye bölündü:** oyunlardan önce yalnızca e-posta; isim/eğitim/iş/şehir oyunlardan sonra, rapor gösterilmeden hemen önce |
| — | Adayın hesabı olacak mı? | **Evet ama şifresiz.** Sihirli bağlantıyla giriş; e-postadaki rapor bağlantısı aynı zamanda giriş anahtarı |
| — | Sunucu modeli? | **Türkiye'de VPS + Node.js + SQLite** (7 Ağu 2026'da değişti; önceki karar paylaşımlı cPanel + PHP idi). Gerekçe: skorlama motoru tarayıcıda ve sunucuda **aynı dosya** olsun. Bedeli — işletim yükü operatöre geçiyor — A9 olarak yazıldı |
| D9 | Rol listesi hangi roller? | **14 fonksiyon ailesinden oluşan tek sözlük** — aday seçimi, rapor ve kurumsal sorgu aynı listeyi kullanır. Bkz. "Rol aileleri sözlüğü" bölümü |
| — | Motor mu önce, oyunlar mı? | **Motor.** Mekanik M'e ait, cila G'ye. Metrik sözleşmesi sayesinde motor sentetik veriyle test edilir; oyun gerekmez |
| — | Ölçüt aracı hangisi? | **IPIP-HEXACO** (kamu malı, ticari kullanım serbest). HEXACO-PI-R telifli ve personel seçiminde ücretli — Faz 1'de kullanılmaz |
| — | Psikometri iş bölümü? | **Teoriyi ve hesabı biz üretiriz, uzmanlar denetler ve kalibrasyonda destek verir.** Onlardan iş yükü istenmez |
| — | Formda CV bilgisi toplanacak mı? | **Hayır.** Okul adı, şirket adı, iş geçmişi, yetenek matrisi sorulmaz — ürünü İK/CV motoruna çevirir ve prestij vekilini geri sokar. Yalnızca eğitim *seviyesi* alınır |
| D3 | Tekrar oynama serbest mi? | **6–12 ay sonra, farklı oyunlarla, aynı metriklerle.** Serbest tekrar yok |
| D6 | Kurumun adayı havuza girer mi? | **Adayın kendi rızasıyla evet, kurumun izniyle hayır** |
| D7 | Adaya negatif söylenir mi? | **Varsayılan rapor sadece pozitif.** Bedel dili kurum tarafında. Aday talep ederse tam verisine erişir |
| — | Veri nerede barınacak? | **Türkiye.** GoDaddy (ABD) kullanılmayacak; KVKK'da yurt dışı aktarımın hukuki yükü taşınmaya değmez. Sağlayıcı seçimi D10'da açık |
| — | Geliştirme nerede yapılacak? | **Lokalde.** Sunucuya erken ve sık yüklenir; "taşıma" diye tek bir an olmaz |

---

## ◆ D — Açık kararlar

Bunlar kod değil, cevap.

| # | Karar | Neyi kilitliyor | Ne zaman gerekir |
|---|---|---|---|
| D4 | **Kurumsal fiyat modeli:** aday başı mı, pozisyon başı mı, abonelik mi, tasarrufun yüzdesi mi | C6, L2, satış anlatısı | Faz 2 başlangıcı |
| D5 | **Dikey ve dil kapsamı:** ilk kovan nereye kurulacak (yazılım/teknoloji mi, sigorta/finans mı), hangi dillerde | S6, lansman kanalları, R1 rol listesi | S1 yayına girmeden |
| D8 | **Test uzunluğu ve oyun sayısı:** altı oyun kalıyor mu, toplam süre kaç dakika, tek oturumda mı bölünebilir mi | G bölümünün tamamı, terk oranı | M bitince |
| D10 | **Barındırıcı seçimi:** Türkiye'de hangi VPS sağlayıcısı | A1, A7, A9, B1 | Faz 1 canlıya çıkmadan |

### D10 hakkında — durum tespiti ve verilen karar

**Karar: aday verisi Türkiye'de barınacak. GoDaddy kullanılmayacak.**
Açık kalan yalnızca hangi sağlayıcı olduğu.

Gerekçe: mevcut GoDaddy paketinin sunucusu **ABD'de**. KVKK bugüne kadar
**hiçbir ülke için yeterlilik kararı vermemiş** (ABD dahil). Yani ABD'deki bir
sunucuya aday verisi yazmak her kayıtta yurt dışına aktarım demek ve bir hukuki
dayanak gerektiriyor: Kurul'un standart sözleşme metni imzalanır ve **5 iş günü
içinde** Kurum'a bildirilir. Bildirim ihlali 2026'da en sık ceza sebebi.

Pratik sorun: o metni karşı taraf da imzalamalı. GoDaddy'nin bir hosting
müşterisi için Türkiye'ye özel bir sözleşme imzalaması gerçekçi değil. Açık rıza
yolu ise mevzuatta **arızi** aktarımlar için kurgulanmış; sistematik ve sürekli
aktarım için zayıf zemin. Türkiye'de barınmak sorunu kökünden siler — sözleşme
yok, bildirim yok, denetim yükü yok.

Karar **geliştirmeyi bloke etmiyor** — lokalde gerçek aday verisi yokken sorun
yok. Sağlayıcı, ilk gerçek aday kaydolmadan seçilir. Faz 1 canlıya çıkmadan bir
KVKK danışmanına danışılacak.

Kaynaklar: [KVKK — Yurt Dışına Aktarım](https://www.kvkk.gov.tr/Icerik/2053/Yurtdisina-Aktarim) ·
[KVKK Rehberi No: 48](https://www.kvkk.gov.tr/Icerik/8142/Kisisel-Verilerin-Yurt-Disina-Aktarilmasi-Rehberi)

**Not:** mevcut 7-8 sitede iletişim formu vb. varsa onlar da aynı durumda.
Şimdilik kapsam dışı, ama bir gün bakılacak.

### Reddedilen fikirler

| Fikir | Neden reddedildi |
|---|---|
| Mevcut 7-8 WordPress sitesini özel kodla yeniden yazıp yer/CPU açmak | Olmayan bir sorunu çözüyor (kotanın ~%20'si kullanımda, bizim ihtiyacımız 10 dosya), haftalar yer, ve içerik düzenlenebilirliğini kaybettirdiği için geriye gidiş olur. Sunucu ilerlemenin önünde durmuyor |
| Dışarıda ücretsiz veri tabanı katmanı (Supabase, Neon vb.) | Her isteğe ağ gecikmesi ekler; ücretsiz planlar hareketsizlikte uykuya alınır ve koşulları değişir; ve zaten yurt dışı aktarım sorununu çözmez, üstüne bir taraf daha ekler |
| Uygulamayı boş bir WordPress temasının içine koymak | WP'nin tek faydası içerik düzenlenebilirliği; bizim yöneteceğimiz içerik yok. Karşılığında dosya kotası, CPU ve saldırı yüzeyi geliyor |
| VPS kiralamak | Tek gerçek ödülü (skorlama motorunun tarayıcı ve sunucuda aynı dosya olması) Faz 1'de zaten kullanılmıyor, çünkü sunucu skorlamıyor. Karşılığında güvenlik yamaları, güvenlik duvarı, izleme, SSL yenileme kalıcı olarak operatöre geçiyor. Sunucu kodu 3-4 dosyada tutulduğu için ileride gerekirse geçiş bir günlük iş |
| E-posta sorununu VPS ile çözmek | Teslimat sorunu barındırma türüyle ilgili değil. Yeni VPS IP'sinin gönderim itibarı sıfırdır, bulut IP blokları kara listelerde baştan işaretlidir, posta portu genelde kapalıdır. Çözüm her iki durumda da aynı: işlem e-postası servisi (A8) |
| Klasik üyelik akışı (şifre + doğrulama ekranı) | Faz 1'in tek hedefi havuz hacmi; her ek alan bir kaçış sebebi. Şifresiz sihirli bağlantı aynı işi yapıyor, üstelik doğrulamayı ödülün içine gömüyor |
| "ID + isim" ya da "ID + telefon" ile giriş | Bunların hiçbiri gizli değil; ID paylaşım kartında bile görünebilir. Kimlik tarif eder, ispatlamaz — giriş yalnızca kişinin kontrol ettiği bir kanaldan yapılır |
| ID'yi kullanıcıya "bunu kaybetme" diye vermek | Kullanıcının seçmediği ve kesinlikle kaybedeceği bir şifre yaratır. Giriş bağlantısı zaten posta kutusunda; ek anahtarın güvenlik faydası yok |
| SMS ile doğrulama / kurtarma | Mesaj başına ücretli. Faz 1'de gelir yok, maliyet çıkarılmaz. Karşıladığı senaryo (posta kutusuna erişimi tamamen gitmiş aday) nadir ve elle çözülebilir |
| Mükerrer kaydı kayıt anında engellemek | Yanlış eşleşme iki gerçek kişiyi tek kayda çakar ve geri dönülmez. Ayrıca sürtünme yaratır. Doğrusu: engelleme, sayarken tespit et |
| Alan eşleşmesine bakarak otomatik birleştirme | Aynı telefonu yazan herkes başkasının profiline erişebilirdi — veri hırsızlığı kapısı. Alan eşleşmesi *işaret*tir, *yetki* değildir. Birleştirme Faz 2'ye kalır ve ancak her iki posta kutusunu kontrol eden kişinin onayıyla yapılır |
| Silme talebinde ismi boşaltıp kaydı tutmak | KVKK'da bu takma adlaştırmadır, hâlâ kişisel veridir ve silme talebi kapsamındadır. Bağ koparılmadan norm havuzu korunamaz |

---

## Rol aileleri sözlüğü (D9 — cevaplandı)

**Tek sözlük, üç kullanım.** Bu liste aynı anda üç yerde kullanılır ve üçünde de
**birebir aynı** olmak zorundadır:

1. Adayın "hangi rolü arıyorum" seçimi (oyun sonrası form)
2. Raporun "senin örüntün şu rollere yakın" anlatısı (R1)
3. Kurumun havuzu sorgulaması (C2, C3)

Farklı listeler kurulursa birbirine çevrilemeyen üç sözlük doğar ve her
eşleştirmede kayıp verilir.

### Neden fonksiyon, neden sektör değil

Karakter uyumu sektöre değil **role** bağlanır. Titiz ve doğrulama eğilimli bir
kişi kalite rolüne uyar — bankada da uyar oyun stüdyosunda da. Bu yüzden asıl
eksen fonksiyondur; sektör ikincil ve isteğe bağlı bir filtredir.

### Liste

| Kod | Türkçe | English |
|---|---|---|
| `dev` | Yazılım & Geliştirme | Software & Engineering |
| `infra` | Sistem & Altyapı | IT & Infrastructure |
| `data` | Veri & Analiz | Data & Analytics |
| `product` | Ürün & Proje Yönetimi | Product & Project Management |
| `design` | Tasarım & Yaratıcı İşler | Design & Creative |
| `sales` | Satış & İş Geliştirme | Sales & Business Development |
| `marketing` | Pazarlama & İletişim | Marketing & Communications |
| `support` | Müşteri İlişkileri & Destek | Customer Success & Support |
| `finance` | Finans & Muhasebe | Finance & Accounting |
| `people` | İnsan Kaynakları | People & HR |
| `ops` | Operasyon & Tedarik Zinciri | Operations & Supply Chain |
| `legal` | Hukuk & Uyum | Legal & Compliance |
| `quality` | Kalite & Süreç | Quality & Process |
| `training` | Eğitim & Danışmanlık | Training & Consulting |

14 aile. Liste kasten kısa: uzun listeler karar yorgunluğu yaratır ve veriyi
tutarsızlaştırır.

### Kurallar

- **Kıdem bu listede yoktur.** "Yönetici / lider" bir fonksiyon değil bir
  seviyedir; ayrı bir eksen olarak ele alınır. Aynı sebeple "Genel Yönetim"
  listede yok.
- **Sözlük sürümlenir ve yalnızca eklenerek büyür.** Bir aile silinir ya da
  adı değişirse eski kayıtlar çözümlenemez hale gelir. Değişiklik gerekirse
  yeni kod eklenir, eskisi "kullanımdan kalktı" diye işaretlenir ama silinmez.
- **Rapor uzak rolleri söylemez.** D7 gereği aday raporu yalnızca pozitiftir:
  "yakın olduğun roller" yazılır, "uzak olduğun roller" yazılmaz.
- **Uyuşmazlık bir içgörüdür, bir kusur değildir.** Adayın aradığı rol ile
  örünttüsünün yakın olduğu rol farklıysa, rapor bunu *ek öneri* dilinde
  söyler ("bunları da düşünebilirsin"), asla yetersizlik dilinde değil.
  Kurum tarafında ise bu bilgi doğrudan değerlidir: "bu kişi aslında şu role
  daha uygun görünüyor."
- **Metrikten rol ailesine eşleme bu listenin işi değildir.** Hangi metrik
  örüntüsünün hangi aileye yakın sayılacağı ayrı bir görevdir (R1 + M).
  Bu bölüm yalnızca ortak kelimeleri sabitler.

### Sektör listesi (ikincil, isteğe bağlı)

Bankacılık & Finans · Bilişim & Teknoloji · Perakende & E-ticaret ·
Üretim & Sanayi · Sağlık · Eğitim · Lojistik & Ulaştırma · İnşaat & Gayrimenkul ·
Turizm & Hizmet · Medya & Eğlence · Enerji · Kamu & STK · Danışmanlık · Diğer

Aynı sürümleme kuralı burada da geçerlidir.

---

## Kritik yol

En kısa "canlı havuz" yolu (Faz 1):

```
M1 → M2 → M3 → M4 → M5 → M7 → ◆M12 → G0 → G1…G6 → R1 → R2
                                              ↓
              A1 → A2 → A3 → B1 → B2 → A5 → A9 → A6 → A8 → B3 → A7 → S2 → S6 → S1
```

A hattı (altyapı) M ve G'den bağımsızdır, paralel yürüyebilir. Dört kilit:

- **A5 (yedek)** kurulmadan gerçek aday verisi toplanmaz.
- **A7 (SSL)** açılmadan kayıt formu yayına çıkmaz.
- **A8 (işlem e-postası)** çalışmadan B3 çalışmaz — giriş mekanizması e-posta.
- **A9 (VPS işletim yükü)** kurulmadan A7 anlamlı değil — otomatik yenilenmeyen
  sertifika bir gün sessizce ölür.

Faz 2'ye geçiş:

```
(havuz eşiği) + P4 → R5 → B5 → C1 → C2 → L1 → L2
```

Bu hat tıkanırsa proje tıkanır; gerisi zenginleştirmedir. Özellikle **R2
(paylaşım kartı)** kritik yoldadır — reklam bütçesi olmadığı için havuzu
büyüten tek mekanizma odur.

---

## Sonraki görev

> **⚑ 7 Ağustos 2026 — sıra değişti.** Hedef artık **lokalde uçtan uca çalışan,
> yatırımcıya gösterilebilir bir sistem.** İş listesi bu dosyada değil,
> **[GOREVLER.md](GOREVLER.md)** içinde — 19 görev, sırayla, her biri onayla.
> Orada iki karar da yazılı: çalışma ortamı **Node.js + SQLite** oldu (PHP ve
> paylaşımlı hosting kararı, VPS hedefi nedeniyle değişti) ve CV kapsamı
> **değişmedi**. Aşağıdaki M3 notu geçerliliğini koruyor ama sırası ertelendi.

> **9 Ağustos 2026 (üçüncü oturum):** **GOREVLER.md'nin on dokuz görevi bitti.**
> Lokal demo patikası kapandı: aday oynuyor, sunucu skorluyor, kurum havuzu
> filtreliyor / karşılaştırıyor / sıralıyor, rıza geri çekilince her yerden
> düşüyor. 2715 kontrol, on dört adım. Belgeler artık kendi kendini denetliyor
> (`belge-test.js`) — bu oturumda README'de "29 sayı", ROADMAP'te "sunucu
> skorlama yapmaz" gibi altı ayrı eskimiş iddia bulundu ve düzeltildi.
> **Sıra ROADMAP'te: ◆M12 (doğrulama, en büyük açık), A dalı (canlıya çıkış),
> KVKK metinleri, sonra G (oyun cilası).**

> **9 Ağustos 2026 (ikinci oturum):** GOREVLER görev 17-18 bitti; **C3 kapandı.**
> Kurum bir pozisyon profili tanımlıyor (rol filtresi + en fazla dört boyut
> tercihi) ve havuz o profile göre **gerekçeli, kademeli** sıralanıyor. Sıralama
> bilerek bir karar üretmiyor: gerekçesiz sıra yok, tercihsiz sıralama yok,
> eşikten küçük fark sıra sayılmıyor, zayıf ölçüm aşağı itilmiyor işaretleniyor.
> Ayrıca boş veritabanından KVKK silmesine kadar tüm hattı süren
> `uctan-uca-test.js` ve `docs/demo-senaryosu.md` eklendi. Kalan: GOREVLER 19
> (belgeler). C4 (ekip uyumu) ve C5 (dışa aktarım) hâlâ açık.

> **9 Ağustos 2026:** GOREVLER.md'de görev 1-16 bitti; **C2 kapandı.** Kurum
> paneli havuzu filtreliyor (şehir, eğitim, durum, rol, sektör, boyut bantları),
> 2–5 adayı yan yana koyuyor ve kalıcı bir kısa liste tutuyor. Karşılaştırma
> bilerek **sıralama üretmiyor** — toplam puan ve kazanan yok, eşikten küçük
> farklar "anlamlı fark yok" diye gösteriliyor. C1 yarım: kurum hesabı ve ayrı
> kimlik var, **aday daveti yok** (havuz rızası üzerinden çalışıyor). Sırada
> GOREVLER görev 17 → C3'ün lokal karşılığı.

> **8 Ağustos 2026:** GOREVLER.md'de görev 1-7 bitti. **M4 ve M5 kapandı**
> (33 metrik; hiçbir boyut tek oyuna %80'den fazla bağlı değil; hıza duyarlı
> metrik yok). Sistem lokalde uçtan uca çalışıyor: kayıt, oyun, gerçek
> veritabanı, rapor, şifresiz giriş. Sırada **M6 (simülasyon bataryası)**.

**M3 — paradigma haritalaması.** Altı oyunun her birini, varsa karşılık geldiği
yerleşik davranışsal paradigmaya bağlamak (ör. `nabiz` ↔ BART ailesi).
Karşılığı olmayan oyunları işaretlemek — L4'te en çok kanıt gerektirecek yerler
onlar.

**Uzman incelemesi tamam (7 Ağustos 2026).** Sözlük olumlu görüş aldı, M1 kapandı
ve **M4 artık bloke değil.** İkinci inceleme M12 verisiyle yapılacak. Yani M dalı
baştan sona açık: M3 → M4 → M5 → M6 → M7 → M8 → ◆M12.

M4 için M2'den devreden iş listesi:
1. X ve O için ikinci kaynak (şu an %87–88 tek oyuna bağlılar)
2. H için **farklı mekanik türünden** kaynak (sayı değil, çeşitlilik sorunu)
3. M6'da C'nin dağılımı izlenecek; dar çıkarsa ikincil C ağırlıkları düşürülecek

Ondan önce konuşulacaklar (kod değil, tartışma): **veri modeli (B1'in şekli)**,
test uzunluğu / oyun sayısı (D8), rol listesi (D9), diklik kanıtının nasıl
ölçüleceği (L3).

Barındırıcı seçilince yapılacak: lokal ortamın Node sürümünü sunucudakiyle
aynı LTS ailesine sabitlemek (A1).
