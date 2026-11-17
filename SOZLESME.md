# GeniusHire — çalışma sözleşmesi

Bu dosya, işe başlamadan önce okunur. Buradaki kurallar tercih değil, sözleşmedir.
Bir kuralı değiştirmek gerekiyorsa önce bu dosyayı güncelle, sonra kodu.

---

## Ürün tek cümlede

Aday altı mini oyun oynar; oynarken ürettiği davranış metrikleri HEXACO'nun altı
boyutuna yansıtılır; sonunda CV'ye iliştirilebilir bir karakter raporu çıkar.

Üç izleyici var, her karar bunlardan birine hizmet etmeli:

- **Aday** — eğlence, ve kendisini doğru anlatan paylaşılabilir bir kimlik
- **Kurum** — öngörü, karşılaştırılabilirlik, savunulabilirlik
- **Operatör (biz)** — ucuz çalışması, hızlı iterasyon

Hiçbirine hizmet etmeyen özellik yapılmaz.

---

## Mimari — üç ilke

### 1. Metrik sözleşmesi donmuştur

Sistemin kalbi oyunlar değil, oyunların ürettiği sayılardır. Her oyun 0–1
aralığında, 0.5 nötr olacak şekilde metrik üretir. Bu liste sözleşmedir:

| Oyun | Ürettiği metrikler |
|---|---|
| kasa | k_honest, k_consistency, k_restraint, k_precision |
| nabiz | n_push, n_reactivity, n_caution, n_heedWarning, n_steadiness |
| kalabalik | x_crowd, x_solitude, x_stage, x_initiative, x_roam, **x_yield**, **x_novelty** |
| denge | a_forgive, a_retaliate, a_generosity, a_patience, a_exploit, **a_voice** |
| sira | c_accuracy, c_verify, c_plan, c_persist, c_haste |
| kesif | o_explore, o_resilience, o_aesthetic, o_variety, o_routine, **o_respect** |

Toplam **33 metrik**. `x_yield` 5 Ağustos 2026'da eklendi: A boyutu yalnızca
`denge` oyunundan besleniyordu; tek yöntemle ölçülen bir boyutta yapı varyansı
ile yöntem varyansı ayrılamaz. Gerekçe `docs/uzman-incelemesi.md` P1'de.

**M4 (7 Ağustos 2026)** üç metrik daha ekledi — hiçbir boyut tek oyuna %80'den
fazla bağlı kalmasın diye: `a_voice` (X'e ikinci oyun), `x_novelty` (O'ya
ikinci oyun), `o_respect` (H'ye ikinci **mekanik türü**). Güncel dağılım
`docs/coverage.md`de; en yüksek tek oyun payı A'da %78.

**Eksik ölçüm `null`'dır, `0.5` değildir.** Bir davranış hiç gözlenmediyse
(oyuncu hiç kaybetmediyse, hiç haksızlığa uğramadıysa) metrik `null` döner ve
boyut ortalamasına **hiç girmez** — ağırlığı paydadan düşer, o boyutun güveni
azalır. `0.5` ile doldurmak "bilgi yok"u "ortalama" saymaktır ve yanlı eksiklik
üretir: hiç kaybetmeyenler rastgele bir grup değildir.

Bir oyunun görselini, mekaniğini, temasını tamamen değiştirebilirsin — **aynı
metrikleri aynı anlamda üretmeye devam ettiği sürece.** Skorlama motoruna
dokunman gerekmez. Tersi de geçerli: ağırlıkları yeniden ayarlarken oyunlara
dokunulmaz.

Yeni metrik eklemek sözleşme değişikliğidir: önce bu tabloyu ve
`GH.METRICS`'i güncelle, gerekçesini CHANGELOG'a yaz.

**Hiçbir metrik mutlak tepki hızını ölçmez (M5).** Zamana bakan her ölçüm,
kişinin KENDİ el gecikmesine göre düzeltilir (`GH.Hiz`) ya da seçim temelli
yeniden tanımlanır. Gerekçe: tepki hızı yaşa, cihaza ve motor beceriye bağlıdır;
onu ölçen bir sistem, ölçmediğini iddia ettiği şeyi ölçüyor demektir.
`node hiz-test.js` bunu her çalıştırmada denetler — yeni bir metrik eklerken
o testi de geçmesi gerekir.

### 2. İki görsel register

- **Kabuk** (giriş, onay, harita, tanıtım, rapor): açık, beyaz-mavi, kurumsal.
  Belge gibi durur. Tokenler: `--bg --surface --ink --line --blue`.
- **Sahne** (oyunlar): karanlık, renkli, oyun gibi. Tokenler:
  `--void --panel --paper --ghost --lineD`. Yalnızca `#stage` içinde kullanılır.

Bu ikisi karışmaz. Kabukta karanlık token, sahnede açık token görürsen hatadır.

### 3. Statik ön yüz, ince API

Ön yüz tek HTML dosyasıdır, sunucuda sıfır işlem gücü tüketir. Sunucu yalnızca
üç iş yapar: **sayıları kaydet, geri ver, panele döndür.** Ön yüze backend
bağımlılığı sokma — sunucu kapalıyken de oyun oynanabilmeli.

**Çalışma ortamı: Node.js + SQLite.** (7 Ağustos 2026'da karara bağlandı;
önceki karar PHP + paylaşımlı hostingti. Gerekçe ve bedeli `ROADMAP.md`'nin
A bölümünde.) Bunun tek cümlelik özeti: **skorlama motoru tarayıcıda ve
sunucuda aynı dosyadır** — `src/40-hexaco.js` iki kez yazılmaz.

Sunucu tarafında da bağımlılık yoktur: `node:http` ve `node:sqlite` yerleşiktir.
Sunucu kodu kasten küçük tutulur; büyümeye başladıysa durulur ve birlikte karar verilir.

Veritabanına **doğrudan** erişilmez — tüm sorgular ince bir katmanın arkasından
geçer. Gerekçe: SQLite yetmediği gün PostgreSQL'e geçiş tek dosyalık iş olmalı.

---

### Kasım 2026 — aydınlatma / iki ayrı izin

Adayın aydınlatılması bir açık rıza onayı değildir: bilginin sunulduğu
metin sürümü ve anı `aydinlatma_kaydi` tablosunda ayrı tutulur.
Adayın işveren havuzuna dahil edilmesi (`havuz`) ve ikincil bilimsel yöntem
analizlerine katılımı (`arastirma`) farklı, isteğe bağlı ve tarihli
kayıtlardır. İki izin de başlangıçta kapalıdır. Aday kendi oyunlarını
oynayabilmek veya raporunu alabilmek için bu izinleri vermek zorunda değildir.
Geri çekme, ölçüm verilerinin sonraki amaçlar için kullanılmasını etkilemeli;
kimlikle bağlantılı verilerin tam silme talebi ayrıca doğrulanmış giriş ister.
Metin, veri sorumlusu ve yurt dışına aktarım mekanizması hukuk danışmanı
tarafından tamamlanmadan gerçek kişilere açılmamalıdır.

### Kasım 2026 — M12 ilk insan pilotu hazırlığı

Klinik psikoloğun ilk aşama bilimsel geçerlilik çalışmasına
onay verdiği proje sahibi tarafından 17 Kasım 2026'da bildirildi.
Bu bir yazılı çalışma raporu veya psikometrik geçerlilik kanıtı
olarak sunulmaz; kapsam/sürüm ve önerilen yapı hipotezleri
`docs/uzman-onay-izi.md` üzerinden belgelenecektir.

Kontrollü UX arayüzü `assessment-v2` içindeki çalışma ekranından,
18+ ve gönüllü katılım seçiminden sonra üç oyunu altı
dengelenebilir sıradan biriyle dener. Tamamlama, yardımsız
ilk hamle, ipucu sayısı, anlaşılabilirlik/kolaylık/eğlence
ve terk gerekçesi sürümlü bir kayıtla tutulur.
Kayıtlar sekme içinde kalır, otomatik internet aktarımı
olmaz. İsteğe bağlı indirilen dosya takma adlı olabilir ve
uygun hukuki süreçler olmadan araştırmacı tarafından
toplanamaz. `ops/analyze-ux.mjs` bu dosyaları yalnız
yerel olarak topluca analiz eder; HEXACO, iş uygunluğu
veya klinik skor üretmez. İlk 10 insanın gerçek
kullanılabilirlik testi, M12 psikometrik güç planı, etik
ve hukuk onayları **henüz yürütülmedi**.

### Kasım 2026 — üç oyunluk yeni oynanabilir MVP pilotu

Yeni `assessment-v2` prototipindeki altı fiziksel oyun, eski
`src/40-hexaco.js` ve eski altı demo oyunundan TAMAMEN ayrıdır.
Kullanıcı arayüzünde MVP3 olarak yalnız Paket Merkezi, Birlik Atölyesi
ve Keşif Serası gösterilir. `pilot-model` kayıtları sıralama,
kişilik puanı, HEXACO eşlemesi veya işe alım kararı üretmez;
yalnız tamamlanan işlem/deneme sayıları, eylem dizisi ve
deterministik replay eşleşmesini doğrular. Kullanıcıya bağlanan
bir kayıt veya otomatik dış veri aktarımı yapılmaz; dışa aktarım
ayrı bir tıklamadır. `build.js` yalnızca whitelist pilot
assetlerini `dist/pilot/` içine alır; eski bütün altılı
geliştirici prototipi bu alanın dışında kalır.
Oyun mekaniklerinin insanla test edilmesi ve geçerlilik uzman
onayı olmadan eski skor motoruna veri bağlanmaz.

### Kasım 2026 — canlı güvenlik ve yedekleme

Üretimde Node yalnızca loopback'te çalışır ve güvenilir Nginx
reverse proxy'den gelen HTTPS/Host/Origin başlıkları doğrulanır.
Nginx IP bazlı hız sınırı asıl korumadır; Node'un süreç içi
sınırı ek korumadır ve tek başına çoklu instance güvenliği değildir.
Hata loglarında kişisel URL/kod yazılmaz. SQLite WAL kipinde
aktif `.db` dosyası doğrudan kopyalanmaz: sürücü `VACUUM INTO`
ile tutarlı snapshot alır; SHA-256, bütünlük ve bağımsız
restore provası uygulanır. Gerçek DNS, TLS, sunucu, saklama
ve uzak şifreli yedekleme operasyonel hazırlık ve onay gerektirir.

## Dosya yapısı

```
panel/             KURUM paneli — build.js ile dist/panel.html'e birleşir
  00-head.html   kabuk register (açık, beyaz-mavi, kurumsal)
  10-panel.js    giriş, havuz + filtre, kısa liste, karşılaştırma, pozisyon
                 sıralaması, kurum raporu
src/               ADAY arayüzü — build.js ile dist/index.html'e birleşir
  00-head.html   tasarım sistemi (CSS değişkenleri, tipografi, bileşenler)
  20-core.js     depolama, ses, titreşim, olay takibi, ekran yöneticisi, GH.Hiz
  25-api.js      sunucuyla konuşma + yerel kuyruk
  30-i18n.js     TR/EN arayüz metinleri
  35-kalibrasyon.js  TÜM kalibrasyon sabitleri (M7) — tek kaynak
  40-hexaco.js   ölçüm motoru — ağırlıklar, normalizasyon, tutarlılık (M10)
  48-dikkat.js   M9 — dikkatsiz oyun tespiti
  50-host.js     oyun döngüsü, girdi, duraklatma, parçacık
  55-merge.js    oyunların kendi metinlerini kaydetmesi
  60..70-*.js    altı oyun, her biri kendi metniyle
  90-report.js   arketip, boyut anlatısı, rol uyumu
  95-app.js      ekran akışı

assessment-v2/    yeni somut oynanabilir oyunlar / izole 3 oyunluk MVP pilotu
server.js          yerel sunucu giriş noktası — `node server.js`
db-kur.js          boş veritabanını tek komutla kurar (göçleri uygular)
server/            sunucu modülleri (sıfır bağımlılık, node: yerleşikleri)
  config.js      ayarlanabilir her şey: port, kök, dbPath, sınırlar
  app.js         istek hattı: API rotaları -> statik dosyalar -> 404
  guvenlik.js    loopback proxy/Origin/TLS korumasi, rate-limit ve log yolu temizleme
  router.js      (yöntem, yol) -> işleyici
  respond.js     cevap yardımcıları; hata gövdesi tek biçim: { error: {code} }
  static.js      dist/ sunumu — kök dışına çıkma korumalı
  motor.js       ölçüm motorunu src/ten yükler — ön yüzle AYNI DOSYA
  govde.js       JSON gövde okuma + boyut sınırı
  dogrulama.js   girdi doğrulama (API'ye gelen hiçbir değere güvenilmez)
  kimlik.js      jeton çerezi: kim olduğunu ve kendi verisi mi olduğunu sorar
  gonderici.js   yerelde sahte kutu, canlida Resend API e-postasi (sirlari env'den)
  pozisyon.js    pozisyon profili + öneri sıralaması (görev 17)
  routes/        her uç kendi dosyasında
    health.js    GET  /api/health
    kayit.js     POST /api/kayit, /api/riza
    profil.js    POST /api/profil · GET /api/aday/:id
    oturum.js    POST /api/oturum, /api/rapor · GET /api/oturum/:id, /api/dogrula/:kod
    giris.js     POST /api/giris-iste, /api/giris, /api/cikis · GET /api/ben
    kurum.js     kurum uçlarının tamamı (ayrı kimlik zinciri)
     tercihler.js aday izinleri, veri indirme ve dogrulanmis hesap silme
  db/            veri katmanı
    driver.js    SQLite'ı bilen TEK dosya  ← PostgreSQL geçişi burayı değiştirir
    index.js     veritabanının tek kapısı: ac() -> { aday, oturum, riza, silme }
    goc.js       göç çalıştırıcı + sema_surumu
    gocler/*.sql numaralı şema göçleri (uygulanmış olan ASLA düzenlenmez)
    aday.js      kimlik tarafı + normalleştirme
    oturum.js    ölçüm, skor, rapor
    riza.js      tarihli/sürümlü rıza (yalnızca ekleme)
     aydinlatma.js sunulan metnin surumlu denetim izi (riza degil)
    kimlik.js    tek kullanımlık giriş anahtarı + oturum jetonu (yalnız SHA-256 özeti)
    kurum.js     kurum, havuz, filtre, kısa liste, pozisyon — HAVUZ_SART burada
     silme.js     KVKK silme: eski anonimlestirme ve dogrulanmis tam silme
    id.js        zaman sıralı iç ID, doğrulama kodu
    bolge.js     şehir -> bölge (yalnız anonim kayıt için kaba kova)
data/              veritabanı dosyası — .gitignore'da, depoya girmez

build.js           src/* -> dist/index.html
bot-test.js        bot altı oyunu sonuna kadar oynar, metrikleri doğrular
dom-test.js        akış + oyun döngüsü duman testi
server-test.js     sunucu duman testi: uçlar, statik sunum, güvenlik, hatalar
security-test.js   production proxy/Origin/Host, rate limit ve gizli URL testi
backup-test.js     SQLite WAL snapshot, dosya izinleri ve restore provasi
posta-test.js      gerçek/sahte posta taşıyıcı kontratı ve gizlilik testleri
privacy-test.js    aydinlatma, bagimsiz izin, haklar ve tam silme testleri
db-test.js         şema + veri modeli testi (bellekte çalışır, diske dokunmaz)
api-test.js        API sözleşmesi testi — gerçek HTTP, bellekte veritabanı
kal-test.js        M7 kalibrasyon hedefleri (dağılım makul mü)
kurum-test.js      kurum raporu + panel uçları + havuz kuralı + filtre,
                   karşılaştırma, kısa liste ve öneri sıralaması
uctan-uca-test.js  boş veritabanından kurumun kısa listesine kadar tek hat —
                   demo senaryosunun bilgisayardaki karşılığı
belge-test.js      belgeler koda uyuyor mu (metrik tablosu, uç listesi, dosya
                   haritası, test listesi, görev sayacı)
kal-ayarla.js      kalibrasyon sabitlerini sentetik dağılımdan türetir
ornek-veri.js      100 örnek aday + 100 oturum kurar (--sil ile temizler)
ornek-test.js      örnek havuzun sağlığı ve gerçek veriden ayrılabilirliği
akis-test.js       ön yüz + sunucu birlikte (yerel kuyruk, çevrimdışı, kurtarma)
hiz-test.js        M5 — bot ikizleriyle hızdan bağımsızlık denetimi
sim-test.js        M6 bataryasının kendisi çalışıyor mu
bot-oyuncu.js      SABİT politikalı bot — bot-test ve hiz-test kullanır
sim-oyuncu.js      OLASILIKLI nüfus botu — yalnız simülasyon kullanır
sim.js             M6 bataryası: node sim.js 1000 --yaz
sim-rapor.js       batarya çıktısını docs/m6-simulasyon.md'ye çevirir
test.js            hepsini sırayla çalıştırır
ops/backup betigi WAL uyumlu tutarli yedek ve SHA-256 manifest
ops/gunluk yedek   zamanlanabilir yedek+restore provasi
```

`src/` içindeki dosyalar isim sırasına göre birleştirilir. Yeni dosya eklerken
numarayı ona göre seç. `server/` birleştirilmez — normal CommonJS modülleridir.

**İki kural sert:**
- `node:sqlite` yalnızca `server/db/driver.js` içinde import edilir. Başka bir
  dosya doğrudan sqlite'a bakarsa PostgreSQL geçişi tek dosyalık iş olmaktan çıkar.
- Ölçüm motoru sunucuda yeniden yazılmaz; `server/motor.js` `src/40-hexaco.js`'i
  olduğu gibi yükler. Node kararının tek gerçek ödülü budur.
- **İstemcinin gönderdiği skora güvenilmez.** Sunucu ham metriklerden yeniden
  hesaplar; motor aynı dosya olduğu için sonuç birebir aynı çıkmalıdır.
  Çıkmıyorsa oturum reddedilmez ama `gecersiz` işaretlenir.
- **Kalibrasyon sabiti oyun dosyasına yazılmaz.** Ölçümün ÖLÇEĞİNİ belirleyen
  her sayı `src/35-kalibrasyon.js`dedir. Ayrım şu soruyla yapılır: bu sayıyı
  değiştirirsem **oyun mu** değişir, yoksa aynı oyunun ürettiği **sayı mı**?
  Oyun değişiyorsa mekaniktir (oyunda kalır), sayı değişiyorsa kalibrasyondur.
  `node kal-test.js` iki yerde tutulan sabiti yakalar.
- **Boyut skorunun merkezi ve kazancı sentetiktir, geçicidir.** `merkez` ve
  `boyutKazanci` sentetik dağılımdan türetildi; gerçek norm havuzu gelince
  (B5) yeniden hesaplanacak. Bu yüzden çıkan sayıya **yüzdelik denmez**.
- **Aday raporu ile kurum raporu ayrı belgelerdir.** Aday raporu nitel, sayısız,
  yalnız güçlü yan, boyut adı geçmez (M11). Kurum raporu sayısal, boyut adı
  geçer, **bedel ve gerilim dili** taşır. Aynı şablonu ikisine vermek ikisini de
  bozar: aday sayı görüp etiketlenir, kurum karar veremeyeceği kadar yumuşak
  bir metin alır.
- **Kurum raporu "işe alınmalı / alınmamalı" DEMEZ.** Bir karar değil, bir girdi
  üretir; eşik koymak kurumun işi ve sorumluluğudur. `kurum-test.js` boyut
  metinlerinde karar dilini arar.
- **Yaş aralığı kuruma gitmez.** Adaya yazılı olarak "yalnızca testin adil
  çalıştığını denetlemek için; kuruma iletilmiyor" dendi. `server/kurum-rapor.js`
  o alanı hiç okumaz, test sızıntıyı ayrıca arar.
- **Kurum kimliği aday kimliğinden ayrıdır:** ayrı tablo, ayrı çerez
  (`gh_kurum`), ayrı doğrulama. Tek tablo + bayrak olsaydı, o bayrak bir gün
  unutulurdu. Aday jetonu kurum uçlarının hiçbirini açmaz.
- **Havuzda görünme şartı tek yerdedir** (`server/db/kurum.js` → `HAVUZ_SART`):
  havuz rızası + e-posta doğrulaması + geçerli oturum. Sayım ile listeleme aynı
  tanımı kullanmak zorunda; iki yerde tutulsaydı "247 aday" der, 231 gösterirdik.
- **Filtrede alan içi VEYA, alanlar arası VE.** `sehir=İstanbul,Ankara&durum=active`
  = "(İstanbul veya Ankara) ve aktif arayan". Tersi olsaydı iki şehir seçen
  kullanıcı sıfır sonuç alır ve bunu hata sanardı; seçenek işaretlemek
  daraltmaz, genişletir. Boyut bantları (`boyut=C:60-100,H:70-100`) ise
  aralarında VE ile bağlanır — "ya vicdanlı ya dürüst" diye aday aranmaz.
- **Filtre ile aday kartı aynı oturuma bakmak zorundadır** (`SON_OTURUM`, tek
  SQL sabiti). İki tanım olsaydı kurum "C ≥ 60 filtreledim ama 54 görünüyor"
  derdi ve haklı olurdu. Geçersiz oturumlar (M9) ikisinde de yok.
- **Filtre seçenekleri gerçek havuz sayımından gelir** (`/api/kurum/secenekler`).
  Sabit liste göstermek "aradığımı bulamadım" ile "burada kimse yok"u ayırt
  edilemez hale getirir.
- **Karşılaştırma bir sıralama değildir.** Toplam puan yok, kazanan yok. Boyut
  başına aralık ve farkın **anlamlı olup olmadığı** var; eşik
  `KAL.karsilastirma.enAzFark` — ölçeğe ait bir sayı olduğu için kalibrasyon
  dosyasında durur. Eşiğin altındaki farkı fark diye göstermek gürültüyü karara
  çevirmektir. Ölçümü zayıf adayın olduğu boyut `guvenilir: false` işaretlenir.
  Çıktıdaki `not` alanı kısaltılamaz. Sınır 2–5 aday: altında karşılaştırma yok,
  üstünde tablo okunamaz ve kurum yine tek sayıya bakmaya başlar.
- **Kısa liste kuruma aittir, kullanıcıya değil** (`UNIQUE(kurum_id, aday_id)`).
  Aynı kurumdaki iki kişi birbirinin listesini görmeli; kişiye bağlasaydık aynı
  aday iki kez değerlendirilir, kimin neyi elediği kaybolurdu. Kimin eklediği
  yine de saklanır. Tekrar ekleme hata değil, aynı satırdır (idempotent).
- **Kısa liste `HAVUZ_SART` ile birleşir.** Rızasını geri çeken aday kurumun
  kısa listesinden kaybolur (satır kalır, görünmez). Aksi halde rızayı geri
  çekmek, verinin zaten kaydedildiği tek yerde işe yaramazdı.
- **Sıralama bir okuma sırasıdır, bir karar değildir.** Bu, "işe alınmalı
  demeyiz" kuralını arkadan delebilecek TEK özellik: sıralı bir liste kendi
  başına tavsiye gibi okunur. Üç koruma kodda ve testte:
  (a) **gerekçe olmadan sıra yok** — her adayın `gerekce` dizisi hangi tercihten
  kaç puan geldiğini söyler; (b) **tercih olmadan sıralama yok** — boş tercih
  400 döner, ölçütsüz sıra keyfî sırayı otorite gibi gösterir; (c) **gürültü
  kadar fark sıra değildir** — uyum farkı `KAL.siralama.kademeFarki` altında
  kalanlar aynı kademede gösterilir.
- **`siralama.kademeFarki` ile `karsilastirma.enAzFark` aynı sayı olmak
  zorundadır.** İkisi de "bu ölçekte kaç puan gerçek fark sayılır" sorusunun
  cevabıdır. Ayrışsalardı karşılaştırma "fark yok" derken sıralama birini üste
  koyardı — ve ikisi aynı ekranda görünür. `kurum-test.js` eşitliği denetler.
- **En fazla dört boyut tercih edilebilir** (`KAL.siralama.enFazlaTercih`).
  Altı boyutun hepsine ağırlık vermek bir TOPLAM PUAN üretmektir; görev 16'da
  tam da bunu reddettik. Sınır ürünün duruşunu koruyor, hesabı değil.
- **Rol bir filtredir, puan değildir.** Rol eşleşmesini uyuma katsaydık "biraz
  uyan" bir rol, boyut tercihinin bir kısmını telafi ederdi — savunulamaz bir
  takas. Test, rollü ve rolsüz sıralamada aynı adayın uyumunun değişmediğini
  denetler.
- **Zayıf ölçüm aşağı itilmez, işaretlenir.** Uyum puanı yalnız skorlardan
  hesaplanır; güven puanı hesaba girmez. Cezalandırmak, bizim ölçüm eksiğimizin
  faturasını adaya kesmek ve kurumdan gizlemek olurdu. Tercih edilen boyutu hiç
  ölçülememiş adaylar da elenmez, `olculemeyenler` altında AYRI gösterilir.
- **Sıralama sayfaya değil havuzun tamamına bakar** (`havuzHepsi`). Sayfa 1'in
  en iyisi havuzun en iyisi değildir. Sınıra dayanınca `sinirDayandi` ile söyler.
- **Aynı sorgu aynı sırayı vermek zorundadır.** Eşitlikte `adayId` ile kararlı
  sıralama; sıra iki çağrı arasında değişirse kurum haklı olarak güvenmeyi
  bırakır.
- **Güven ile tutarlılık ayrı ölçülerdir, birbirinin yerine geçmez.** Güven
  "kaç ölçüm oluştu" der; tutarlılık (M10) "aynı boyutu ölçen farklı OYUNLAR
  birbiriyle uyuşuyor mu" der. Bir boyut tam güvenle ölçülüp yine de tutarsız
  olabilir. İkisi ayrı sütunda saklanır, rapor ikisini ayrı söyler.
- **Örnek veri her zaman `ornek=1` ile işaretlenir.** Gerçek veriden
  ayrılamayan örnek veri, havuz sayısını ve kuruma verilen sözü sessizce yalan
  yapar. `ornek-test.js` silmenin gerçek kayda dokunmadığını da denetler.
- **İki bot vardır ve karıştırılmaz.** `bot-oyuncu.js` sabit politikalıdır
  (0.6 eğilim = hep "evet"); hız testi bunu şart koşar, çünkü ikizlerin
  kararları aynı kalmalıdır. `sim-oyuncu.js` olasılıklıdır (0.6 eğilim =
  kabaca %60 "evet"); nüfus üretmek için gerekir, çünkü eşikli bot sürekli bir
  eğilimi ikili davranışa çökertir ve simülasyon motorun değil botun
  çözünürlüğünü ölçer. İkisi de aynı 33 metriği üretmek zorunda —
  `sim-test.js` bunu denetler.
- **Sunucu güvensiz şekilde ağa açılamaz.** `server/app.js` açılışta production ön kontrolünü uygular.
  Kimlik doğrulaması geldi (görev 5) ama kural kalkmadı: canlıya çıkmak ayrı bir
  karardır (A dalı) ve kapatılmamış bir kapı oraya kazayla sızmamalı.
- **Belgeler koda uymak zorunda ve bu testlidir.** `belge-test.js`, SOZLESME.md'nin
  metrik tablosunu `GH.METRICS` ile, README'nin uç tablosunu gerçek rotalarla,
  dosya haritasını diskteki dosyalarla ve GOREVLER.md'nin "sonraki adım"ını
  işaretsiz ilk görevle karşılaştırır. Belge yalanı artık kırmızı test.

---

## Her değişiklikten sonra — istisnasız

```
node test.js
```

Hepsi temiz geçmeden iş bitmiş sayılmaz. Zincir uzadıkça tek tek yazmak hataya
açık hale geldiği için tek komuta indirildi; `test.js` ilk kırılanda durur.
Bir test bozulduğunda tek tek çalıştırmak hâlâ doğru yol:

```
node build.js · node dom-test.js · node bot-test.js
node server-test.js · node db-test.js · node api-test.js
node kurum-test.js · node uctan-uca-test.js
node test.js api          # yalnız eşleşenler
```

Test kırılmışsa önce testi düzelt, sonra devam et. "Sonra bakarız" yok.

Bir katman bittiğinde CHANGELOG.md'ye yaz. README.md'yi de güncel tut.

---

## Kod kuralları

- Bağımlılık yok — **iki tarafta da.** Ön yüzde npm paketi, framework, build
  zinciri kullanılmaz; sunucuda yalnız `node:` yerleşikleri kullanılır.
  (`jsdom` ve `canvas` yalnızca testler için, dist'e girmez.)
- Metin hardcode edilmez. Her kullanıcıya görünen dize `t('...')` üzerinden
  gelir ve TR+EN karşılığı aynı anda eklenir.
- Ayarlanabilir sayı koda gömülmez. Ön yüzde `GH.CFG` ya da oyunun kendi config
  nesnesinde, sunucuda `server/config.js` içinde durur.
- Sır kodda durmaz. Anahtar, şifre, yol — ortam değişkeninden gelir; depoda
  tek bir sır bulunmaz.
- Modüler, tek sorumluluklu yapı. Gereksiz singleton/static yok.
- Oyunlar `init / update / draw / pointer / finish` arayüzünü uygular.
  `GH.Host` dışına taşan global durum tutmaz.
- Çalışan bir özelliği bozarak ilerleme. Her fazdan sonra derleme kontrolü yap.

---

## Tasarım kuralları

- Renkler yalnızca CSS değişkeninden gelir, literal hex yazılmaz
  (canvas içi çizim hariç — oyunlar sahne paletini doğrudan kullanır).
- Metin/zemin kontrastı en az 4.5:1. Yeni renk eklerken ölç.
- `prefers-reduced-motion` her animasyonda dikkate alınır.
- Dokunma hedefi en az 44px.
- Altıgen ürünün imzasıdır: marka işareti, ilerleme göstergesi ve sonuç grafiği
  aynı geometriyi kullanır.

---

## Oyun kalitesi ilkeleri

- Oyuncu ilk 10 saniyede, metin okumadan ne yapacağını anlamalı.
- Ani, açıklanamayan kayıp olmaz. Telegraf/uyarı süresi bulunur.
- Sistem bildirimi geldiğinde oyun duraklar, dönüşte 3-2-1 sayar.
- Efekt kararın **sonrasına** konur, öncesine değil. Dikkat karardan efekte
  kaymamalı — yoksa ölçüm bozulur.
- Oyun "test" gibi hissettirmemeli. Ölçtüğü boyutun adı oynarken gösterilmez.

---

## Ölçüm dürüstlüğü

- Norm havuzu oluşana kadar skorlara "yüzdelik" denmez. Bunlar 0–100 arası
  konumdur, popülasyon yüzdeliği değildir.
- Güven (confidence) her raporda görünür. Düşükse açıkça söylenir.
- Rapor metni kişiyi etiketlemez, davranışı anlatır: "şunu yaptın, bu şu anlama
  gelebilir" — "sen şusun" değil.
- Bir boyut tek oyunla ölçülüyorsa bu bir eksikliktir, kapatılacaktır.

---

## Yapmayacaklarımız

- Kişilik sonucuna dayanarak "işe alınmalı / alınmamalı" demek
- Aday verisini rızası olmadan kurumla paylaşmak
- Ölçüm gücünü abartan pazarlama dili
- Oyunlara reklam koymak (bu bir oyun değil, ürün)
- Kullanıcıyı sonucu görmek için ödeme yapmaya zorlamak

---

## Çalışma kadansı

Aktif iş listesi **GOREVLER.md** dosyasındadır (lokal demo patikası, 19 görev).
**ROADMAP.md** işin tamamının haritasıdır. Her turda GOREVLER.md'den tek bir
görev alınır, bitirilir, işaretlenir — ve **bugi onaylamadan sonrakine geçilmez.**

Görev sonunda: `node test.js` yeşil, GOREVLER.md'de görev `[x]`, CHANGELOG güncel,
commit atılmış. Belgeler `belge-test.js` sayesinde kendi kendini denetliyor —
ama yalnız **sayılabilir** şeyleri; anlatının doğru kalması hâlâ insanın işi.

---

## Açık kararlar

ROADMAP.md'deki **D bölümü**. Kod yazarak çözülmezler — cevap gerekir.

İstisna (7 Ağustos 2026): **lokal demo** için B dalının bir kısmı GOREVLER.md'ye
alındı. Lokalde çalışan sunucu, şema ve API için D kararları gerekmiyor;
gerekenler (D5 dikey/dil, D4 kurumsal fiyat, D10 barındırıcı) **canlıya
çıkarken** kilit olmaya devam ediyor.
