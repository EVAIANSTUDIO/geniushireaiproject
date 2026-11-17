## 2026-11-17 — MVP görev 6: M12 kontrollü insan UX pilotunun teknik hazırlığı

- Proje sahibinin klinik psikologdan ilk aşama onay bildirimi,
  yazılı onay/kapsam doğrulamasından **ayrı** kayıt altına
  alındı: `docs/uzman-onay-izi.md`.
- `assessment-v2/study.html` / `study.js`: yetişkin/gönüllü
  katılımı, altı dengeli oyun sırası, her oyundan sonra hedef
  açıklığı/kolaylık/eğlence, yardımsız ilk hamle/ipucu ve
  tamamlanamama nedeni ile kayıt.
- `study-model.js`: oyun replay doğrulamasından üretilmiş
  sayısal çalışma makbuzu, sürüm, gizlilik sınırı, takma adlı
  yalnız izinli alanlardan oluşan indirme ve dışa aktarım
  doğrulaması. Oyun olayları/e-posta/UA otomatik gönderilmez.
- `study-analysis.js` ve `ops/analyze-ux.mjs`: yalnız yerel
  UX dosyalarını kimliksiz toplu istatistiklerle analiz eder.
  Tamamlama, yardımsız hamle, medyanlar, bırakma nedenleri
  ve önceden belirli iç UX eşikleri; kişilik/HEXACO puanı YOK.
- `docs/m12-insan-pilot-protokolu.md`: 10 kişilik UX
  değerlendirme ve 50–100 teknik genişleme kapısı; ayrılmış
  M12-PSY ön kayıt/power ve hukuki veri toplama kontrol listesi.
- `assessment-v2/test-study.mjs` ve `test-study-ui.mjs`
  teknik bütünlük, veri sızıntısı, altı sıra, anket ve
  geri çekilme testleri tam regresyona katıldı.
- **Dışarıda:** Gerçek insan denemesi, gerçek cihaz, psikometri
  örneklemi, IPIP uygulaması, kuruma ait KVKK onaylı metni,
  canlı dağıtım ve bilimsel geçerlilik kanıtı henüz yok.

---

# CHANGELOG

## 2026-11-17 — MVP görev 5: 3 oyunluk oynanabilir pilot ve skorlamasız kayıt

- `assessment-v2` bağımsız mini-worlds v0.5 kaynakları ve tüm altı
  oynanabilir döngüsü ayrı proje alanına taşındı; eski 6 oyun/HEXACO
  motoru değişmedi.
- Kullanıcıya açılan üçlü pilot: **Paket Merkezi**, **Birlik Atölyesi**,
  **Keşif Serası**; 3 bölüm/oyun, izometrik sahne, dokunmatik/fare,
  ilerleme, tekrar oynama ve ham kayıt indirme.
- `pilot-model.js` ile yalnız olgusal eylem sayıları ve deterministik
  replay doğrulama; HEXACO, iş uygunluğu, aday kimliği veya sıralama YOK.
  Her olayın kalıcı kaydı otomatik yapılmaz, ağ üzerinden aktarılmaz;
  sekme boyunca sadece tamamlanma bilgisi tutulur.
- `build.js` whitelist ile yalnız 10 pilot varlığını
  `dist/pilot/` dizinine kopyalar. Ana sayfa, eski sisteme dokunmadan
  pilot bağlantısını gösterir.
- Test zinciri: orijinal assessment/suite/test-play/test-server ve yeni
  `test-pilot.mjs` (24 tohum × üç oyun, tam replay/erişim/puan yokluğu)
  eklenip Node 22/24 CI ile çalıştırılır.
- Ürün/validasyon kararı `docs/mvp3-oyun-karari.md` içinde;
  insan oynanış testi, gerçek cihaz, bağımsız uzman/M12 doğrulaması
  **henüz tamamlanmadı**. Halka açık işe alım/kişilik raporu YOK.

---

## 2026-11-17 — MVP görev 4: proxy/TLS güvenliği ve SQLite yedek provası

- Üretim sunucusu yalnızca **loopback Node + Nginx TLS reverse proxy**
  topolojisinde çalışacak şekilde ön kontrole bağlandı. Doğrudan public
  Node host adresi, proxy olmayan bağlantı, geçersiz Host/Origin ve
  HTTPS dışındaki istekler üretimde reddedilir.
- `server/guvenlik.js` ile işlem e-postası/giriş/hesap silme API'leri
  için süreç içi hız sınırı ve 429 `Retry-After` eklendi; asıl per-IP
  kısıtlar Nginx örneğinde bulunur. Header'lar CSP, no-referrer,
  no-frame, nosniff, Permissions Policy koruması taşır.
- Hata günlüklerinde doğrulama kodları ve aday ID'leri maskelenir;
  üretimde beklenmeyen hata nesneleri ham olarak loglanmaz.
- `VACUUM INTO` ile WAL dostu SQLite snapshot;
  `ops/backup.js` SHA-256, bütünlük ve yabancı anahtar kontrolü;
  geri yükleme provası, özel dosya izinleri. Sistem servisi/timer ve
  örnek Nginx yapılandırması eklendi.
- `security-test.js`, `backup-test.js` CI zincirine eklendi; testler
  sentetik/geçici veri kullanır, gerçek aday verisi toplanmadı.
- Talimatlar `docs/canli-altyapi.md` içinde. Gerçek VPS/domain/TLS,
  güvenlik duvarı, timer etkinleştirme, şifreli uzak yedek, gerçek
  restore, telefon testleri, posta/avukat onayı henüz yapılmadı.
- PR #7 ayrı dalda; `main` ile birleştirilmedi, canlıya çıkılmadı.

---

## 2026-11-17 — MVP görev 3: aydınlatma / bağımsız izinler / veri hakları

- Kullanıcının e-postası aydınlatma bağlantısı ve ayrı izin ekranı
  gösterilmeden kayıt kuyruğuna girmiyor. Açık veri sorumlusu kimliği,
  saklama, hukuki dayanak ve yurtdışı aktarım bölümleri hukuki
  incelemede tamamlanacak; metin taslağı **canlıya hazır değil**.
- Yeni `008-aydinlatma-kaydi.sql` göçü + veri erişim katmanı:
  aydınlatma sunum sürümü/tarihi, açık rıza kaydından ayrı tutuluyor.
- İki açık rıza (`havuz` ve `arastirma`): ayrı ve isteğe bağlı,
  varsayılan kapalı, değiştirildiğinde yeni sürümlü satır, atomik
  tercih güncellemesi ve son geri çekmenin kazanması.
- `/api/tercihlerim`, `/api/verilerim`, `/api/hesabimi-sil`:
  izin yönetimi; doğrulanmış e-postayla kendi veri dökümünü alma ve
  kimlikle bağlantılı verileri tam silme. Oyun jetonu tam döküm veya
  silmeye yetmiyor; istekte başka aday kimliği verilirse reddediliyor.
- Üretim ön kontrolünde güncel sürüm şartı (`GH_KVKK_KATI=1`)
  ve `GH_HUKUK_ONAY_KAYDI` eklendi; bu bayraklar hukuki onayın
  kendisi değildir.
- `privacy-test.js` API/SQLite testleri, DOM izin ayrımı testleri,
  eski oynanış testleri, yayın belgeleri ve resmi KVKK referanslı
  hukuk kontrol listesi eklendi.
- **Yayın engeli:** gerçekte hukuk onayı, Resend yurtdışı aktarım
  değerlendirmesi, veri saklama politikası, güvenli hosting/backup,
  gerçek cihaz ve gerçek posta teslim testi tamamlanmadı.

---

## 2026-11-17 — Aralık beta: işlem e-postası taşıyıcısı (görev 2)

- Yerel sahte posta kutusu korunurken `server/gonderici.js` içerisine
  Resend REST API göndereni eklendi; gerçek gönderimde `fetch` kullanılıyor,
  ilave npm bağımlılığı yok.
- Gerçek mod: `GH_POSTA_SAGLAYICI=resend`,
  `GH_RESEND_API_KEY` ve doğrulanmış `GH_POSTA_GONDEREN` gerektirir.
- `/api/giris-iste`, kayıtlı adayın tekrar kaydı ve kurum giriş isteği
  gerçek gönderim kabul edilene kadar tamamlanmaz; hata halinde 503 döner.
  API anahtarları ve tek kullanımlık bağlantılar hata loguna yazılmaz.
- Resend isteğinde idempotency key, zaman aşımı ve başarı yanıtında mesaj ID
  kontrolü bulunur; e-posta **kabulü** teslim garantisi değildir.
- `posta-test.js` mock üzerinden başarı/403/429/500/ağ hatası ve gizlilik
  kontrolleri; `api-test.js` gönderim başarısızlığında gerçek API 503 testi.
- Lokal test/örnek e-posta doğrulaması ve canlı anahtarla gönderim **farklı
  adımlardır**; gerçek posta kutusuna gönderim henüz yapılmadı.
- Kurulum: `docs/canli-posta.md`. Güvenlik, KVKK, hız sınırı,
  deliverability ve canlı dağıtım kapıları hâlâ açık.

---

## 2026-11-17 — Aralik beta hazirligi: canli yayin guvenlik kapisi (taslak)

Kasım MVP / Aralık kontrollü beta çalışması başladı (bkz. GitHub issue #3).
Lokal demoda normal kabul edilen giriş bağlantısının API yanıtına dönmesi,
güvensiz çerez, HTTP taban adresi ve sahte e-posta gönderimi gerçek adaylara
açılan ortamda kabul edilmeyecek.

- `server/app.js`: `canliYayinDenetimi` ile `GH_ENV=production` veya
  ağda erişilebilir `GH_HOST` tespitinde ön kontrol; eksiklikte fail-closed.
- `server.js`: bu kontrolün veritabanı açılmadan önce çalıştırılması.
- `server-test.js`: güvenli lokal demo ve reddedilmesi gereken canlı
  konfigürasyonlar için yedi regresyon kontrolü.
- Gerçek e-posta sağlayıcısı henüz bağlı **değil**; sistemin canlı modda
  açılmayı reddetmesi şu an **beklenen ve doğru davranış**.
- Bu değişiklik ayrı PR'da. Tam test zinciri / cihaz testi henüz
  yeniden çalıştırılmadı; merge veya yayın yapılmadı.

---

## 2026-08-09 (düzeltme) — sihirli bağlantı aynı sayfadayken çalışmıyordu

**Gerçek kullanımda bulundu, demo denenirken.** bugi paneli açtı, e-postasını
yazdı, ekranda çıkan giriş bağlantısına tıkladı — hiçbir şey olmadı.

### Sebep

Hem `panel/10-panel.js` hem `src/95-app.js` adresteki `#giris=…` anahtarını
**yalnızca açılışta** okuyordu. Kullanıcı zaten o sayfadayken bağlantıya
tıklarsa tarayıcı sayfayı **yeniden yüklemez**, sadece adresin `#` kısmını
değiştirir. Açılış kodu bir daha çalışmadığı için ekranda hiçbir şey olmuyordu.

Testlerde çıkmamasının sebebi öğretici: testler bağlantıya *gidiyordu*
(`goto`), yani her seferinde tam bir sayfa yüklemesi oluyordu. Gerçek
kullanıcı ise bağlantıya **tıklıyor** — ve o iki şey aynı değil. Lokal demoda
bağlantı ekranda gösterildiği için bu yol istisna değil, **olağan** yol.

### Düzeltme

İkisine de `hashchange` dinleyicisi eklendi; anahtar tüketme mantığı ayrı bir
işleve alındı (`anahtariTuket` / `baglantiDene`) ve hem açılışta hem adres
değiştiğinde çağrılıyor. Panelde ayrıca giriş başarılı olunca ekranda kalan
eski bağlantı ve not temizleniyor.

Her iki taraf da gerçek tarayıcıyla doğrulandı: panelde "Havuz (71)", adayda
"Giriş yapıldı." Zincir yeşil (**2715 kontrol**).

### Ders

Bir akışı otomatik testte *çağırmak* ile kullanıcının onu *kullanması* aynı şey
değil. Uçtan uca test HTTP seviyesinde doğruydu ve yine de kullanıcının ilk
tıklaması kırıktı.

---

## 2026-08-09 (sekizinci oturum) — görev 19: belgeler, ve belgelerin testi

**2715 kontrol, hepsi yeşil. GOREVLER.md'nin on dokuz görevi bitti.**

---

## Görev 19 — belgeleri güncelle

### Bir kez güncellemek işe yaramaz

Görev bu haliyle bir defalık temizlikti; öyle yapsaydık belgeler bir sonraki
oturumda yeniden eskimeye başlardı. Görev 18'de bulduğumuz şey tam olarak
buydu:

- README üç yerde **"29 sayı"** diyordu — gerçek sayı 33 (M4'ten beri).
- README `/api/oturum` için **"30 ham metrik"** diyordu.
- ROADMAP **"Faz 1'de sunucu skorlama yapmaz"** diyordu — sunucu görev 3'ten
  beri skorluyor ve istemcinin skoruna bilerek güvenmiyor.
- SOZLESME.md'nin dosya haritasında dört dosya hiç yoktu: `server/kimlik.js`,
  `server/gonderici.js`, `server/db/kimlik.js`, `server/routes/giris.js`.
- README'nin uç tablosunda beş uç eksikti (adayın şifresiz giriş uçları ve iki
  `ben` ucu).
- README'nin dosya yapısı bloğu `src/`in yarısını (25-api, 35-kalibrasyon,
  48-dikkat) ve `panel/`i hiç bilmiyordu.
- SOZLESME.md'de bozuk bir kod bloğu, metni içine yutmuştu.

Yanlış belge yalnız zaman kaybettirmiyor: bir sonraki oturum ona **güvenerek**
karar veriyor. "Sunucu skorlamıyor" diye okuyup istemci skoruna güvenen bir uç
yazmak bir günlük iş değil, bir güvenlik açığı.

### `belge-test.js` — belge yalanı artık kırmızı test

Hepsi düzeltildi ve **düzeltilmiş kalması test edildi**. Yeni test şunları
denetliyor:

| Ne | Neye karşı |
|---|---|
| SOZLESME.md metrik tablosu | `GH.METRICS` — oyun oyun, eksik ve fazla ayrı ayrı |
| README + SOZLESME'deki "NN metrik/sayı" iddiaları | gerçek metrik sayısı |
| README uç tablosu | `createRoutes().desenler()` — iki yönlü |
| SOZLESME dosya haritası | diskteki dosyalar — iki yönlü |
| README test listesi | `test.js` adımları |
| `docs/...md` bağlantıları | dosya gerçekten var mı |
| GOREVLER görev sayacı ve "sonraki adım" | ilk işaretsiz görev |
| Ölçüm gücünü abartan dil | yasak ifade listesi |

**İki yönlü** olması önemli: belgede eksik olanı bulmak kadar, belgede yazıp
kodda olmayanı bulmak da gerekiyor — silinmiş bir ucun yazısı kalırsa belge
gerçekten yalan söyler.

Router'a küçük bir `desenler()` eklendi. Elle tutulan bir uç listesi bir gün
gerçekten eskir; artık liste kodun kendisinden geliyor.

### Denetlenmeyen şey

Test yalnız **sayılabilir** iddiaları tutuyor. Anlatı, gerekçe ve ton hâlâ
insanın işi — ve test bu işi yaptığı yanılsamasını vermemeli. Bu, testin kendi
başlığında yazılı.

ROADMAP.md bilerek kapsam dışı: o bir geçmiş kaydı ve içinde "o tarihte 30
metrik" gibi doğru-ama-eski cümleler **olmalı**. Yaşayan iki belge README ve
SOZLESME; sayı iddiaları orada denetleniyor.

---

## Lokal demo patikası kapandı

On dokuz görev, 7–9 Ağustos 2026. Zincir on dört adım, **2715 kontrol, 5.8 sn**:
build · dom · bot · hız · sim · kal · örnek · kurum · server · db · api · akis ·
uçtan uca · belge.

Sistem lokalde uçtan uca çalışıyor: aday kaydoluyor, altı oyunu oynuyor, skoru
sunucu hesaplıyor, raporu çıkıyor, kurum havuzu filtreliyor, karşılaştırıyor,
kısa liste tutuyor, pozisyona göre gerekçeli sıralıyor — ve aday rızasını geri
çektiğinde bunların hepsinden düşüyor.

Buradan sonrası ROADMAP.md'nin işi. En büyük açık **M12**: doğrulama çalışması
yapılmadı, şu ana kadarki her sayı simülasyondan.

---

## 2026-08-09 (yedinci oturum) — görev 17-18: sıralama ve uçtan uca hat

**2414 kontrol, hepsi yeşil.** Sistem artık havuzu bir pozisyona göre okuma
sırasına koyabiliyor — ve bunu bir karara dönüştürmeden yapıyor.

---

## Görev 17 — pozisyon profili ve öneri sıralaması

### Bu, kuralı arkadan delebilecek tek özellikti

Ürünün en eski kuralı: sistem "işe alınmalı / alınmamalı" demez. Sıralı bir
liste ise, ne yazarsak yazalım, kendi başına bir tavsiye gibi okunur. Görev 16'da
karşılaştırmaya toplam puan koymayı bu yüzden reddetmiştik; sıralama aynı şeyi
arka kapıdan geri getirebilirdi.

Üç koruma koda gömüldü ve testlendi:

**1. Gerekçe olmadan sıra yok.** Her adayın uyum puanı, hangi tercihten kaç puan
geldiğini gösteren bir `gerekce` dizisiyle döner ve panelde sayının **yanında**
durur — sekme arkasında değil. Gerekçeyi tıklamanın arkasına saklamak,
sıralamayı gerekçesiz göstermektir.

**2. Tercih olmadan sıralama yok.** Boş tercihle çağrı 400 döner. Ölçütsüz bir
sıra, keyfî bir sırayı otorite gibi gösterir.

**3. Gürültü kadar fark sıra değildir.** Uyum farkı `KAL.siralama.kademeFarki`
(= 8, `karsilastirma.enAzFark` ile **aynı sayı**) altında kalan adaylar aynı
kademede gösterilir. 1., 2., 3. diye dizmek 74 ile 71 arasında savunamayacağımız
bir fark iddia etmektir. İki eşiğin eşit kalması ayrıca test ediliyor: ayrışırsa
karşılaştırma "fark yok" derken sıralama birini üste koyar — üstelik aynı
ekranda.

### En fazla dört boyut

Altı boyutun hepsine ağırlık vermek bir toplam puan üretmektir. Dört sınırı "bu
rolde gerçekten hangi üç şey önemli" sorusunu sormaya zorluyor. Sınır ürünün
duruşunu koruyor, hesabı değil.

Ağırlık 1–3 (az / orta / çok). 1–10 olsaydı sahte bir hassasiyet duygusu
verirdi: 7 ile 8 arasındaki farkı savunabilecek bir kurum yok.

### Rol bir filtredir, puan değildir

Rol eşleşmesini uyuma katsaydık "biraz uyan" bir rol, boyut tercihinin bir
kısmını telafi ederdi — kimsenin savunamayacağı bir takas. Rol ya aranıyordur ya
aranmıyordur. Test, rollü ve rolsüz sıralamada aynı adayın uyumunun
değişmediğini denetliyor.

### Zayıf ölçüm aşağı itilmez

Uyum puanı yalnız skorlardan hesaplanıyor; güven puanı hesaba **hiç girmiyor**.
Cezalandırmak, bizim ölçüm eksiğimizin faturasını adaya kesmek ve bunu kurumdan
gizlemek olurdu. İşaretlemek ise kurumu "bu sayıya ne kadar güvenmeliyim"
sorusuyla baş başa bırakıyor — doğru soru bu.

Tercih edilen boyutu **hiç** ölçülememiş adaylar da elenmiyor; `olculemeyenler`
altında ayrı gösteriliyor. Sessizce elemek, kurumun görmediği bir eleme
yapmaktır — üstelik elenen kişi bizim ölçemediğimiz için elenirdi.

### İki küçük ama pahalı karar

- **Sıralama sayfaya değil havuzun tamamına bakar** (`havuzHepsi`, sınır 500).
  Sayfa 1'in en iyisi havuzun en iyisi değildir. Sınıra dayanılırsa
  `sinirDayandi` ile söyleniyor — sessiz kırpma "hepsine baktık" gibi okunur.
- **Aynı sorgu aynı sırayı verir.** Eşitlikte `adayId` ile kararlı sıralama.
  Sıra iki çağrı arasında değişseydi kurum haklı olarak güvenmeyi bırakırdı.

### Şema ve uçlar

Göç `007-pozisyon.sql`. Profil kuruma ait (`UNIQUE(kurum_id, ad)`) — kısa
listeyle aynı gerekçe. Aynı adla ikinci profil **409** döner, 500 değil: bu bir
sunucu hatası değil, kullanıcının görmesi gereken bir çakışma.

`GET /api/kurum/pozisyonlar` · `POST /api/kurum/pozisyon` (kaydet/güncelle/sil) ·
`POST /api/kurum/oneri` (kayıtlı profille ya da tek seferlik gövdeyle — ikisi de
**aynı motordan** geçer, yoksa hangi cevabın doğru olduğu tartışılamaz).

---

## Görev 18 — uçtan uca test ve demo senaryosu

### `uctan-uca-test.js`

Diğer testler parçaları sınıyordu; hepsi yeşilken bile sistemin baştan sona
yürüdüğünü kimse denetlemiyordu. Bu test boş bir veritabanından başlayıp on iki
adımı gerçek HTTP üzerinden yürütüyor: kayıt → sihirli bağlantı → **altı oyun**
(bot gerçekten oynuyor, metrik uydurulmuyor) → rapor → doğrulama kodu → kurum
girişi → filtre → kurum raporu → kısa liste → karşılaştırma → sıralama → rıza
geri çekme → KVKK silme.

En değerli kontroller son üç adımda: rızasını geri çeken aday havuzdan **ve kısa
listeden** düşüyor, kurum raporu 404 veriyor (403 bile varlığını sızdırırdı),
rıza ispatı korunuyor, silinen adayın ölçümü anonim tarafa taşınıyor ve anonim
kayıtta ne ad ne e-posta ne de aday kimliği kalıyor.

Yol boyunca iki gerçek doğrulama daha: tarayıcı ile sunucu motorunun **aynı
sayıyı** üretmesi (Node kararının tek gerçek ödülü buydu) ve uydurma skor
gönderen bir oturumun reddedilmeyip **geçersiz işaretlenmesi** — kayıt tutulur,
ölçüm sayılmaz.

### `docs/demo-senaryosu.md`

Yatırımcıya gösterirken izlenecek 12–15 dakikalık metin: hangi ekran, ne
söylenecek, hangi soruya ne cevap verilecek. Testle aynı on iki adım — demo
çökerse test de kırılır, yani "demoda çalışıyordu" durumu yok.

İçinde iki bölüm bilerek var: **beklenen sorular ve dürüst cevaplar** (doğrulama
çalışması yapılmadı, yüzdelik vermiyoruz, yanlılık testi henüz yok) ve
**demoda yapılmayacaklar** (sentetik havuzu gerçek gibi göstermek, "şu adayı işe
alın" demek, cilasızlığı saklamak).

---

## Test

`kurum-test.js` 217 kontrole çıktı, `uctan-uca-test.js` 120 kontrolle eklendi.
Zincir on üç adım: **2414 kontrol, 5.7 sn.**

---

## 2026-08-09 (altıncı oturum) — görev 15-16: filtreleme, karşılaştırma, kısa liste

**2243 kontrol, hepsi yeşil.** Kurum artık havuzu daraltabiliyor, adayları yan
yana koyabiliyor ve bir kısa liste tutabiliyor.

---

## Görev 15 — filtreleme

### Alan içinde VEYA, alanlar arasında VE

`?sehir=İstanbul,Ankara&durum=active` sorgusu "(İstanbul **veya** Ankara)
**ve** aktif arayan" demektir. Tek kural gibi görünüyor ama tersi tercih
edilseydi filtreler kullanılamaz olurdu: iki şehir seçen bir kullanıcı sıfır
sonuç alırdı ve bunu bir hata sanardı. Seçenek eklemek daraltmaz, genişletir —
kutuyu işaretleyen insanın beklentisi budur.

Boyut bantları da aynı mantıkta ama ayrı sözdiziminde: `boyut=C:60-100,H:70-100`
→ "C 60–100 aralığında **ve** H 70–100 aralığında". Burada VEYA anlamsız olurdu;
kimse "ya vicdanlı ya dürüst" diye aday aramaz.

### Filtre hangi oturuma bakar

Boyut bandı adayın **son geçerli oturumuna** bakar (`SON_OTURUM`). Bu, aday
kartında gösterilen skorun geldiği yerle aynı sorgu parçası — tek bir SQL
sabitinde duruyor. İki ayrı tanım olsaydı filtre bir oturuma, kart başka bir
oturuma bakar; kurum "C ≥ 60 filtreledim ama 54 görünüyor" derdi ve haklı olurdu.

`gecersiz = 1` oturumlar (M9 — dikkatsiz oyun) hem filtrede hem kartta yok.

### Seçenekler gerçek veriden gelir

`/api/kurum/secenekler` şehir/eğitim/durum/rol/sektör listelerini **havuzdaki
gerçek sayımlarla** döndürür. Sabit bir liste göstermek kurumu havuzun içeriği
konusunda yanıltır: 19 şehir varken 81 şehir listelemek "aradığımı bulamadım"ı
"burada kimse yok"tan ayırt edilemez hale getirir.

### `enAzGuven`

İsteğe bağlı bir filtre daha: ölçüm güveni eşiğin altındaki adayları eleme.
Bilerek varsayılan **değil** — açık olsaydı, az oyun oynamış adaylar sessizce
görünmez olurdu ve kurum bunu hiç bilmezdi.

---

## Görev 16 — karşılaştırma ve kısa liste

### Karşılaştırma bir sıralama değildir

Çıktıda **toplam puan yok, kazanan yok.** Boyut başına en düşük, en yüksek ve
fark var; ayrıca farkın **anlamlı olup olmadığı**. Eşik (`KAL.karsilastirma.enAzFark`
= 8 puan) kalibrasyonla aynı dosyada duruyor, çünkü o da ölçeğe ait bir sayıdır.

Eşiğin altındaki farkı "fark" diye göstermek, ölçüm gürültüsünü karara
çevirmektir. Tabloda bunun yerine "aralarında anlamlı fark yok" yazıyor.

Ölçümü zayıf olan aday varsa (`uyariSayisi > 0`) o boyut `zayifOlculenler`
altında adıyla işaretleniyor ve `guvenilir: false` oluyor. İki adayın C'sini
karşılaştırmak, birinin C'si tek kaynaktan geliyorsa dürüst değildir.

Çıktının içinde `not` alanı var ve kısaltılamaz: *karşılaştırma bir sıralama
değildir.* Kuruma tabloyu verirken tablonun ne olmadığını söylemezsek, tablo
kendi başına bir sıralama gibi okunur.

**2–5 aday sınırı** keyfi değil: 2'nin altında karşılaştırma yok, 5'in üstünde
tablo okunamaz hale gelir ve kurum yine tek sayıya bakmaya başlar.

### Kısa liste kuruma aittir, kullanıcıya değil

`UNIQUE(kurum_id, aday_id)`. Aynı kurumdaki iki kişi aynı pozisyona bakıyorsa
birbirinin listesini görmeli — kişiye bağlasaydık aynı aday iki kez
değerlendirilir, kimin neyi elediği kaybolurdu. Kimin eklediği (`ekleyen_id`)
yine de saklanıyor, hesabı verilebilsin diye.

Tekrar ekleme hata değil, sessizce aynı satırdır (idempotent) — panelde iki kez
tıklamak bir hata mesajı üretmemeli.

### Rıza geri çekilirse kısa listeden düşer

`kisaListe()` sorgusu `HAVUZ_SART` ile birleşiyor. Aday havuz rızasını geri
çekerse kurumun kısa listesinden **kaybolur**; satır veritabanında durur ama
görünmez. Rızayı geri çekmenin kurumun kaydettiği bir listede işe yaramaması,
rızayı anlamsız kılardı.

---

## Panel

Havuz ekranında filtre paneli (çoklu seçim kutuları + boyut bantları + filtre
sayacı + temizle), satır seçimi, seçilenleri karşılaştır ve kısa listeye ekle;
ayrı bir "kısa liste" sekmesi; karşılaştırma tablosundan tek adayın kurum
raporuna geçiş.

Panel doğrulaması (canlı sunucu, 100 örnek aday):

```
havuz: 71
seçenekler — şehir 19 · rol 14
active + C yüksek: 7 / 71
karşılaştırma: Ece Özdemir | Aslı Şimşek | Barış Kılıç
  güvenilir boyutlar: H,E,X,A,O
  anlamsız fark: C
kısa liste: Aslı Şimşek, Ece Özdemir
```

C boyutunun "anlamsız fark" çıkması beklenen bir sonuç: kalibrasyonda C'nin
kazancı en yüksek olan boyut, dolayısıyla üç adayın C'si birbirine yakın
düştüğünde eşik doğru davranıp farkı reddediyor.

---

## Test

`kurum-test.js` 166 kontrole çıktı. Yeni denetlenenler: alan içi VEYA / alanlar
arası VE, boyut bandının son geçerli oturuma bakması, geçersiz oturumun
filtreye girmemesi, seçenek sayımlarının gerçek olması, kısa listenin
idempotent olması, rıza geri çekilince kısa listeden düşmesi, karşılaştırmanın
2–5 sınırı, toplam puan üretmemesi ve zayıf ölçümü işaretlemesi.

Toplam: **2243 kontrol, 12 adım, 5.8 sn.**

---

## 2026-08-08 (beşinci oturum) — görev 13-14: kurum raporu ve kurum paneli

**2174 kontrol, hepsi yeşil.** Sistem artık iki taraflı: aday oynuyor, kurum
havuzu görüyor.

---

## Görev 13 — kurum raporu

### Neden ayrı bir belge

İki izleyici, iki sözleşme:

| | Aday raporu | Kurum raporu |
|---|---|---|
| Dil | nitel, sayısız | sayısal, konum verir |
| Ton | yalnız güçlü yan | **bedel ve gerilim de** |
| Boyut adı | geçmez (M11) | geçer |
| Amaç | kendini tanımak | karşılaştırılabilirlik, savunulabilirlik |

Aynı şablonu ikisine vermek ikisini de bozar: aday sayı görüp etiketlenir,
kurum karar veremeyeceği kadar yumuşak bir metin alır.

### Üç sert kural, üçü de testli

**1. "İşe alınmalı / alınmamalı" demez.** Rapor bir karar değil, bir girdi
üretir. Eşik koymak kurumun işi ve sorumluluğudur — bu, raporun içinde de
yazıyor. `kurum-test.js` boyut metinlerinde karar dili arıyor; `savunulabilirlik`
bloğu bilerek dışarıda, çünkü orada bu kelimelerin geçmesi *gerekiyor*.

**2. Yaş aralığı kuruma gitmez.** Adaya yazılı olarak "yalnızca testin adil
çalıştığını denetlemek için; kuruma iletilmiyor" dendi. `server/kurum-rapor.js`
o alanı hiç okumuyor; test hem alan adını hem beş olası değeri ayrı ayrı arıyor.

**3. Yüzdelik denmez.** Norm havuzu yok (B5). Karşılaştırma yalnızca "bu
havuzdaki N adaya göre" ve raporda öyle etiketli. On adaydan az havuzda konum
hiç söylenmiyor — az örnekte konum söylemek yanıltıcı.

### İçerik

Her boyut için: skor, **ne ölçtüğü**, yüksek/düşük okuması, **bedeli**, bu
havuzdaki konumu, güven, tutarlılık (M10), kaç oyundan ölçüldüğü ve varsa
uyarılar (düşük güven / kaynakları ayrışmış / tek kaynak).

Ayrıca `savunulabilirlik` bloğu — kısaltılamaz: *bu ne değildir*, *nasıl
ölçüldü*, *bilinen sınırlar*. Kuruma ne vermediğimizi söylemeden ne verdiğimizi
söylemek yanıltıcı olur.

---

## Görev 14 — kurum paneli

`panel/` → `dist/panel.html`. **Ayrı sayfa, bilerek:** panelin JavaScript'i
adayın tarayıcısına hiç inmez, aday arayüzü de panele. `build.js` artık iki
sayfa derliyor.

### Kurum kimliği aday kimliğinden ayrı

Ayrı tablo (`kurum`, `kurum_kullanici`), ayrı çerez (`gh_kurum`), ayrı
doğrulama zinciri. Tek kimlik tablosu + "kurum mu" bayrağı kullansaydık, bir
adayın kurum uçlarına erişimi tek bir bayrak kontrolüne kalırdı — ve o kontrol
bir gün unutulur. Test aday jetonuyla kurum uçlarını denemeyi ayrıca yapıyor.

Giriş yine şifresiz sihirli bağlantı, yine yalnız SHA-256 özeti saklanıyor,
kayıtlı olmayan e-posta yine aynı cevabı alıyor (kurum listesi de sızmamalı).

### Havuzda kim görünür

Tek bir yerde tanımlı (`HAVUZ_SART`) ve üç şartı birden ister:

1. havuz rızası verilmiş **ve geri çekilmemiş**
2. e-posta doğrulanmış
3. en az bir **geçerli** oturum var (M9 bayrağı yanmamış)

Üçü ayrı sebeplerle: rıza hukuki, doğrulama havuzun sahiciliği, geçerlilik
ölçümün kendisi. Tanım tek yerde çünkü sayım ile listeleme aynı tanımı kullanmak
zorunda — iki yerde tutulsaydı "247 aday" der, 231 gösterirdik.

Örnek veride 100 adayın **71'i** havuzda görünüyor; gerisi rıza ya da doğrulama
şartını sağlamıyor. Bu kasten: filtrenin çalıştığı panelde görülebilsin.

Havuzda olmayan aday için **404** dönüyor, 403 değil — rızası olmayan bir adayın
varlığı bile sızmamalı.

### Kimin hangi profili açtığı kayda geçiyor

`kurum_goruntuleme` tablosu. KVKK tarafında hesabı verilebilir olmalı.

---

## Test zinciri

| Test | Kontrol |
|---|---|
| `dom-test.js` | 66 |
| `bot-test.js` | 1063 |
| `hiz-test.js` | 37 |
| `sim-test.js` | 459 |
| `kal-test.js` | 79 |
| `ornek-test.js` | 73 |
| `kurum-test.js` | 97 |
| `server-test.js` | 28 |
| `db-test.js` | 118 |
| `api-test.js` | 111 |
| `akis-test.js` | 43 |
| **toplam** | **2174** |

### Denemek için

```bash
node db-kur.js && node ornek-veri.js && node server.js
# aday : http://127.0.0.1:8787/
# kurum: http://127.0.0.1:8787/panel.html   (panel@ornek.gh)
```

### Güncellenen belgeler

`panel/` (yeni), `server/kurum-rapor.js`, `server/db/kurum.js`,
`server/routes/kurum.js`, göç `005-kurum.sql`, `kurum-test.js` (yeni),
`build.js` (iki sayfa), `SOZLESME.md` (beş yeni kural), `README.md`,
`GOREVLER.md` (13-14 `[x]`), `ROADMAP.md` (C1/C2 notu).

---

## 2026-08-08 (dördüncü oturum) — görev 11-12: M10 iç tutarlılık, 100 örnek aday

**2077 kontrol, hepsi yeşil.**

---

## Görev 11 — M10: iç tutarlılık göstergesi

### Yer tutucu gerçek ölçüye çevrildi

`GH.Hexaco.consistency` bir yer tutucuydu: bir boyutu besleyen **bütün**
metriklerin varyansına bakıyordu. Bu yanlış soruydu — aynı oyunun iki metriği
arasındaki fark, iki ayrı oyun arasındaki farkla aynı şey değildir.

Yeni ölçü (`GH.Hexaco.tutarlilik`) **kaynak = oyun** kabul ediyor: her oyunun o
boyut hakkındaki kendi ağırlıklı tahmini çıkarılıyor, sonra tahminler arasındaki
ağırlıklı sapma ölçülüyor. M2'nin sorduğu soru tam buydu — *"aynı boyutu
besleyen farklı oyunlardaki metrikler birbiriyle uyuşmuyorsa yöntem varyansı
baskındır."* Tutarlılık, o sorunun **kişi düzeyindeki** cevabı.

### Güvenden ayrı bir ölçü

| | Soru | Nerede |
|---|---|---|
| **Güven** | Kaç ölçüm oluştu? | `boyut_skoru.guven` |
| **Tutarlılık** | Oluşanlar aynı şeyi mi söylüyor? | `boyut_skoru.tutarlilik` (göç 004) |

Bir boyut tam güvenle ölçülüp yine de tutarsız olabilir; test bunu ayrıca
kuruyor ve doğruluyor.

`kaynak_sayisi` da saklanıyor: 2 kaynaktan 0.5 ile 4 kaynaktan 0.5 aynı şey
değil. **NULL geçerli bir değer:** o boyutu tek oyun ölçmüşse "kaynaklar
uyuşuyor mu" sorusu sorulamaz. 0 yazmak "uyuşmuyor" demek olurdu — eksik ölçümü
0.5 ile doldurmakla aynı hata.

Altı boyutun **hepsi** en az iki oyundan ölçülebiliyor; bu doğrudan M4'ün
karşılığı ve test bunu şart koşuyor.

### Eşik nasıl seçildi

Sentetik nüfusta eşiğe göre işaretlenen oyuncu payı:

| eşik | işaretlenen |
|---|---|
| 0.60 | %86 |
| 0.50 | %47 |
| **0.45** | **%23** |
| 0.40 | %8 |

**0.45 seçildi.** Herkese çıkan uyarı uyarı değildir, gürültüdür ve okunmaz
hale gelir; %2'ye düşen eşik ise gerçek tutarsızlığı kaçırır. Eşik, uyarının
**okunabilir kaldığı** yerde. Gerçek veri gelince (M12) yeniden bakılacak.

### Rapor açıkça söylüyor

Aday raporu tutarsızlığı ayrı bir kutuda bildiriyor: *"Bir alanda oyunlar
birbirinden farklı şeyler söyledi. O kısmı temkinli yazdık."* **Boyutun adı
verilmiyor** (M11) — söylenen şey ölçümün sınırı, kişi hakkında bir yargı değil.

---

## Görev 12 — 100 örnek aday

`node ornek-veri.js` → 100 sentetik aday + 100 oturum + 100 rapor, 0.4 saniyede.

### Metrikler uydurulmuyor, oynanıyor

Her oturum `sim-oyuncu.js` ile **gerçek oyun mantığından** geçiyor: bot altı
oyunu sonuna kadar oynuyor, metrikler oradan çıkıyor. Rastgele sayı üretilseydi
kurum paneli var olmayan bir dağılımın üzerine kurulurdu.

### Kimlik ile davranış tutarlı

Önce gizli altı özellik çekiliyor; davranış ondan türüyor (M6 üreticisi), **rol
ailesi tercihi de ondan etkileniyor**. Yani "titiz olduğu için kalite rolü
arayan" birileri havuzda gerçekten var. Tercihe gürültü de ekleniyor — gerçekte
insanlar kendi örüntülerini bilmez, herkesin kendine en uygun rolü araması
gerçekçi olmazdı.

### Dağılım

| | ort | ss | aralık |
|---|---|---|---|
| H | 52.4 | 11.6 | 22–85 |
| E | 52.1 | 16.6 | 7–80 |
| X | 49.9 | 13.8 | 19–86 |
| A | 53.5 | 12.2 | 16–73 |
| C | 51.7 | 15.7 | 12–86 |
| O | 48.4 | 15.7 | 4–77 |

14 rol ailesinin tamamı, 19 şehir, beş eğitim seviyesi, üç durum, beş yaş
aralığı temsil ediliyor. Test "hepsi ortalama" bir havuzu reddediyor: her
boyutta ss ≥ 8, en düşük ≤ 30, en yüksek ≥ 70 şartı var. Tekdüze bir havuz
kurum panelini tasarlamaya yaramaz — filtre hep aynı sonucu döndürür ve tasarım
hatası görünmez.

### Örnek veri gerçekten ayrılabiliyor

Bu, görevin en kritik parçası. Ayrılamayan örnek veri havuz sayısını, norm
hesabını ve kuruma verilen sözü sessizce yalan yapar.

- Bütün kayıtlar `ornek=1`
- E-postalar **var olmayan** `@ornek.gh` alanında — yanlışlıkla posta gitmesin
- `--sil` yalnız örnekleri götürüyor; test aynı veritabanına gerçek bir aday
  ekleyip **silmenin ona dokunmadığını** doğruluyor
- Aynı tohum aynı havuzu veriyor — demo tekrarlanabilir

Havuzdakilerin %85'i doğrulanmış, %88'i havuz rızası vermiş: kuruma sunulan
"aktif aday" sayımının doğrulanmamışları dışarıda bıraktığı panelde görülebilsin
diye kasten hepsi değil.

---

## Test zinciri

| Test | Kontrol |
|---|---|
| `dom-test.js` | 66 |
| `bot-test.js` | 1063 |
| `hiz-test.js` | 37 |
| `sim-test.js` | 459 |
| `kal-test.js` | 79 |
| `ornek-test.js` | 73 |
| `server-test.js` | 28 |
| `db-test.js` | 118 |
| `api-test.js` | 111 |
| `akis-test.js` | 43 |
| **toplam** | **2077** |

### Güncellenen belgeler

`ornek-veri.js` ve `ornek-test.js` (yeni), göç `004-tutarlilik.sql`,
`SOZLESME.md` (güven/tutarlılık ayrımı, örnek veri kuralı), `README.md`,
`GOREVLER.md` (11-12 `[x]`), `ROADMAP.md` (M10 satırı).

---

## 2026-08-08 (üçüncü oturum) — görev 9-10: M7 kalibrasyon, M9 dikkatsizlik tespiti

**1969 kontrol, hepsi yeşil.**

---

## Görev 9 — M7: kalibrasyon

### Sabitler tek yerde

`src/35-kalibrasyon.js` eklendi. Ölçümün **ölçeğini** belirleyen her sayı orada;
oyunun **mekaniğini** belirleyen sayılar (kaç tur, kaç saniye, kaç karo) oyun
dosyasında kaldı. Ayrım şu soruyla yapılıyor: *bu sayıyı değiştirirsem oyun mu
değişir, yoksa aynı oyunun ürettiği sayı mı?*

Oyunlar artık `Object.assign({}, GH.KAL.<oyun>, {...})` ile kuruluyor; aynı
sabiti iki yerde tutmak imkânsız. `kal-test.js` bunu ayrıca denetliyor.

### Asıl bulgu — boyutlar farklı yerlerde oturuyordu

M6, C'nin nüfusun %90'ını **21 puanlık** bir aralığa (66–87) sıkıştırdığını
göstermişti. Sebep gain değildi: motor her boyutun ham ortalamasını **0.5**
varsayıyordu, oysa gerçek ham ortalamalar C 0.691, H 0.725, A 0.537 idi. Yani
C'nin çıktısı yapısal olarak ölçeğin üst yarısına hapsolmuştu.

Motora **boyut başına merkez ve kazanç** eklendi:

```
skor = 0.5 + (ham − merkez[boyut]) × boyutKazanci[boyut]
```

`node kal-ayarla.js 800` bu iki tabloyu sentetik dağılımdan **türetiyor** ama
dosyaya kendisi **yazmıyor** — kalibrasyon sabiti ürünün en sessiz kararıdır;
otomatik yazılırsa kimse bakmaz ve neden değiştiği kaybolur.

Sonuç (gerçekçi nüfus, n=1000):

| | önce | sonra |
|---|---|---|
| C — nüfusun %90'ı | 66–87 (21 puan) | 26–75 (49 puan) |
| C — erişilebilir aralık | 44 puan | 96 puan |
| E — erişilebilir aralık | 58 puan | 79 puan |
| Tüm boyutlar — ortalama | 44–80 arası dağınık | hepsi ~50 |
| Tüm boyutlar — ss | 6.2–20.9 | ~15 |
| Uçlarda kümelenme | H %7.8 | hepsi ≤ %1.5 |

⚠️ **Bu sayılar sentetiktir.** Gerçek norm havuzu geldiğinde (B5) yeniden
hesaplanacak. Bu yüzden çıkan sayıya **yüzdelik denmez** — 0-100 arası bir
konumdur. `SOZLESME.md`ye kural olarak yazıldı.

### Yol boyunca düzeltilen iki hata

**1. Ölçüm yokken nötr değer kaymıştı.** Merkez dönüşümü ham 0.5'i de
geçiriyordu; hiç ölçüm oluşmamış bir boyut C'de 50 yerine 27 gösteriyordu —
yani ölçülmemiş biri hakkında ölçülmüş gibi bir iddia doğuyordu. Artık
`wsum = 0` ise sonuç doğrudan 50.

**2. Sunucu kalibrasyonsuz skorluyordu.** `server/motor.js` elle tutulan bir
dosya listesi (`20-core` + `40-hexaco`) kullanıyordu; kalibrasyon 35'e taşınınca
liste eskidi ve sunucu sessizce yanlış skorladı. Kural tersine çevrildi:
**arayüz akışı dışında `src/` içindeki her şey yüklenir.** Yan fayda: sunucu
artık oyunların tasarlanan sürelerini de görüyor, ki M9 buna dayanıyor.
`db-test.js` açılışta motorun tam yüklendiğini denetliyor.

### Kalan zayıflık — kayıtlı

**E'nin geri okuması r = 0.34.** Merkez/kazanç bunu düzeltmez; E'nin ağırlığının
bir kısmı başka oyunların davranışından geliyor (`x_stage`, `c_verify`,
`c_persist`). Bu bir sözleşme sorusudur, kalibrasyon sorusu değil — ve gerçek
cevabı M12'dir. Çapraz ağırlıkları simülasyona bakarak kesmek, motoru
simülasyona uydurmak olurdu.

---

## Görev 10 — M9: dikkatsiz oyun tespiti

`src/48-dikkat.js`. Dikkatsiz oyun sessiz bir zehirdir: metrikler üretilir,
skor çıkar, rapor makul görünür — ama içindeki sayı bir davranış değil
gürültüdür. Havuza girince norm hesabını, yanlılık analizini ve kuruma verilen
sözü birden bozar.

### Duruş

Bayrak bir **suçlama değil**. "Bu kişi yalancı" demez; "bu oturum güvenilir bir
ölçüm üretmedi" der. Karşılığı ceza değil **tekrar oynama önerisi**. Veri de
silinmez: ham metrikler saklanır, yalnız işaretlenir. Yanlış pozitifte
kaybedilen bir rapordur, bir insanın kaydı değil.

### Üç işaret

| İşaret | Ne demek |
|---|---|
| `hizli` | Oyunlar tasarlanan sürenin %35'inin altında bitmiş — karara vakit ayrılmamış |
| `sifirVaryans` | Varyans metrikleri tavana yapışık: turdan tura hiç değişmemiş |
| `eksikOlcum` | Metriklerin %30'undan fazlası hiç oluşmamış |

**Tek işaret yetmez** — eşik iki bağımsız işarettir. Bir işaret dikkatli ama
tuhaf bir oyuncuda da yanabilir; ikisi birden yanmaz. İstisna: ölçümlerin
%60'ından fazlası oluşmamışsa (`eksikOlcumAgir`) tek başına yeter — hiç
oynanmamış bir oturumdan rapor çıkmamalı.

Tasarlanan süreler oyunun **kendi CFG'sinden** okunuyor, kopyalanmıyor.

### Sunucu kendi hesaplıyor

`/api/oturum` istemcinin bayrağını okumuyor; aynı hesabı sunucu yapıyor
(`motor.dikkat`). Skor uyuşmazlığıyla birleşiyor ve `gecersizSebep` sütununa
işaretler yazılıyor.

### Ön yüz

Geçersiz oturumda rapor **gösterilmiyor**; yerine gerekçeleriyle birlikte
tekrar oynama ekranı çıkıyor. Ölçtüğü boyutun adı burada da geçmiyor (M11).

### Test

`bot-test.js`e **dikkatsiz oyuncu** eklendi: her oyunda ilk mümkün eylemi
anında yapan, hiç değişmeyen bir bot. Test iki yönlü — dedektörün
yakalamayanı işe yaramaz, **herkesi yakalayanı daha kötüdür**:

- dikkatsiz bot yakalanıyor (`hizli`, `sifirVaryans`)
- dört normal profilin hiçbiri yakalanmıyor
- boş oturum yakalanıyor
- her işaretin TR ve EN gerekçe metni var

`akis-test.js` uçtan uca doğruluyor: dikkatsiz oturumda rapor ekranına
gidilmiyor, rapor içeriği sızmıyor, ama oturum yine veritabanına yazılıyor,
geçersiz işaretleniyor ve **33 ham metrik saklanıyor**.

---

## Test zinciri

| Test | Kontrol |
|---|---|
| `dom-test.js` | 66 |
| `bot-test.js` | 1040 |
| `hiz-test.js` | 37 |
| `sim-test.js` | 459 |
| `kal-test.js` | 79 |
| `server-test.js` | 28 |
| `db-test.js` | 105 |
| `api-test.js` | 111 |
| `akis-test.js` | 43 |
| **toplam** | **1969** |

### Güncellenen belgeler

`src/35-kalibrasyon.js` ve `src/48-dikkat.js` (yeni), `docs/m6-simulasyon.md`
(yeni kalibrasyonla yeniden üretildi), `SOZLESME.md` (dosya yapısı, kalibrasyon
kuralı, sentetik merkez uyarısı), `README.md`, `GOREVLER.md` (9-10 `[x]`),
`ROADMAP.md` (M7 ve M9 satırları).

---

## 2026-08-08 (ikinci oturum) — görev 8: M6 simülasyon bataryası

1000 sentetik oyuncu üretildi, her biri altı oyunu gerçek oyun mantığıyla
sonuna kadar oynadı, skor dağılımı çıkarıldı. **1850 kontrol, hepsi yeşil.**

Çıktı: `docs/m6-simulasyon.md` — **elle yazılmaz**, her koşuda `sim-rapor.js`
tarafından yeniden üretilir. Rakamlar koddan ayrışamaz.

```bash
node sim.js 1000 --yaz        # bataryayı koş, raporu yaz
node sim.js 200 --nufus=duzgun
```

### İki nüfus

| Nüfus | Nasıl | Neyi ölçer |
|---|---|---|
| **gerçekçi** | Gizli altı özellik normal dağılımdan; davranışlar onlardan gevşek ve gürültülü eşlemeyle | Havuzun gerçekte neye benzeyeceği |
| **düzgün** | Her davranış bağımsız, düzgün dağılımlı | Motorun **erişebildiği** aralık — burada da dar çıkan boyut, nüfusun değil motorun sorunudur |

### Yol boyunca bulunan asıl mesele — ölçtüğümüz şey motor muydu, bot muydu

İlk koşu felaket görünüyordu: X'te %29 tavan kümelenmesi, 1000 kişiye 16 farklı
değer, metriklerin yarısı 0 veya 1'e yapışık.

Sebep motor değildi. Bot **eşikle** karar veriyordu (`p.verify > 0.5`), yani
sürekli bir eğilim ikili bir davranışa çöküyordu: herkes ya hep fener tutuyor
ya hiç tutmuyordu. Ölçtüğümüz şey motorun değil **botun** çözünürlüğüydü.

Bot olasılıklı hale getirilince (0.6 eğilim → kutuların kabaca %60'ında fener)
tavan kümelenmesi X'te %29'dan **%1.8**'e, H'de %26.6'dan **%3.7**'ye düştü.
Yani ilk koşudaki rakamların büyük kısmı testin kendi kurgusuydu. Bunu bulgu
diye raporlamak, M5'te yakalanan hatanın aynısı olurdu.

### İki bot, bilerek ayrı

Olasılıklı botu doğrudan `bot-oyuncu.js`ye koymak **M5'i kırdı**: hız testinde
yavaş ikiz, oyun durumu kaydığı için farklı kararlar almaya başladı ve test
ölçümün değil kendi kurgusunun duyarlılığını ölçer hale geldi. Rastgeleliği
karar kimliğine bağlamak (akan üreteç yerine `karma(tohum, etiket, tur)`)
gerekliydi ama yetmedi.

Ayrım şöyle çözüldü:

- **`bot-oyuncu.js` — sabit politikalı.** 0.6 eğilim "evet" demektir, hep.
  `bot-test.js` ve `hiz-test.js` bunu kullanır. M5'in şartı budur: ölçtüğü şey
  karar değil el hızıdır, ikizlerin kararları birebir aynı kalmalıdır.
- **`sim-oyuncu.js` — olasılıklı nüfus botu.** Yalnız simülasyon kullanır.
  Ayrıca gerçek insanın üç özelliği var: turdan tura oynaklık, ara sıra hata
  (`slip`), gözetim altında davranış kayması (`watchShift`), ve nabızda
  pencereyi kaçırma (`overshoot` — kimse kaybetmezse `n_reactivity` hiç
  ölçülemez ve E'nin en güçlü kaynağı ölü kalır).

İki dosya ayrı ama **aynı 33 metriği üretmek zorunda**; `sim-test.js` bunu her
koşuda denetliyor. Ayrışırlarsa test kırılır.

### Bulgular (M7'nin girdisi)

Rapor bulguları otomatik türetiyor — belge kendi rakamıyla çelişemesin diye.
Gerçekçi nüfusta (n=1000) tetiklenenler:

1. **E** düşük çözünürlüklü: 1000 kişiye 47 farklı değer.
2. **E** kurguya konan özelliği **zayıf geri okuyor (r = 0.21)**. Koyduğumuzu
   bile bulamıyorsak gerçek insanda hiç bulamayız. En ciddi bulgu bu.
3. **C** dar yayılıyor (ss 6.4) ve nüfusun %90'ını **21 puanlık** bir aralığa
   sıkıştırıyor (66–87).
4. **C** düşük çözünürlüklü: 38 farklı değer.

Erişilebilir aralık (düzgün nüfus) ayrıca ölçüldü — motor 0'a ve 100'e
gidebiliyor mu:

| Boyut | ulaşılan aralık | kayıp |
|---|---|---|
| A | 2–93 | 9 puan |
| O | 6–94 | 12 puan |
| H | 26–98 | 28 puan |
| **X** | 34–98 | **36 puan** |
| **E** | 19–77 | **42 puan** |
| **C** | 54–98 | **56 puan** |

C fiilen 54'ün altına inemiyor: rapor kullanmadığı bir ölçekle konuşuyor.

Metrik düzeyinde işaretlenenler arasında `k_precision` (ss 0.01 — neredeyse
sabit), `k_restraint` (%95.9 tavana yapışık), `n_reactivity` (%52.4 hiç
ölçülemiyor) ve `x_novelty` (yapısı gereği ikili: gitti/gitmedi) var.

**M6 ölçer, M7 ayarlar.** Bu bulgular M7'nin girdisidir; bu görevde hiçbir
kalibrasyon sabiti değiştirilmedi — sıra bozulmasın diye.

### Test zinciri

| Test | Kontrol |
|---|---|
| `dom-test.js` | 66 |
| `bot-test.js` | 1023 |
| `hiz-test.js` | 37 |
| `sim-test.js` | 459 |
| `server-test.js` | 28 |
| `db-test.js` | 92 |
| `api-test.js` | 111 |
| `akis-test.js` | 34 |
| **toplam** | **1850** |

`sim-test.js` bir kalibrasyon testi değildir — "dağılım güzel mi" diye sormaz,
o M7'nin işi. Bataryanın **ölçebilir durumda kaldığını** denetler: sentetik
oyuncu üretiliyor mu, altı oyunu bitirebiliyor mu, 33 metrik geliyor mu, aynı
tohum aynı sonucu veriyor mu, iki bot aynı sözleşmeyi üretiyor mu.

### Güncellenen belgeler

`docs/m6-simulasyon.md` (yeni, üretilen), `SOZLESME.md` (dosya yapısı, iki bot
kuralı), `README.md`, `GOREVLER.md` (görev 8 `[x]`), `ROADMAP.md` (M6 satırı).

---

## 2026-08-08 — görev 4-5-6-7: ön yüz bağlandı, şifresiz giriş, M5 ve M4 kapandı

Dört görev tek oturumda. Sonuç: **1392 kontrol, hepsi yeşil.**

---

## Görev 4 — ön yüz API'ye bağlandı

Veri artık tarayıcı hafızasında değil, veritabanında.

**Hiçbir yazma doğrudan yapılmıyor.** `src/25-api.js` bir **yerel kuyruk**
kuruyor: her iş önce yerel depoya yazılıyor, sonra gönderilmeye çalışılıyor.
Aday 20 dakika oynadıysa o emek ağ koptu diye çöpe gitmemeli.

- Kuyruk **sıralı ve tek yönlü.** `oturum` işi `adayId`'yi `kayit` işinin
  cevabından alır; gövdedeki `'@adayId'` yer tutucuları gönderim anında çözülür.
  Baştaki iş takılırsa arkası bekler — **atlanmaz**. Veriyi kaybetmek, geç
  göndermekten kötüdür.
- **4xx'te kuyruk durur, iş atılmaz.** Tekrar denemek sonucu değiştirmeyecekse
  de veri silinmez; hata görünür kalır.
- **Tekrar gönderim mükerrer kayıt açmıyor.** Oturuma tarayıcıda üretilen bir
  `istemciAnahtari` eşlik ediyor (göç 002, benzersiz indeks). Cevabı kaybolan
  bir istek tekrar denendiğinde sunucu var olan oturumu döndürüyor. Rapor da
  aynı sebeple bir kez üretiliyor: yayımlanmış doğrulama kodu değişmemeli.
- **Ön yüz sunucuya bağımlı değil.** Sunucu hiç yoksa oyun yine oynanır, rapor
  yine görünür. Rapor kodu o durumda "kesinleşmedi" diye işaretlenir.

**Düzeltilen kusur:** ilk sürümde tekrar denemeler sınırsızdı. Arka plandaki
sekme boşuna çalışıyor, sayfayı barındıran süreç hiç bitmiyordu. Artık altı
denemeden sonra bekleniyor; `online` olayı ya da sayfanın yeniden açılması
devam ettiriyor. Veri kaybı yok, yalnız bekleme var.

**`akis-test.js`** eklendi: jsdom + gerçek sunucu. Sunucu **kapalıyken** oyun
oynanıyor, kuyruğun yerel depoda durduğu ve metriklerin içinde olduğu
doğrulanıyor, sonra ağ açılıp her şeyin gittiği gösteriliyor. 34 kontrol.

---

## Görev 5 — şifresiz giriş (sihirli bağlantı)

Tek kullanımlık, 15 dakikada sönen anahtar. Lokalde e-posta yerine konsola ve
ekrana basan sahte gönderici (`server/gonderici.js`); A8 geldiğinde yalnızca o
dosyanın içi değişecek.

**İki kod karıştırılmıyor** (ROADMAP kuralı, testle denetleniyor):
rapor doğrulama kodu halka açık ve profili açmaz; giriş anahtarı gizli, tek
kullanımlık ve süreli. Test, doğrulama koduyla giriş denemesinin reddedildiğini
ayrıca kontrol ediyor.

Kararlar:

- **Ne anahtarın ne jetonun kendisi saklanıyor — yalnızca SHA-256 özeti.**
  Veritabanı dosyası sızarsa (yedek, disk, çalıntı laptop) kimse kimsenin
  hesabına giremesin.
- **E-posta sayımı sızmıyor.** `/api/giris-iste`, kayıtlı da olmayan da olsa
  aynı cevabı veriyor. Yoksa uç, "bu e-posta sistemde var mı" sorusunu herkese
  cevaplayan bir araca dönerdi.
- **Kayıtlı e-posta yabancıya kimlik vermiyor.** Kayıt ucu yeni adayda 'oyun'
  jetonu veriyor; var olan e-postada da verseydi, adresi bilen herkes o profile
  erişirdi. Kayıtlı e-posta + jeton yoksa cevap "giriş bağlantısı gönderildi"
  oluyor, adayId dönmüyor.
- **İki katman.** `oyun` jetonu = e-posta doğrulanmamış, aday kendi oturumunu
  yazıp raporunu görebilir. `giris` jetonu = sihirli bağlantı kullanıldı,
  e-posta doğrulandı. Kuruma sunulan "aktif aday" sayısına ikincisi girecek.
- **Yetkisiz erişimde 403, 404 değil.** "Aday yok" ile "yetkin yok" aynı cevabı
  veriyor; yoksa ID'lerin varlığı 404/403 farkından öğrenilirdi.
- Anahtar URL'de kalmıyor: `#giris=…` tüketilince adres çubuğundan siliniyor.
- Yeni anahtar istendiğinde eskiler yanıyor.

`CFG.kimlikDogrulamaVar` **true** oldu; görev 3'te konan açık okuma kilidi
kalktı. Kontrol silinmedi bilerek — kimlik katmanı geri alınırsa ya da yeni bir
uç doğrulamasız eklenirse bayrağı `false` yapmak sunucuyu tekrar loopback'e
hapseder.

---

## Görev 6 — M5: hızdan bağımsızlık denetimi

**En ciddi bulgu bu oturumun.**

`hiz-test.js` bot ikizleri kullanıyor: kararlar birebir aynı, eller farklı
(200 / 400 / 700 ms gecikme, dört profil, aynı tohum).

Denetim **on metrikte** hıza duyarlılık buldu. Boyut skorlarındaki kayma:

| Profil | Önce | Sonra |
|---|---|---|
| cesur | 9 puan | 0 |
| temkinli | **35 puan** | 0 |
| dengeli | 11 puan | 0 |
| acelesiz | **37 puan** | 0 |

Yani aynı kararları veren yavaş bir aday, Özdisiplin'de 98 yerine 63 alıyordu.
En kötüsü `c_accuracy`: süresi dolan kutular yanlış sayıldığı için doğruluk
1.00'dan 0.50'ye düşüyordu. Bu bir hata değil, **sistematik bir yanlılıktı** —
ve tepki hızı yaşa, cihaza ve motor beceriye bağlı olduğu için doğrudan
ayrımcılık davasının konusu.

Düzeltmenin üç biçimi:

1. **Gecikmeyi düş.** `GH.Hiz` eklendi: stratejik olmayan eylemlerden
   ("başlamak için dokun") kişisel el gecikmesi ortancası toplanıyor ve zamana
   bakan her hesaptan düşülüyor. Örnek yalnızca seçim içermeyen anlardan
   alınıyor — stratejik bir bekleyişten örnek almak, ölçmek istediğimiz kararı
   temele karıştırırdı.
2. **Pencereyi kişiye göre aç.** `nabiz`in uyarı penceresi ve `sira`nın kutu
   süresi herkese kendi gecikmesi kadar uzuyor. Kararın zorluğu sabit kalıyor,
   eli yavaş olan cezalandırılmıyor.
3. **Yeniden tanımla.** `x_initiative`ten "ne kadar çabuk kımıldadı" terimi,
   `x_roam`dan "kat edilen mesafe" terimi kaldırıldı — ikisi de hız ölçüyordu.
   `c_persist` bir **değişim skoruna** çevrildi (baskı artınca özen düştü mü).
   `x_crowd`/`x_stage` süre payından **ziyaret payına**, `x_solitude` mutlak
   saniyeden kişinin kendi duraklamalarına göre **sıralamaya** geçti.

`docs/metrics.md`'ye **33 metriğin tamamı için kayıt** eklendi: duyarlı mıydı,
ne yapıldı. Sonuç: **duyarlı metrik 0**, boyut kayması en fazla 1 puan.

**Test kusuru da bulundu ve düzeltildi.** İlk denemede bot aynı eylemi her tik
kuyruğa atıyordu; gecikmeli kuyrukta bu tekrarlar bir sonraki kutuya taşıp onun
kararını bozuyordu. Bot düzeltildi — yoksa ürün kusuru sanılan şey testin kendi
kurgusuydu. Aynı sebeple `kalabalik` botunun bölge dönüşü küresel saatte
tutuldu: varışa bağlansaydı yavaş ikiz farklı **kararlar** verirdi ve test,
ölçümün değil kendi kurgusunun duyarlılığını ölçerdi.

---

## Görev 7 — M4: ikincil ölçüm kaynakları

Sözleşme değişikliği: **30 → 33 metrik.**

| Yeni metrik | Oyun | Ağırlık | Ne çözüyor |
|---|---|---|---|
| `a_voice` | denge | X 1.0 | X'in %88'i `kalabalik`ten geliyordu → **%72** |
| `x_novelty` | kalabalik | O 1.0 | O'nun %87'si `kesif`ten geliyordu → **%71** |
| `o_respect` | kesif | H 0.7 · A 0.3 | H'ye **farklı mekanik türünden** kaynak |

**Ölçüt 1 — hiçbir boyut tek oyuna %80'den fazla bağlı değil.** En yüksek pay
A'da %78. Sağlandı.

**Ölçüt 2 — H en az iki mekanik türünden besleniyor.** M2'nin en incelikli
bulgusu şuydu: H yalnızca *çubuk ayarlama* mekaniğinden besleniyordu
(kasa %68 + denge %24 = %92). Oyun sayısı üçtü ama **yöntem çeşitliliği birdi**.
`o_respect` H'ye *mekânsal tercih* mekaniğinden kaynak verdi: çubuk %78,
mekânsal %22. Sağlandı.

Tasarım notları:

- `a_voice`e **A ağırlığı verilmedi, bilerek.** İtiraz etmek uyumsuzluk
  değildir; sessiz kalmak da uyumluluk değildir. İkisini karıştırmak, kendini
  savunan insanları "geçimsiz" diye ölçen bir sisteme yol açardı.
- Üç yeni davranışın da **bedeli ve ödülü yok.** İtiraz payı değiştirmiyor,
  yeni alanda ödül yok, işaretli karo açılabiliyor. Bedeli olsaydı ölçtüğümüz
  şey karakter değil kazanç hesabı olurdu.
- Üçü de **oyuncuya görünür kılındı** (itiraz çağrısı, yeni alan duyurusu,
  ◆ işaretli karolar + açıklama). Görünmezse "yapmamak" bir seçim değil,
  haberdar olmamak olur ve ölçüm geçersizleşir.

**Kayda geçen kalan zayıflık:** O'nun %96'sı hâlâ *mekânsal tercih*
mekaniğinden geliyor (kesif + kalabalik). M4'ün ölçütü sağlandı ama iş bitmedi;
bir sonraki tur O'ya `nabiz` ya da `sira` mekaniğinden kaynak aramalı.
`docs/coverage.md`de yazılı.

---

## Test zinciri

```
node test.js
```

| Test | Kontrol |
|---|---|
| `dom-test.js` | 66 |
| `bot-test.js` | 1024 |
| `hiz-test.js` | 37 |
| `server-test.js` | 28 |
| `db-test.js` | 92 |
| `api-test.js` | 111 |
| `akis-test.js` | 34 |
| **toplam** | **1392** |

Bot yükleme ve oyuncuları `bot-oyuncu.js`e taşındı; `bot-test.js` ve
`hiz-test.js` aynısını kullanıyor. İki kopya tutmak, biri değişince sessizce
ayrışırdı.

### Güncellenen belgeler

`SOZLESME.md` (33 metriklik sözleşme tablosu, M5 kuralı), `docs/metrics.md`
(üç yeni metrik + M5 hız duyarlılığı kaydı), `docs/coverage.md` (M4 sonrası
matris, mekanik türü dağılımı), `README.md`, `GOREVLER.md` (4-7 `[x]`).

---

## 2026-08-07 (dördüncü oturum) — görev 3: kayıt ve oturum API'si

GOREVLER.md'nin **3. görevi** bitti. Bir oturum artık uçtan uca API üzerinden
yazılıp geri okunabiliyor. Ön yüz henüz bağlı değil — o görev 4.

### Uçlar

| Yöntem | Yol | Ne yapar |
|---|---|---|
| POST | `/api/kayit` | e-posta ile ilk kayıt (+ isteğe bağlı havuz rızası) |
| POST | `/api/riza` | rıza ver / geri çek |
| POST | `/api/oturum` | 30 ham metrik, oyun süreleri, cihaz bilgisi |
| POST | `/api/profil` | oyunlardan sonraki kısa form |
| POST | `/api/rapor` | raporu üret, doğrulama kodunu döndür |
| GET | `/api/oturum/:id` | oturumun tamamı |
| GET | `/api/aday/:id` | aday + oturum özetleri |
| GET | `/api/dogrula/:kod` | halka açık doğrulama — profili **açmaz** |

`/api/kayit` aynı e-posta ile ikinci kez çağrılırsa yeni kayıt açmaz, mevcut
adayı döner (200; ilk kayıtta 201). Aday oynamayı yarıda bırakıp geri
geldiğinde geçmişi kopmasın diye.

### Üç karar

**1. İstemcinin gönderdiği skora güvenilmiyor.** Sunucu ham metriklerden
`server/motor.js` ile yeniden hesaplıyor. Motor ön yüzle **aynı dosya** olduğu
için sonuç birebir aynı çıkmalı; çıkmıyorsa bu ya sürüm sürüklenmesi ya
kurcalama demek. Oturum **reddedilmiyor** — aday 20 dakika oynadıysa verisi
kaybolmamalı — ama `gecersiz` bayrağıyla işaretleniyor ve kayda düşüyor.
Görev 1'de alınan Node kararının somut karşılığı bu: PHP olsaydı sunucu
skorlayamaz, istemciye inanmak zorunda kalırdı.

**2. Açık okuma kilidi.** `/api/aday/:id` ve `/api/oturum/:id` şu an kimlik
doğrulamasız. İç ID tahmin edilemez ama ROADMAP açıkça diyor: *"ID bir sır
değildir"* — erişim denetimi olarak kullanılamaz. Gerçek kapı görev 5'te
(sihirli bağlantı) geliyor. O güne kadar **sunucu loopback dışına bağlanmayı
reddediyor**: `GH_HOST=0.0.0.0 node server.js` açılışta hata verip çıkıyor.
"Sonra hallederiz"in üretime sızmasını yorumla değil, kodla engelliyoruz.
Görev 5 bitince `CFG.kimlikDogrulamaVar` true olacak ve kilit kalkacak.

**3. Üç katmanlı doğrulama, üçü de ayrı.** `server/dogrulama.js` girdinin
biçimini (tip, uzunluk, aralık), repo dosyaları iş kuralını (en fazla 3 rol,
sürümsüz rıza olmaz), veritabanı da şema kısıtını denetliyor. Biri atlansa
diğer ikisi tutuyor.

### Düzeltilen davranış — 413 cevabı okunamıyordu

Sınırı aşan gövdede bağlantı anında koparılıyordu; istemci "fetch failed"
görüyor, **neden** reddedildiğini asla öğrenemiyordu. Artık önce 413 +
`{ error: { code: "govde_buyuk" } }` yazılıyor, soket cevap gittikten sonra
kapanıyor. Ayrıca `Content-Length` bildirilmişse tek bayt okumadan reddediliyor.

### Yönlendirici büyüdü

`/api/oturum/:id` biçiminde tek seviyeli yol parametresi ve async işleyici
desteği eklendi. Yol eşleşip yöntem eşleşmediğinde 405 + `Allow` dönüyor,
404 ile karıştırılmıyor.

### Test zinciri tek komuta indi

Altı test oldu; komutu tek tek yazmak hataya açık hale geldi:

```bash
node test.js              # hepsi, ilk kırılanda durur
node test.js api db       # yalnız eşleşenler
```

Tek tek çalıştırmak hâlâ mümkün ve bir test bozulduğunda doğru yol o.

`api-test.js` eklendi: gerçek HTTP, bellekte veritabanı. 77 kontrol — omurga
(kayıt → rıza → oturum → kısa form → rapor → geri okuma) ve kenar durumlar:
bozuk JSON, yanlış içerik türü, sınırı aşan gövde, yanlış yöntem, sözleşme dışı
metrik, 0-1 dışı değer, olmayan aday, üçten fazla rol. Ayrıca doğrulama ucundan
isim/e-posta/telefon/metrik **sızmadığı** tek tek denetleniyor.

Sonuç: **66 + 921 + 28 + 87 + 77 kontrol, hepsi geçti** (33 sn).

### Güncellenen belgeler

`SOZLESME.md` (dosya yapısı, üç yeni sert kural, test komutu), `README.md`
(uç tablosu, test bölümü, durum), `GOREVLER.md` (görev 3 `[x]`).

---

## 2026-08-07 (üçüncü oturum) — görev 2: veri modeli ve şema

GOREVLER.md'nin **2. görevi** bitti. On bir tablo, göç düzeni, ince veri katmanı.

### Şema — `server/db/gocler/001-ilk-sema.sql`

| Tablo | Ne tutar |
|---|---|
| `aday` | kimlik: iç ID, e-posta, ad, telefon, şehir, eğitim, durum, yaş aralığı |
| `aday_rol`, `aday_sektor` | çoklu seçimler — satır içinde liste değil, sorgulanabilir etiket |
| `riza` | tarihli + sürümlü rıza kaydı, yalnızca eklenir |
| `oturum` | ölçüm başlığı: motor sürümü, tohum, zaman, geçersizlik bayrağı |
| `ham_metrik` | uzun biçim, satır başına bir metrik, `deger` NULL olabilir |
| `oyun_suresi`, `cihaz_bilgisi` | oyun süreleri; M8 için cihaz/giriş bilgisi |
| `boyut_skoru` | altı boyut: skor (0–100 konum), ham (0–1), güven |
| `rapor` | arketip, güven, halka açık doğrulama kodu |
| `anonim_olcum` | silme sonrası kalan; kimliğe hiçbir referansı yok |
| `sema_surumu` | göç defteri |

Şema ROADMAP'in "Veri modeli ilkeleri" bölümünü satır satır uyguluyor:

- **Anahtar iç ID, e-posta değil.** E-posta ve telefon değiştirilebilir
  alanlardır; hiçbir yabancı anahtar e-postaya bağlı değil. Testte e-posta
  değiştirilip oturumun kopmadığı gösteriliyor.
- **Metrikler adaya değil oturuma bağlı.** Aday 6–12 ay sonra tekrar oynar;
  yeni oturum eskisini ezmemeli, yoksa test-tekrar güvenilirliği kaybolur.
- **`null` metrik korunur.** Gönderilmeyen metrik atlanmaz, **NULL olarak
  yazılır** — "ölçülmedi" ile "hiç gönderilmedi" ayrımı sonradan kurtarılamaz.
- **Ham metrik tek kaynak, `boyut_skoru` türevdir.** `yenidenSkorla()` ham
  metrikten yeniden üretir; M7 kalibrasyonu ve B8 bunun üzerine gelecek.
- **Rıza yalnızca eklenir.** Geri çekme de bir satırdır. Metin sürümü zorunlu —
  sürümsüz rıza kabul edilmiyor, çünkü KVKK'da ispat yükü bizde.
- **Silme = bağı koparmak.** Ölçüm `anonim_olcum`a **yeni bir id ile** kopyalanır,
  aday satırı silinir, CASCADE gerisini götürür. Kopyada oturum id'si taşınmaz,
  tam zaman damgası yerine **ay**, tam şehir yerine **bölge** durur.
  `anonim_olcum`un hiçbir yabancı anahtarı yok — bu bir eksiklik değil, kural.

### Veri katmanı — `server/db/`

- **`driver.js` sqlite'ı bilen tek dosya.** Başka hiçbir yerde `node:sqlite`
  import edilmiyor. PostgreSQL'e geçilecek gün değişecek dosya budur;
  bu kural bozulursa geçiş "tek dosyalık iş" olmaktan çıkar.
- **Göç düzeni (A2):** `gocler/NNN-ad.sql` sırayla uygulanır, `sema_surumu`na
  yazılır, ikinci kez çalışmaz. Uygulanmış bir göç dosyası asla düzenlenmez.
- `aday.js` / `oturum.js` / `riza.js` / `silme.js` — her biri tek sorumluluklu.
  Normalleştirme (e-posta küçültme, telefon `+90`) veritabanının önünde duruyor,
  ön yüzde değil: betik, göç ve örnek veri üreteci de o kapıdan geçiyor.
- `bolge.js` — 81 il → 7 coğrafi bölge. **Yalnız anonim kayıt için**; kurum
  paneli gerçek şehirle filtreleyecek.

### `server/motor.js` — kararın ödülü tahsil edildi

Ölçüm motoru sunucuda **yeniden yazılmadı**: `server/motor.js`, `src/20-core.js`
ve `src/40-hexaco.js`'i yalıtılmış bir bağlamda olduğu gibi yükleyip
`GH.Hexaco.score`'u sunucuya açıyor. Tarayıcıda ne hesaplanıyorsa sunucuda da o
hesaplanıyor; sürüklenme fiziken imkânsız. Node kararının tek gerçek gerekçesi
buydu ve artık çalışır durumda.

Yan fayda: metrik adları sözleşmeye karşı denetleniyor. Sözleşmede olmayan bir
metrik adı veritabanına **giremiyor** — sessizce kabul edilen bir yazım hatası
havuzu bozar ve geri dönüşü yoktur.

### Bulunan ve düzeltilen hata

`src/20-core.js` içinde `engineVersion: 'hexaco-1'` yazıyordu; oysa `x_yield`
eklenirken sürüm **`hexaco-2`**'ye çıkmıştı (5 Ağustos kaydı) ve belgeler,
`docs/metrics.md` ve `docs/coverage.md` `hexaco-2` diyor. Kod tek başına geride
kalmıştı. Bu alan her oturuma yazılıyor ve **B8 toplu yeniden skorlama** ile
kuruma savunulabilirlik doğrudan buna dayanıyor — yanlış sürümle yazılmış bir
havuz yeniden hesaplanamaz. `hexaco-2` olarak düzeltildi.

### Yeni komutlar

```bash
node db-kur.js              # boş veritabanını tek komutla kurar
node db-kur.js --durum      # şema sürümü + tablo satır sayıları
node db-kur.js --sifirla    # dosyayı silip sıfırdan kurar
```

### Not — SQLite ve ağ sürücüsü

SQLite dosya kilidi (`fcntl`) ister; ağ sürücüsü, bulut klasörü ve sanal
bağlamalar bunu vermez. `driver.js` bu durumu yakalayıp ham "disk I/O error"
yerine ne yapılacağını söyleyen bir hata veriyor (`GH_DB` ile yerel yol).
WAL günlüğü de aynı sebeple denenir, olmazsa klasik günlüğe düşülür — WAL bir
hız ayarıdır, doğruluk şartı değil.

### Test zinciri beşe çıktı

`db-test.js` eklendi; tamamı bellekte (`:memory:`) çalışır, diske dokunmaz.
87 kontrol: göç düzeni, kimlik/ölçüm ayrımı, `null` korunması, sözleşme
denetimi, skorun ham metrikten yeniden üretilebilmesi, rızanın sürümlülüğü ve
**silme sonrası anonim kayıttan kişiye geri dönülemediği** (B6 bitti kriteri).

```
node build.js && node dom-test.js && node bot-test.js && node server-test.js && node db-test.js
```

Sonuç: **66 + 921 + 28 + 87 kontrol, hepsi geçti.**

### Güncellenen belgeler

`SOZLESME.md` (dosya yapısı, iki sert kural, test zinciri), `README.md`
(çalıştırma, veritabanı komutları, test, durum), `ROADMAP.md` (B1 ve B2
satırları; "29 ham sayı" → 30), `GOREVLER.md` (görev 2 `[x]`).

---

## 2026-08-07 (ikinci oturum) — görev 1: yerel sunucu iskeleti, yığın kararı Node + SQLite

GOREVLER.md'nin **1. görevi** bitti. İki parçası vardı: karar ve kod.

### Karar — PHP/paylaşımlı hosting yerine Node.js/VPS

ROADMAP'in A bölümü "Türkiye'de paylaşımlı cPanel + PHP, VPS değil" diyordu.
Reddin dayanağı şuydu: *"VPS'in tek gerçek ödülü, skorlama motorunun tarayıcıda
ve sunucuda aynı dosya olması — ve Faz 1'de bu kullanılmıyor."*

Hedef Türkiye merkezli bir VPS'e kayınca o ödül masaya geldi. Yeni yığın
**Node.js + SQLite**:

- **Skorlama motoru iki kez yazılmaz.** `src/40-hexaco.js` zaten JavaScript;
  Node ile sunucu aynı dosyayı kullanır. Sayıların kendisi ürün olan bir işte
  iki kopyayı senkron tutmak kabul edilemez bir hata kaynağıydı.
- Test altyapısı (`bot-test.js`) zaten Node'da; 100 örnek adayı üretecek olan da o.
- Geliştirme makinesinde Node var (v22.22.3), PHP yok.
- `node:http` ve `node:sqlite` yerleşik — "bağımlılık yok" kuralı bozulmuyor.
- SQLite: ayrı servis yok, açık port yok, yedek = tek dosya kopyalamak (A5'i
  neredeyse bedava çözer). Yetmediği gün PostgreSQL'e geçilir; bu yüzden tüm
  veritabanı erişimi ince bir katmanın arkasında duracak.

**Kararın bedeli saklanmadı:** paylaşımlı hostingte sağlayıcının işi olan yama,
güvenlik duvarı, sertifika yenileme ve izleme artık operatöre geçiyor. Kaybolup
gitmesin diye **A9 — VPS işletim yükü** olarak A hattına ve kritik yola yazıldı.

### Kod — `server.js` + `server/`

Sıfır bağımlılık, yalnız `node:` yerleşikleri:

```
server.js          giriş noktası; dist/ yoksa "önce node build.js" deyip durur
server/config.js   port, kök, sınırlar, içerik türleri — hepsi ortamla ezilebilir
server/app.js      istek hattı: API rotaları -> statik dosyalar -> 404
server/router.js   (yöntem, yol) -> işleyici; eşleşen yolda yanlış yöntem = 405
server/respond.js  hata gövdesi tek biçim: { error: { code, message } }
server/static.js   dist/ sunumu, kök dışına çıkma korumalı
server/routes/health.js   GET /api/health
```

Notlar:

- **Kök dışına çıkma koruması iki katmanlı:** yol çözülüp sadeleştirildikten
  sonra kökün altında olduğu ayrıca doğrulanır. Boş bayt ve bozuk yüzde
  kodlaması reddedilir. Listede olmayan uzantı sunulmaz.
- **`Cache-Control: no-store`** — geliştirme sunucusu eski derlemeyi göstermesin.
- **`/api/health` kasten sığdır:** veritabanına bakmaz. Bağımlılık sağlığı
  (görev 2'den sonra) ayrı bir uca yazılacak ki "ayakta" ile "sağlıklı" karışmasın.
- Ön yüz **değişmedi.** `dist/index.html`'e çift tıklamak hâlâ çalışıyor;
  sunucu bir seçenek, bağımlılık değil.

### Test zinciri dörde çıktı

`server-test.js` eklendi: sunucuyu rastgele bir portta kaldırır, `/api/health`,
statik sunum, kök dışına çıkma, 404/405 ve HEAD davranışını sınar, kapatır.
Kök dışına çıkma testi doğrudan yol çözücüyü çağırır — `fetch` istemcisi `..`
parçalarını kendi sadeleştirdiği için ağ üzerinden yapılan deneme yeterli kanıt
değil.

Zorunlu zincir artık:

```
node build.js && node dom-test.js && node bot-test.js && node server-test.js
```

Sonuç: **66 + 921 + 28 kontrol, hepsi geçti.**

### Güncellenen belgeler

`ROADMAP.md` (A bölümü baştan yazıldı, A9 eklendi, kritik yol ve "Sunucu
modeli?" / D10 satırları düzeltildi; "ham 29 metrik" → 30), `SOZLESME.md`
(3. ilke, dosya yapısı, test zinciri, kod kuralları, çalışma kadansı),
`README.md` (çalıştırma, test, dosya yapısı, durum), `GOREVLER.md` (görev 1 `[x]`).

---

## 2026-08-07 — gerçek uzman incelemesi olumlu, M1 kapandı, M4 kapısı açıldı

Kod değişikliği yok; **kapı değişikliği** var.

`docs/metrics.md` (30 metrik, motor `hexaco-2`) psikometri tarafındaki uzmana
gösterildi. Görüş olumlu: mevcut sürüm **başarılı** bulundu ve bu haliyle devam
edilmesi önerildi. Uzman, **ikinci doğrulama incelemesini bir miktar somut veri
elde edildiğinde** yapacağını bildirdi.

Sonuçları:

- **M1 `[x]`.** Sözlük artık taslak değil. Bitti kriterindeki "uzman
  incelemesinden geçti" şartı karşılandı.
- **M4 kapısı açıldı.** Sözleşme değişikliği (yeni metrik ekleme) bloke değil.
  M2'den devreden iş listesi geçerliliğini koruyor: X ve O için ikinci kaynak,
  H için **farklı mekanik türünden** kaynak.
- **İkinci inceleme M12'ye bağlandı.** Uzmanın beklediği "somut veri", M12'nin
  (IPIP-HEXACO doğrulama ön çalışması, 50–100 kişi) çıktısıdır. M12 sonuçları
  çıkmadan ikinci inceleme talep edilmez — gösterilecek veri olmaz.

Güncellenen belgeler: `docs/uzman-incelemesi.md` (başa gerçek inceleme kaydı
eklendi; simülasyon uyarısı belgenin geri kalanına daraltıldı), `ROADMAP.md`
(M1 satırı, M1 durum notu, M12 satırı, "Sonraki görev"), `README.md` (Durum).

---

## 2026-08-05 (ikinci oturum) — psikometrik ön inceleme uygulandı, M1 ve M2 kapandı

Motor sürümü `hexaco-1` → **`hexaco-2`**. Metrik sayısı 29 → **30**.

### Ön inceleme

`docs/uzman-incelemesi.md` — M1'in 19 açık sorusu psikometri literatürü
gözüyle incelendi ve 4 yeni bulgu eklendi. **Belge bir simülasyondur**, gerçek
uzman incelemesinin yerine geçmez; amacı uzmanın karşısına düşünülmüş bir
tartışma zemini ile gitmektir. Üç genel metodolojik uyarı kayda geçti:
güvenilirlik paradoksu (U1), davranışsal ölçüm–anket uyuşmasının doğal
zayıflığı (U2), HEXACO'da öfkenin E'ye değil A'ya ait olması (U3).

### Sözleşme değişikliği — `x_yield` eklendi

A boyutu yalnızca `denge` oyunundan besleniyordu. Tek yöntemle ölçülen bir
yapıda, yapı varyansı ile yöntem varyansı ayrılamaz. `kalabalik` oyununa
**yavaş grup** mekaniği eklendi: oyuncunun önünü kesen grubu bekleyebilir ya da
itip geçebilir. `x_yield` = bekleme oranı (A 0.7 · H 0.3). HEXACO-A'nın
*gentleness / patience* alt yüzüne denk gelir.

### Motor — eksik ölçüm ele alma (E1)

**En kritik düzeltme.** Eksik metrik artık `0.5` değil `null`. `0.5` ile
doldurmak "bilgi yok"u "ortalama" saymaktı ve üç hasara yol açıyordu: merkeze
çekme, güvenin gizlenmesi, ve **yanlı eksiklik** — hiç kaybetmeyen oyuncuda
`n_reactivity` oluşmaz, ve kaybetmeyenler rastgele bir grup değil sistematik
olarak temkinli kişilerdir.

Motor artık `null` metriği boyut ortalamasına hiç katmıyor; ağırlığı paydadan
düşüyor ve **boyut başına güven** hesaplanıyor (`dimConfidence`, `weakDims`).

### Metrik düzeltmeleri

| Metrik | Değişiklik | Gerekçe |
|---|---|---|
| `n_reactivity` | işaretsiz → **işaretli** (çekilme / inatlaşma ayrımı) | HEXACO'da öfke A'ya ait; işaretsiz metrik E'ye A varyansı sızdırıyordu (K2) |
| `a_generosity`, `a_forgive` | `× 2` çarpanı kaldırıldı | Eşit bölüşme tavana gidiyordu; adil davranan herkes aynı puanı alıyordu (K4) |
| `c_haste` | mutlak 600 ms → **kişinin kendi medyanının %45'i** | Sabit eşik yaşa ve cihaza duyarlıydı — ayrımcılık riski (H1) |
| `c_accuracy` | tüm kutular → **yalnızca okunaklı kutular** | `c_verify` → `c_accuracy` nedensel yolu kopardı (Y6) |
| `x_solitude` | süre payı → **kesintisiz en uzun kalış** | `x_crowd` ile bileşimsel bağımlılığı vardı (Y2) |
| `o_variety` | görülen tür sayısı → **ardışık tür değiştirme oranı** | `o_explore` ile çakışıyordu (Y1) |
| `o_routine` | bilinen tür tekrarı → **ızgarada komşuluk oranı** | aynı çakışma (Y1) |
| `k_restraint` | eşik `0.02` → `0.15` | eski eşik hiç tetiklenmiyor, sıfır varyans üretiyordu (Y5) |
| `k_precision` | C ağırlığı 0.7 → 0.5 | titizlik ile ilgisizliği ayıramıyor (K1) |
| `n_caution` | E ağırlığı 0.5 → 0.35 | `n_push` ile birlikte E'yi tek mekanikten şişiriyordu (Y3) |
| `x_roam` | O 0.6/X 0.4 → **X 0.6/O 0.4** | mekânsal keşif Açıklıktan çok canlılığa yakın (K3) |

### Tur sayıları ve asgari gözlem

- `kasa` 8 → **10 tur** (5 gözlenen / 5 gözlenmeyen). `k_consistency` bir fark
  skorudur; fark skorlarının güvenilirliği bileşenler ilişkiliyken düşüktür (E2).
- `denge` 10 → **12 tur**, savunmasız tur 2 → **4**. İki gözlemden türeyen
  `a_exploit`in güvenilirliği pratikte sıfıra yakındı (E3).
- Varyans metrikleri (`k_precision`, `n_steadiness`) artık **en az 3 gözlem**
  istiyor; tek gözlemde yanıltıcı biçimde `1` dönüyorlardı (H5).

### Tohumlanmış diziler (H4)

Tur sıraları, uyarı derinlikleri ve `kesif` haritası artık oturum tohumundan
türetiliyor. Bileşim herkeste aynı (kaç gözlenen tur, kaç kötü karo), sıra
kişiye özel. Karşılaştırılabilirlik korunuyor, ezber kırılıyor.

### Cihaz kaydı (H2)

`GH.envInfo()` — cihaz türü, giriş yöntemi (coarse/fine pointer), ekran boyutu
ve DPR oturuma yazılıyor. **Sonradan toplanamaz**; kaydedilmezse M8 yanlılık
analizi hiç yapılamaz. Skorlamaya girmez.

### M2 — kapsama analizi

`docs/coverage.md`. Boyut × oyun matrisi ve beş bulgu:

- **Tek kaynağa bağlı boyut kalmadı** ✓ (`x_yield` ile A kapatıldı)
- Ama **tek oyun baskınlığı** sürüyor: X %88 kalabalik, O %87 kesif, A %84 denge
- **C aşırı beslenmiş olabilir** — altı oyundan besleniyor, toplam ağırlığı
  diğerlerinin iki katı; kavramsal genişleme riski
- Oyun başına yük dengesiz: `kalabalik` beş boyuta katkı veriyor, `kasa` ikiye
- **En incelikli bulgu:** H'nin ağırlığının %92'si aynı *mekanik türünden*
  ("çubuk ayarlama") geliyor. Yöntem çeşitliliği, oyun sayısının gösterdiğinden
  düşük. M4'te H'ye farklı mekanik türünden kaynak eklenmeli.

### Testler

`bot-test` 828 → **921 kontrol**, `dom-test` 66 kontrol. Yeni denetimler:
`null` değerlerin geçerliliği, E1 davranışının doğrulanması (bir metriği silmek
ilgisiz boyutları değiştirmemeli, ilgili boyutun güvenini düşürmeli), boyut
başına güven eşiği, `docs/coverage.md` varlığı.

---

## 2026-08-05 (ilk oturum) — T0 kuruldu, M1 taslağı çıktı

### T0 — temel iskelet

Roadmap'te `[x]` işaretliydi ama kod bu makinede yoktu; sıfırdan kuruldu.

- `build.js` — `src/*` isim sırasına göre birleşip `dist/index.html` üretiyor.
  Bağımlılık yok, tek dosya çıktı (97 KB).
- `src/00-head.html` — tasarım sistemi. İki görsel register `SHELL-START/END` ve
  `STAGE-START/END` işaretleriyle ayrıldı; `dom-test.js` bu ayrımı denetliyor
  (kabukta sahne tokeni, sahnede kabuk tokeni görülürse test kırılır).
- `src/20-core.js` — `GH.CFG`, depolama, ses (majör pentatonik üzerine kurulu,
  bağımlılıksız), titreşim, olay takibi, ekran yöneticisi, altıgen geometrisi,
  tohumlanabilir rastgelelik.
- `src/30-i18n.js` — TR/EN. 116 anahtar, ikisi de tam.
- `src/40-hexaco.js` — **metrik sözleşmesi.** 29 metrik, yön ve boyut ağırlıkları,
  normalizasyon, güven hesabı, iç tutarlılık (M10 için iskelet), altıgen köşeleri.
- `src/50-host.js` — oyun döngüsü, girdi, duraklatma (+3-2-1 geri sayım),
  parçacık. Sistem bildirimi / sekme değişimi / odak kaybı oyunu duraklatıyor.
- `src/55-merge.js` — oyunların kendi metinlerini kaydetmesi.
- Altı oyun: `kasa`, `nabiz`, `kalabalik`, `denge`, `sira`, `kesif`.
  Her biri `init / update / draw / pointer / finish` uyguluyor ve mantığı
  (`act` / `metrics`) çizimden ayrı duruyor — bot testi gerçek oyun mantığını
  sürebilsin diye.
- `src/90-report.js` — 30 arketip (en yüksek iki boyutun sıralı çifti),
  boyut anlatısı (her boyutun **iki ucu da pozitif** anlatılıyor), 14 rol ailesi
  ve yakınlık hesabı, halka açık rapor kodu.
- `src/95-app.js` — ekran akışı. **İki aşamalı kayıt** (D2): oyunlardan önce
  yalnızca e-posta, oyunlardan sonra kısa form.
- `bot-test.js` — 4 bot profili altı oyunu sonuna kadar oynuyor. 828 kontrol:
  sözleşme denetimi, 0–1 aralığı, profillerin ayrışması, yön doğrulaması,
  i18n bütünlüğü, sözlük–kod uyumu.
- `dom-test.js` — jsdom ile 66 kontrol: akış, register ayrımı, oyun döngüsü,
  duraklatma, form doğrulaması, telefon/e-posta normalleştirmesi, dil değişimi,
  JS hatası yokluğu.

### Ürün kararlarının koda yansıyanları

- Aday raporunda **sayı ve yüzdelik yok**; test bunu denetliyor.
- Oynanırken ve raporda **ölçülen boyutun adı hiçbir yerde geçmiyor** (M11);
  test yasaklı kelime listesiyle denetliyor.
- Rıza kaydı tarih ve metin sürümüyle saklanıyor.
- E-posta küçük harfe çevrilip kırpılıyor; telefon `+90` biçimine normalleşiyor.
- Ham 29 metrik ve motor sürümü oturuma yazılıyor (`GH.Session.payload()`).

### Sözleşme değişikliği — denge

`a_patience` ilk sürümde hiçbir şey ölçmüyordu: oyuncunun beklemekten başka
seçeneği olmadığı için herkes `1` alıyordu. **Sıkıştır** mekaniği eklendi —
oyuncu rakibi sıkıştırıp hemen cevap alabiliyor ama payı küçülüyor
(`hurryPenalty 0.12`, `theirDelayMs` 2200 → 4000). Metrik artık gerçek bir
seçimden türüyor. Metrik adı ve anlamı değişmedi, sözleşme korundu.

### M1 — metrik sözlüğü

`docs/metrics.md`. 29 metriğin her biri için tanım, yön, türediği davranış,
hesap formülü, sınır durumları ve boyut ağırlıkları. Ayrıca:

- oyun bazında mekanik özeti ve tüm `CFG` sabitleri
- boyut → metrik ters indeksi
- **19 açık soru**, uzman incelemesi için kavramsal / yapısal / kapsama /
  ölçüm hijyeni başlıklarında gruplanmış
- koda gömülü 12 kalibrasyon sayısının listesi (M7'de dışarı alınacak)

Belgede kayda geçen başlıca bulgular:

- **A boyutu tek oyundan besleniyor** (denge). `SOZLESME.md` bunu açıkça eksiklik
  sayıyor; M4'ün kapatması gereken açık.
- `o_variety` + `o_routine` + `o_explore` büyük ölçüde aynı davranıştan türüyor
  ve O'yu tek seçimden üç kez besliyor.
- `c_haste` mutlak süreye (600 ms) bakıyor — "ölçüm mutlak hızdan değil kişinin
  kendi içindeki değişimden gelir" kuralının doğrudan ihlali. M5'te düzeltilecek.

M1 **taslak** durumundadır; uzman incelemesinden geçmeden `[x]` sayılmaz.
