# GeniusHire

Aday altı mini oyun oynar; oynarken ürettiği davranış metrikleri HEXACO'nun altı
boyutuna yansıtılır; sonunda CV'ye iliştirilebilir bir karakter raporu çıkar.

- **Şu an yürüdüğümüz patika (lokal demo):** [GOREVLER.md](GOREVLER.md) ← **buradan başla**
- **Ne yaptığımız ve hangi sırayla:** [ROADMAP.md](ROADMAP.md)
- **Nasıl çalıştığımız (sözleşme):** [SOZLESME.md](SOZLESME.md)
- **33 metriğin sözlüğü (M1) + M5 hız kaydı:** [docs/metrics.md](docs/metrics.md)
- **Yatırımcı demosu (adım adım):** [docs/demo-senaryosu.md](docs/demo-senaryosu.md)
- **Skor dağılımı (M6):** [docs/m6-simulasyon.md](docs/m6-simulasyon.md) — `node sim.js 1000 --yaz`
- **Kapsama analizi (M2):** [docs/coverage.md](docs/coverage.md)
- **Psikometrik ön inceleme:** [docs/uzman-incelemesi.md](docs/uzman-incelemesi.md)
- **Değişiklikler:** [CHANGELOG.md](CHANGELOG.md)

---

## Çalıştırma

```bash
node build.js          # src/* -> dist/index.html
node db-kur.js         # boş veritabanını kurar (data/geniushire.db)
node server.js         # http://127.0.0.1:8787  (port: GH_PORT=9000 node server.js)
```

Sunucu **şart değil** — `dist/index.html` dosyasına çift tıklamak da çalışır.
Sunucu, veritabanına yazan sürüm için gerekiyor (bkz. GOREVLER.md görev 2-4).
Her iki yolda da internet gerekmez, bağımlılık yoktur.

Kurum paneli: `http://127.0.0.1:8787/panel.html` (örnek giriş: `panel@ornek.gh`)

Uçlar:

| Yöntem | Yol | Ne yapar |
|---|---|---|
| GET | `/` | arayüz |
| GET | `/api/health` | sunucu ayakta mı |
| POST | `/api/kayit` | e-posta ile ilk kayıt (+ isteğe bağlı havuz rızası) |
| POST | `/api/riza` | isteğe bağlı havuz/araştırma iznini ver / geri çek — her ikisi de yeni kayıt |
| GET · POST | `/api/tercihlerim` | giriş yapmış adayın ayrı araştırma ve havuz tercihleri; toplu atomik güncelleme |
| GET | `/api/verilerim` | doğrulanmış adayın kendi verilerini dışa aktarması |
| POST | `/api/hesabimi-sil` | doğrulanmış adayın onaylı tam silme talebi |
| POST | `/api/oturum` | 33 ham metrik; **skoru sunucu kendisi hesaplar** |
| POST | `/api/profil` | oyunlardan sonraki kısa form |
| POST | `/api/rapor` | raporu üret, halka açık doğrulama kodunu döndür |
| GET | `/api/oturum/:id` | oturumun tamamı |
| GET | `/api/aday/:id` | aday + oturum özetleri |
| GET | `/api/dogrula/:kod` | halka açık: rapor gerçek mi (profili **açmaz**) |
| POST | `/api/giris-iste` · `/api/giris` · `/api/cikis` | adayın şifresiz girişi (tek kullanımlık bağlantı) |
| GET | `/api/ben` | oturum açık mı, kim |
| GET | `/api/kurum/ben` | kurum oturumu açık mı, hangi kurum |
| POST | `/api/kurum/giris-iste` · `/api/kurum/giris` · `/api/kurum/cikis` | kurum girişi (ayrı kimlik) |
| GET | `/api/kurum/adaylar` | havuz listesi, sayfalı + filtreli |
| GET | `/api/kurum/secenekler` | filtre seçenekleri, gerçek havuz sayımıyla |
| GET · POST | `/api/kurum/kisa-liste` | kısa listeyi oku / ekle (`{adayId}`) · çıkar (`{adayId, cikar:true}`) |
| GET | `/api/kurum/karsilastir?ids=a,b,c` | 2–5 adayı yan yana (sıralama üretmez) |
| GET · POST | `/api/kurum/pozisyonlar` · `/api/kurum/pozisyon` | pozisyon profillerini oku / kaydet / sil |
| POST | `/api/kurum/oneri` | havuzu profile göre sırala — gerekçeli, kademeli |
| GET | `/api/kurum/aday/:id` | kurum raporu |

Filtre sorgu dizesinden okunur; alan içinde virgülle çoklu değer **VEYA**,
alanlar arası **VE** demektir:

```
/api/kurum/adaylar?sehir=İstanbul,Ankara&durum=active&boyut=C:60-100,H:70-100
```

Alanlar: `sehir` `egitim` `durum` `rol` `sektor` `boyut` `enAzGuven`
(`sayfa`, `adet` ile birlikte). Boyut bandı adayın **son geçerli** oturumuna
bakar — aday kartındaki skorla aynı yere.

Kimlik doğrulaması **geldi** (görev 5): aday uçları adayın kendi jetonunu,
kurum uçları ayrı `gh_kurum` çerezini ister; başkasının kimliğini bilmek işe
yaramaz. Sunucu yine de yalnız `127.0.0.1`'e bağlanıyor ve başka bir adres
verilirse açılmayı reddediyor — canlıya çıkış ayrı bir karardır (A dalı).

Veritabanı komutları:

```bash
node ornek-veri.js         # 100 örnek aday + 100 oturum
node ornek-veri.js --sil   # yalnız örnek kayıtları siler
node db-kur.js --durum      # şema sürümü + tablo satır sayıları
node db-kur.js --sifirla    # dosyayı silip sıfırdan kurar
GH_DB=/baska/yol.db node db-kur.js
```

Veritabanı **WAL kipinde birden fazla dosya kullanabilir**. Canlı sistemde
`*.db` dosyasını tek başına kopyalamak güvenli yedek değildir.
Tutarlı ve kontrol edilen SQLite anlık görüntüsü için
`node ops/backup.js create` ve `node ops/backup.js drill <yedek.db>`
kullanılır; bkz. [canlı altyapı kılavuzu](docs/canli-altyapi.md).
Ağ sürücüsü ya da bulut klasörü SQLite'ın kilidini desteklemez;
`GH_DB` yerel diskte tutulmalıdır.

## Üretim altyapısı / yedek ve kötüye kullanım koruması (Kasım MVP)

- Nginx TLS 1.2/1.3 ve HTTPS uç noktası için
  [örnek konfigürasyon](ops/nginx/geniushire.conf) eklendi;
  Node **yalnızca 127.0.0.1** üzerinde dinler, proxy başlıkları yalnız
  bu yerel ters proxy üzerinden kabul edilir.
- Giriş ve genel API için katmanlı istek sınırları; 429 ve `Retry-After`;
  üretimde Origin/Host/HTTPS kontrolü, gizlilik ve tarayıcı güvenlik
  başlıkları; loglarda doğrulama kodu/URL gizleme eklendi.
- SQLite `VACUUM INTO` kullanılarak WAL uyumlu anlık görüntü; bütünlük
  denetimi, SHA-256 özeti, dosya izinleri ve geçici dizine geri
  yükleme provası. Günlük zamanlayıcı şablonu mevcut.
- **Gerçek alan adı, DNS, sertifika, VPS, zamanlanmış yedek, şifreli
  uzak kopya ve gerçek sunucuda geri yükleme henüz yapılandırılmadı.**
  Canlıya çıkış için `GH_PROXY_LOCAL=1`, `GH_BACKUP_DIR`,
  `GH_BACKUP_HAZIR_KAYDI` ve önceki hukuk/posta kapıları zorunlu.
  Ortam bayrağı gerçek denetim/teslim yerine geçmez.
- Ayrıntılar: [Üretim kurulumu ve kontrol listesi](docs/canli-altyapi.md).

## Yeni 3 oyunluk MVP pilotu (Kasım)

Yeni oynanabilir pilot:
**`http://127.0.0.1:8787/pilot/pilot.html`**
(`node build.js && node server.js` sonrası).

- 3 oyun: **Paket Merkezi**, **Birlik Atölyesi**, **Keşif Serası**.
  Her biri üç bölümlü, fare/dokunmatik kontrollü.
- Eski 6 oyunlu/33 metrikli HEXACO demosu ve ayrıca 6 oynanabilir
  v0.5 prototipi kaynak olarak korunur. **Yeni üç oyun eski HEXACO
  skorlarına beslenmez**; kişi/işe uygunluk raporu üretmez.
- `assessment-v2/pilot-model.js` yalnız tekrar oynatmayla doğrulanmış,
  tanımlayıcı (kaç işlem/kontrol/deneme) oyun olgularını hesaplar.
  Hesap/e-posta istenmez, oyun olayları otomatik sunucuya gönderilmez.
  Sekme süresince yalnız oyun tamamlanma durumu tutulur; ham kayıt
  kullanıcı isterse JSON olarak indirilir.
- `build.js` yalnız gerekli 14 oyun/UX pilot varlığını
  `dist/pilot/` içine koyar; altılı suite ve geliştirici testleri
  internete sunulmaz. Eski uygulama `/` altında bozulmadan kalır.
- [MVP3 teknik kapsamı, seçilmeyen oyunlar ve uzman kapısı](docs/mvp3-oyun-karari.md).
  Bağımsız insan denemesi, erişilebilirlik ve psikometrik geçerlilik
  incelemesi **henüz yapılmadı**. Gerçek beta için canlı yayın engelleri
  sürüyor.

## Klinik psikolog ilk görüşü sonrası M12 — UX çalışma hazırlığı

Proje sahibi 17 Kasım'da klinik psikologdan **ilk bilimsel inceleme
aşaması için olumlu karar** alındığını bildirdi. Onay kapsamı/sürümü ve
yazılı belgesi henüz doğrulanmadığından oyunların HEXACO ölçtüğü veya
işe uygunluğu bilimsel olarak değerlendirdiği iddia edilmez.

- **Kontrollü yerel pilot yolu:**
  `http://127.0.0.1:8787/pilot/study.html`
  (`node build.js && node server.js` sonrasında).
- 18+ gönüllülük kontrolü, üç oyun için altı dengelenebilir sıra,
  oyun başına hedef açıklığı/kolaylık/eğlence soruları, ilk yardımsız
  hamle, ipucu sayısı, tamamlanamama nedeni kaydı eklendi.
- Oyun tamamlama kanıtı yalnız yerel doğrulanmış yeniden oynatma
  sonucu ile taşınır. Yalnız sayısal sonuçlar sekmede tutulur;
  e-posta, ad veya ham oyun eylem dizisi otomatik gönderilmez.
  Rapor indirmek kullanıcının ayrı eylemidir.
- Kullanıcı dosyayı araştırmacıyla paylaşırsa rastgele kod
  kişiyle ilişkilendirilebileceğinden veri **takma adlı/pseudonymous**
  kabul edilmelidir; hukuki aydınlatma ve uygun veri işleme şartları
  tamamlanmadan gerçek kişilerin dosyaları toplanmamalıdır.
- `node ops/analyze-ux.mjs /private/ux/*.json` komutu yalnız
  yerel olarak toplu UX metrikleri üretir, tekil kimlikleri yazdırmaz.
  Bu istatistikler *psikometrik geçerlilik* değildir.
- [M12 insan pilotu ve ön kayıt taslağı](docs/m12-insan-pilot-protokolu.md),
  [uzman onay izi](docs/uzman-onay-izi.md).
  **Gerçek kullanıcı testleri henüz yapılmadı.**

## Gizlilik ve izinler (Kasım MVP)

- E-posta sunucuya yalnızca aday aydınlatma metnini gördükten ve iki bağımsız
  tercih sunduktan sonra gönderilir. Aydınlatma sunum kaydı **rıza değildir**.
- İki izin (`havuz`, `arastirma`) ayrı, varsayılan kapalı ve sürümlüdür.
  Her ikisi reddedilse de aday kendi raporunu alabilir; profil paylaşımı yalnız
  açık havuz rızası + doğrulanmış e-posta + geçerli oturumla olur.
- İzin geri alma, profildeki **Gizlilik tercihlerim** alanından yapılır;
  kayıtlar üzerine yazılmaz. Doğrulanmış girişle kişisel veri indirme ve
  kimliğe bağlı verileri tam silme API'de ve arayüzde vardır.
- [Aydınlatma taslağı](legal/gizlilik.html) ve
  [hukuk inceleme kapıları](docs/kvkk-inceleme.md) henüz **onaylanmamıştır**.
  Hukuk danışmanı veri sorumlusunu, aktarım kanalını ve saklama süresini
  doğrulamadan gerçek kişisel veri toplanamaz.
- Gerçek ortamda `GH_KVKK_KATI=1`, `GH_HUKUK_ONAY_KAYDI`, doğru aydınlatma
  sürümü ve diğer production güvenlik kontrolleri zorunludur.
  Üretim onay bayrağı **hukuki incelemenin yerine geçmez**.

## Gerçek e-posta gönderimi (Aralık beta hazırlığı)

Yerel demo her zamanki gibi sahte posta kutusunu kullanır; testler dış servise
bağlanmaz. İşlem e-postaları için production hedefinde **Resend REST API**
kullanılır (Node `fetch`, ek paket yok). Kurulum ve sınırlar: [docs/canli-posta.md](docs/canli-posta.md).

Canlı ortamda doğrulanmış gönderen alan adı, `GH_POSTA_SAGLAYICI=resend`,
`GH_RESEND_API_KEY`, `GH_POSTA_GONDEREN`, `GH_GIRIS_BAGI_DONSUN=0`,
`GH_GUVENLI_CEREZ=1`, HTTPS taban adres ve `GH_ENV=production` gerekir.
E-posta servisi mesajı kabul etmezse API başarılı gönderim dönmez;
bağlantı içeren e-posta sağlayıcıdan kabul alsa dahi **teslim edildiği**
garanti edilmez. Gerçek servis kabul testi, domain doğrulaması ve DNS ayarları
canlıya çıkış öncesi ayrıca yapılacaktır.

## Test

```bash
node test.js
```

Hepsi temiz geçmeden iş bitmiş sayılmaz. Tek tek de çalıştırılabilir:
`node build.js`, `node dom-test.js`, `node bot-test.js`, `node server-test.js`,
`node db-test.js`, `node api-test.js`, `node uctan-uca-test.js`,
`node posta-test.js`, `node belge-test.js`, `node privacy-test.js`,
`node security-test.js`, `node backup-test.js`,
`node assessment-v2/test-play.mjs`, `node assessment-v2/test-pilot.mjs`,
`node assessment-v2/test-study.mjs` — ya da `node test.js api` gibi süzerek.

- `dom-test.js` — jsdom ile akış, ekran geçişleri, oyun döngüsü, duraklatma,
  form doğrulaması, dil değişimi, görsel register ayrımı, JS hatası yokluğu.
- `bot-test.js` — dört bot profili altı oyunu sonuna kadar oynar; metrik
  sözleşmesini, 0–1 aralığını, profillerin birbirinden ayrıştığını, yönlerin
  doğru çalıştığını ve `docs/metrics.md`'nin koda uyduğunu denetler.
- `server-test.js` — sunucuyu rastgele bir portta kaldırır; `/api/health`,
  statik sunum, kök dışına çıkma koruması, 404/405 davranışı ve HEAD.
- `posta-test.js` — Resend taşıyıcı hataları, gizli giriş bağlantısı ve API anahtarı sızıntı kontrolleri.
- `privacy-test.js` — aydınlatma sürümü, ayrı izinler, geri çekme, kişisel veri erişimi ve silme.
- `security-test.js` — 429 hız sınırı, proxy/TLS, Origin/Host kontrolü, güvenli loglama.
- `assessment-v2/test-pilot.mjs` — üç oyunun 24 tohumlu tamamlama/replay, puansız kayıt ve HTTP izolasyonu.
- `assessment-v2/test-study.mjs` — altı oyun sırası, UX anketi, bırakma, takma adlı export,
  toplu analiz ve oynanış sonucu bütünlüğü.
- `backup-test.js` — WAL veritabanından tutarlı anlık görüntü, SHA-256 manifest,
  bozulma tespiti ve ayrı dizine geri yükleme provası.
- `db-test.js` — göç düzeni, kimlik/ölçüm ayrımı, metriklerin oturuma bağlılığı,
  `null` metriğin korunması, rızanın sürümlü ve yalnızca eklenir olması ve
  **silme sonrası anonim kayıttan kişiye geri dönülemediği**. Bellekte çalışır.
- `api-test.js` — gerçek HTTP ile uçtan uca: kayıt → rıza → oturum → kısa form
  → rapor → geri okuma. Ayrıca sunucunun istemci skoruna güvenmediğini,
  doğrulama ucunun profili açmadığını ve sihirli bağlantının tek kullanımlık
  olduğunu denetler.
- `akis-test.js` — ön yüz ve sunucu birlikte: sunucu **kapalıyken** oynanan
  oturumun kaybolmadığını, sunucu açılınca kendiliğinden gittiğini ve tekrar
  gönderimin mükerrer kayıt açmadığını denetler.
- `hiz-test.js` — **M5:** bot ikizleri (aynı kararlar, farklı el hızı). Hiçbir
  metriğin mutlak tepki hızına duyarlı olmadığını denetler.
- `sim-test.js` — **M6:** simülasyon bataryasının ölçebilir durumda kaldığını
  denetler (tekrarlanabilirlik, 33 metrik, iki botun aynı sözleşmeyi üretmesi).
- `kurum-test.js` — **görev 13-17:** kurum raporunun aday raporundan farklı
  olması, karar dili taşımaması, yaş aralığının sızmaması, havuz kuralının
  tutması, aday jetonunun kurum uçlarını açmaması; ayrıca filtrenin alan içi
  VEYA / alanlar arası VE mantığı, boyut bandının son geçerli oturuma bakması,
  kısa listenin idempotent olması ve rıza geri çekilince düşmesi,
  karşılaştırmanın toplam puan üretmemesi ve zayıf ölçümü işaretlemesi;
  sıralamada gerekçesiz aday olmaması, uyum puanının tercihlerden yeniden
  hesaplanabilmesi, kademe eşiğinin karşılaştırma eşiğiyle aynı kalması, aynı
  sorgunun aynı sırayı vermesi ve rolün puana değil filtreye sayılması.
- `uctan-uca-test.js` — **görev 18:** boş veritabanından başlayıp kayıt →
  doğrulama → altı oyun (bot gerçekten oynar) → rapor → doğrulama kodu → kurum
  girişi → filtre → kurum raporu → kısa liste → karşılaştırma → pozisyon
  sıralaması → rıza geri çekme → KVKK silme hattını tek seferde yürütür.
  `docs/demo-senaryosu.md` ile aynı on iki adım: demo çökerse test de kırılır.
- `belge-test.js` — **görev 19:** belgelerin koda uyup uymadığını denetler.
  SOZLESME.md'nin metrik tablosunu `GH.METRICS` ile, bu dosyanın uç tablosunu
  gerçek rotalarla, dosya haritasını diskle, test listesini `test.js` ile ve
  GOREVLER.md'nin "sonraki adım"ını ilk işaretsiz görevle karşılaştırır.
  Yalnız **sayılabilir** iddiaları denetler; anlatının doğru kalması insanın işi.
- `ornek-test.js` — **görev 12:** örnek havuzun kurulması, dağılımın gerçekçi
  olması (uçlar var mı) ve örnek verinin gerçekten ayırt edilebilmesi.
- `kal-test.js` — **M7:** dağılım hedefleri (her boyut merkezde, ss ≥ 12,
  uçlarda kümelenme ≤ %5, erişilebilir aralık ≥ 65 puan) ve kalibrasyonun
  tek kaynakta durduğu.

Testler `jsdom` kullanır (`npm install jsdom`), yalnızca test için —
`dist/index.html`'e girmez.

## Dosya yapısı

```
server.js        yerel sunucu — node server.js
db-kur.js        veritabanını tek komutla kurar (göçleri uygular)
build.js         src/* -> dist/index.html · panel/* -> dist/panel.html
data/            veritabanı dosyası (gitignore)

src/             ADAY arayüzü
  00-head.html   tasarım sistemi (CSS değişkenleri, tipografi, bileşenler)
  20-core.js     depolama, ses, titreşim, olay takibi, ekran yöneticisi, GH.Hiz
  25-api.js      sunucuyla konuşma + çevrimdışı yerel kuyruk
  30-i18n.js     TR/EN arayüz metinleri
  35-kalibrasyon.js  TÜM kalibrasyon sabitleri (M7) — tek kaynak
  40-hexaco.js   ölçüm motoru — metrik sözleşmesi, ağırlıklar, tutarlılık (M10)
  48-dikkat.js   M9 — dikkatsiz oyun tespiti
  50-host.js     oyun döngüsü, girdi, duraklatma, parçacık
  55-merge.js    oyunların kendi metinlerini kaydetmesi
  60-kasa.js     ┐
  62-nabiz.js    │
  64-kalabalik.js│  altı oyun, her biri kendi metniyle
  66-denge.js    │
  68-sira.js     │
  70-kesif.js    ┘
  90-report.js   arketip, boyut anlatısı, rol yakınlığı
  95-app.js      ekran akışı

assessment-v2/   altı yeni oyun prototipi ve izole 3 oyunluk pilot
  pilot.html      üç oyunluk MVP arayüzü (ES modules)
  pilot-model.js  yalnız olgusal oyun gözlemi; kişilik motoru değil
  study.html      18+ kontrollü UX anketli oyun akışı
  study-model.js  altı denge sırası, veri kaydı ve doğrulama
  study-analysis.js yalnız toplu, puansız UX analiz kodu (dağıtım dışı)

panel/           KURUM paneli — adayın tarayıcısına inmez
  00-head.html   kabuk register (açık, beyaz-mavi, kurumsal)
  10-panel.js    giriş, havuz + filtre, kısa liste, karşılaştırma, sıralama, rapor

server/          sıfır bağımlılık, yalnız node: yerleşikleri
  app.js config.js router.js respond.js static.js govde.js dogrulama.js kimlik.js guvenlik.js
  gonderici.js   yerelde sahte posta, gerçek modda Resend taşıyıcısı
  motor.js       ölçüm motorunu src/ten yükler — ön yüzle AYNI DOSYA
  kurum-rapor.js kurum raporu + karşılaştırma
  pozisyon.js    pozisyon profili + öneri sıralaması
  routes/        health · kayit · giris · profil · oturum · kurum
server/db/       driver (sqlite'ı bilen TEK dosya), göçler, aday, oturum,
                 riza, kimlik, kurum, silme, id, bolge

docs/
  metrics.md            M1 — metrik sözlüğü (33 metrik)
  coverage.md           M2 — kapsama analizi
  m6-simulasyon.md      M6 — skor dağılımı
  uzman-incelemesi.md   psikometrik ön inceleme
  demo-senaryosu.md     yatırımcı demosu, adım adım

testler          test.js (hepsi) · build · dom · bot · hiz · sim · kal · ornek
                 kurum · server · db · api · akis · uctan-uca
araçlar          ornek-veri.js (100 örnek aday) · sim.js + sim-rapor.js (M6)
                 kal-ayarla.js (kalibrasyon türetme) · bot-oyuncu.js (sabit)
                 sim-oyuncu.js (olasılıklı)
```

`src/` içindeki dosyalar isim sırasına göre birleştirilir. Yeni dosya eklerken
numarayı ona göre seç.

## Mimarinin üç ilkesi

**1. Metrik sözleşmesi donmuştur.** Sistemin kalbi oyunlar değil, oyunların
ürettiği 33 sayıdır. Bir oyunun görselini, mekaniğini, temasını tamamen
değiştirebilirsin — aynı metrikleri aynı anlamda ürettiği sürece.

**2. İki görsel register.** Kabuk (giriş, harita, rapor) açık ve kurumsaldır;
sahne (oyunlar) karanlık ve oyunsudur. Karışmazlar — `dom-test.js` denetler.

**3. Statik ön yüz, ince API.** Ön yüz tek HTML dosyasıdır, sunucuda sıfır işlem
gücü tüketir. Sunucu üç iş yapar: 33 sayıyı kaydet, **skoru kendisi hesapla**,
panele döndür. İstemcinin gönderdiği skora güvenilmez — ham metriklerden
yeniden hesaplanır, tutmuyorsa oturum `gecersiz` işaretlenir. Motor tek dosya
olduğu için iki hesap birbirini doğrular.

## Durum

T0 (temel iskelet) bitti. **M1** ve **M2** kapandı. Motor sürümü `hexaco-2`, **33 metrik** (M4).

**Şu an yürünen patika lokal demodur** ([GOREVLER.md](GOREVLER.md), 19 görev).
Sistem lokalde uçtan uca çalışıyor: aday oynuyor, skor gerçek veritabanına
yazılıyor, rapor çıkıyor, şifresiz bağlantıyla geri dönülebiliyor. Ölçüm
tarafında M4 (ikincil kaynaklar), M5 (hızdan bağımsızlık), M6 (simülasyon
bataryası), M7 (kalibrasyon), M9 (dikkatsiz oyun) ve M10 (iç tutarlılık)
kapandı.

**On dokuz görevin tamamı bitti** (2715 kontrol yeşil, 14 adım). Panel `/panel.html` adresinde:
kurum girişi, filtrelenebilir havuz (şehir, eğitim, durum, rol, sektör, boyut
bantları), 2–5 adayın yan yana karşılaştırması, kalıcı kısa liste, pozisyon
profiline göre **gerekçeli sıralama** ve aday raporundan ayrı bir kurum raporu.
Karşılaştırma bilerek **sıralama üretmez** ve sıralama bilerek **karar
üretmez**: toplam puan yok, kazanan yok, gerekçesiz sıra yok, eşikten küçük
farklar aynı kademede gösterilir. Uçtan uca akış tek testle sürülüyor
(`uctan-uca-test.js`) ve aynı adımlar
[docs/demo-senaryosu.md](docs/demo-senaryosu.md)'de yazılı. Belgelerin koda
uyduğu da testli (`belge-test.js`).

**Lokal demo patikası kapandı.** Buradan sonrası [ROADMAP.md](ROADMAP.md)'nin
işi; en büyük açık **M12 — doğrulama çalışması** henüz yapılmadı, şu ana kadarki
her sayı simülasyondan.
Çalışma ortamı 7 Ağustos 2026'da **Node.js + SQLite** olarak sabitlendi
(önceki PHP + paylaşımlı hosting kararı değişti; gerekçe ROADMAP A bölümünde).
M3 ertelendi, iptal edilmedi.

M1 önce bir simülasyon ön incelemesinden geçti (15 açık soru kapatıldı), sonra
**7 Ağustos 2026'da gerçek psikometri uzmanına gösterildi ve olumlu görüş aldı**
— mevcut sürüm başarılı bulundu, bu haliyle devam ediliyor. Uzman **ikinci
doğrulama incelemesini somut veri çıkınca** yapacak; o veri M12'nin çıktısıdır.
Dolayısıyla **M4 (sözleşme değişikliği kapısı) açıktır**.

Oyunlar şu an **cilasızdır ve öyle kalacaktır** — cila (G dalı), ölçüm tasarımı
(M dalı) bitmeden başlamaz. Gerekçe ROADMAP'te.
