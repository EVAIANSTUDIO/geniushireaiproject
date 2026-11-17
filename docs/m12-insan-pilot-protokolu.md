# M12 / GeniusHire — Kontrollü İnsan Pilotu ve Ön Kayıt Taslağı
**Sürüm:** mvp3-ux-feasibility-2026-11-1
**Tarih:** 17 Kasım 2026  
**Statü:** Çalışma taslağı; **henüz ön kayıt gönderilmedi** ve gerçek gönüllü verisi toplanmadı.

## Bilimsel onay zinciri — kayıt

Proje sahibi 17 Kasım 2026'da **klinik psikoloğun bilimsel geçerlilik
çalışmasının ilk aşamasına onay verdiğini bildirdi**. Bunu uzman
incelemesinde olumlu bir adım olarak kabul ediyoruz; fakat onayın
yazılı belgesi, kapsamı, uzman sorumluluğu ve hangi sürüme ait
olduğu bu repoda henüz doğrulanmış değildir. Bu bildirim, üç yeni
oyunun HEXACO ölçtüğünü, güvenilir olduğunu, kişinin işe uygun
olduğunu veya aday raporunun klinik olarak doğrulandığını **kanıtlamaz**.

Onay dokümanı geldiğinde `docs/uzman-onay-izi.md` kayıt formuna
kapsam/sürüm/tarih/olay referansı eklenir. Onay uzman adına
imza atılmış gibi düzenlenemez.

## Çalışmanın iki ayrı amacı

1. **M12-UX / ilk insan kullanımı:** Üç oyunu bağımsız kullanıcının
   anlayıp tamamlayabilmesi, yönlendirme gereksinimi, tutarlı
   kayıt, renk/cihaz/erişilebilirlik engelleri. **Psikometrik
   geçerlilik veya iş performansı ölçülmez.**
2. **M12-PSY / ayrı araştırma:** Oyun olayları ile önceden tanımlanmış
   psikolojik yapıların ilişkisini, kriter/geçerlilik/güvenirlik
   kanıtlarıyla ve uygun referans ölçeklerle test etmek. Bu aşama
   için **ayrı protokol, örneklem/power hesabı, etik/hukuki değerlendirme
   ve ön kayıt** gereklidir; henüz kodlanmış değildir.

## İlk 10 kişi — kontrollü kullanılabilirlik denemesi (M12-UX)

**Hedef:** 10 gönüllü yetişkin (18+), farklı cihaz deneyimi ve
mümkünse farklı erişilebilirlik ihtiyaçları; yüksek çeşitliliği
amaçlayan kolayda örneklem, psikometrik çıkarım için yetersizdir.

**Tek oturum:** Araştırmacı örnek çalışma kodunu başlatır; altı
olası üç oyun permütasyonu arasında sıra dengeler. Katılımcı
Paket Merkezi, Birlik Atölyesi, Keşif Serası'nı rehberlik almadan
ilk kez denemeye çalışır. Oyun başına üç bölüm. Her oyundan sonra:
- hedefin anlaşılması (1–5),
- kontrollerin kolaylığı (1–5),
- eğlenceli bulunması (1–5),
- ilk anlamlı hamlenin yardımsız yapılması (evet/hayır),
- moderatörden istenen/yapılan ipucu sayısı (0–20),
- tamamlandı mı (oyun motoru kaydı) / tamamlanamadıysa önceden
  tanımlı nedeni (anlaşılmaz, kontrol, teknik, yorgunluk, diğer).

**Oyunu bitirememeyi yok sayma:** Tamamlanamayan oyun da açık
`completed=false` ve `reason` ile kaydedilir, uydurma eylem
skoru oluşturulmaz. Oyun motoru tamamlama kaydını yeniden
oynatıp doğrular; JSON yine **istemci tarafından değiştirilebilir**,
dolayısıyla denetlenmiş sunucu kanıtı sayılmaz.

**Sıra etkisi:** Altı benzersiz sıra hazır. 10 kişide tam eşit
dağılım mümkün değildir; en fazla 2 kişi/sıra olacak şekilde
dengeli dağıtım hedeflenir ve sıra `orderIndex` raporda korunur.
Bu ilk 10 kişilik testin amacı istatistiksel nedensellik değil
tasarım kusurlarını erkenden bulmaktır.

### Önceden belirtilen iç UX karar eşikleri

- En az 10 tamamlanmış UX formu; ayrıca tüm üç oyun için
  **tamamlama oranı ≥ %80**, **yardımsız ilk hamle ≥ %80**.
- Her oyunun hedef açıklığı ve kolaylık yanıtlarının **medyanı ≥ 4/5**.
- Teknik nedenli terkler ayrıca sayılır; ciddi veri kaybı,
  kilitlenme, kişisel veri sızıntısı veya erişilemez oyun kontrolü
  varsa yüzdelerden bağımsız olarak durdurup düzeltme yapılır.
- Eşikler yalnızca **ikinci UX denemesine ilerleme iç kontrolüdür**;
  10 kişilik kolayda örneklemden popülasyon/kişilik geçerliliği
  çıkarılmaz. Eğlence derecesi önce olgusal olarak raporlanır,
  ayrı go/no-go eşiği değildir.

## 50–100 gönüllü: ayrı karar kapısı

Önce ilk 10 kişinin kullanımı/teknik sorunları ve veri koruma
kontrolleri değerlendirilecek. Sonra danışman onayıyla 50–100
gönüllülük daha geniş teknik/kullanılabilirlik keşfi için
düşünülebilir. Bu sayı **M12 psikometrik korelasyon, faktör
analizi, geçerlilik veya cinsiyete/yaşa göre değişmezlik için
yeterli örneklem olduğu anlamına gelmez**. Uzmanların güç analizi
ve ön kaydı belirlemesi şarttır.

## M12-PSY için ön kayıt kalemleri (henüz yürütülmedi)

1. **Hedef yapı ve hipotez:** Hangi oyundaki hangi olay örüntüsünün
   hangi HEXACO boyut/alt boyutuyla neden ilişkileneceği; gözlemin
   salt görev başarısı, motor beceri, renk bilgisi, oyun tecrübesi,
   dikkat, eğitim veya cihazdan nasıl ayrılacağı.
2. **Ölçüm kapsamı:** Üç görevden altı boyut/33 metrik elde edilmiş
   gibi raporlamak yasaktır. Ölçülen yapılar, görev/işlem başına
   fırsat sayısı, minimum kanıt, örneklem dışı bırakma gerekçesi ve
   skor baskılama eşiği araştırmadan önce tanımlanır.
3. **Karşılaştırma ölçeği:** IPIP havuzu kamu malıdır ancak
   **IPIP–HEXACO ile HEXACO-PI-R birbirinin yerine geçmez**.
   Kullanılacak ölçeğin özgün sürümü, Türkçe uyarlaması, izinleri
   ve hedef popülasyonda güvenirlik kanıtı uzmanlarca seçilecek.
   Bu sürümde kişilik ölçeği formu uygulanmaz.
4. **Tasarım:** Test–tekrar aralığı, referans uygulama sırası,
   öğrenme/alışma etkisi, soru sırası, yaş/cihaz/eğitim ve okuma
   hızı gibi karıştırıcılar, hedef N/güç hesabı ve eksik veri
   stratejisi önceden kaydedilir.
5. **Analiz:** Önceden tanımlı yakınsak/ayrışan ilişkiler,
   güven aralıkları, çoklu test düzeltmesi, iç tutarlılık/
   kararlılık ve uygun olduğunda ölçüm değişmezliği. Veri
   incelendikten sonra açıklanan hipotezler keşifseldir;
   norm ve iş uygunluğu eşiği oluşturulmaz.
6. **Kör/etik süreç:** Araştırmacı tasarım etkileri, kolaylaştırıcı
   ipuçları, özel nitelikli veri ihtimali, istihdam kararından
   ayırma, geri çekme ve etkilerin bildirimi değerlendirilir.
   Psikolojik/klinik tanı iddiası yoktur.

## KVKK ve veri saklama kapısı

- **Bu sürüm kişisel veri sunucuya yüklemez.** Ham oyun olayları
  bellekte, çalışma yanıtları yalnız sekme depolamasında.
  Çalışma özeti indirilirse `UX-...` rastgele oturum kodu,
  sayısal yanıtlar, cihaz sınıfı, oyun sırası ve olgusal
  oyun tamamlanma bilgisi içerir. Serbest metin, e-posta,
  isim, IP ve ham eylem dizisi yoktur.
- `UX-...` kodu araştırmacı tarafından kişiyle eşleştirilirse
  veri **takma adlı (pseudonymous) kişisel veri** niteliği
  taşıyabilir. Tam anonim kabul edilmemelidir. Dosyayı teslim
  alma, biriktirme, araştırmacıya gönderme ve muhafaza etme
  için somut veri sorumlusu, hukuki sebep ve aydınlatma gerekir.
- 18 yaş üstü ve gönüllülük kutuları **hukuki onam yerine geçmez**.
  Gerçek kişiyle çalışma başlamadan onaylı kurum-özel KVKK
  aydınlatma metni ve gerekli olduğunda ayrı açık rıza mekanizması
  hukuk danışmanıyla tamamlanmalıdır. Aydınlatma tek bir
  "her şeyi kabul ediyorum" seçeneğine dönüştürülmez.
- Elde edilen veri dosyaları **GitHub'a, herkese açık Drive
  klasörlerine, CI testlerine veya hata günlüklerine koyulmaz**.
  Erişim, ayrı şifreli ortam, saklama/silme süresi, yetkili kişi
  ve ihlal prosedürü kararlaştırılmalıdır.
- `node ops/analyze-ux.mjs /PRIVATE/ux/*.json` çalışma dosyalarını
  yalnız yerel olarak okur; tekil oturum kodları yerine
  toplu sayılar, medyanlar ve iç UX eşik sonucunu basar.
- Bu operasyonel/hukuki kapı kapanana kadar **gerçek gönüllü
  dosyalarını toplamaya başlamıyoruz**.

## Çalıştırma

```sh
node build.js
node server.js
# Tarayıcı: http://127.0.0.1:8787/pilot/study.html
# Bütün regresyon: node test.js
```

İnternet üzerinde aktif URL, gerçek oyuncu kaydı ve onaylı
araştırma veri havuzu **henüz yok**.

## Kaynak çerçevesi

- [AERA/APA/NCME Testing Standards](https://www.testingstandards.net/):
  geçerlilik belirli skor yorumu ve kullanım amacı için kanıt gerektirir
- [IPIP resmî izin sayfası](https://ipip.ori.org/newPermission.htm):
  IPIP öğeleri kamu malıdır, fakat bu otomatik kültürel/psikometrik onay değildir
- [IPIP resmî HEXACO benzer yapı ölçekleri](https://ipip.ori.org/newHEXACO_PI_key.htm):
  nihai ölçek ve uyarlama seçimi uzman gözetiminde yapılmalı
- [KVKK 2026/347 ilke kararı](https://www.kvkk.gov.tr/Icerik/8710/veri-sorumlulari-tarafindan-acik-riza-ve-aydinlatma-metinlerinin-ayri-ayri-duzenlenmesi-gerektigi-hakkinda-kisisel-verileri-koruma-kurulunun-18-02-2026-tarihli-ve-2026-347-sayili-ilke-kararina-iliskin-kamuoyu-duyurusu):
  aydınlatma ve açık rıza farklı usullerle yerine getirilmeli
