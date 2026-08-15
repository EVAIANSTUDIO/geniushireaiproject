# M1 — Metrik sözlüğü

**Durum:** uzman incelemesinden geçti (7 Ağu 2026) · M4 ve M5 uygulandı
**Motor sürümü:** `hexaco-2` (33 metrik)
**Kaynak:** `src/40-hexaco.js` (`GH.METRICS`) ve altı oyun dosyası
**Doğrulama:** `node bot-test.js` bu tablonun koda birebir uyduğunu her çalıştırmada denetler
**İnceleme kaydı:** `docs/uzman-incelemesi.md` · **Kapsama analizi:** `docs/coverage.md` (M2)

> Bu sürüm, `docs/uzman-incelemesi.md`'deki **simüle edilmiş** psikometrik
> incelemenin sonuçlarını içerir. O belge gerçek uzman incelemesinin yerine
> geçmez; bu sözlük de o inceleme yapılmadan `[x]` sayılmaz.

---

## Bu belge nedir

Sistemin kalbi oyunlar değil, oyunların ürettiği sayılardır. Bu belge o 30 sayının
her birinin **ne olduğunu, hangi davranıştan türediğini, nasıl hesaplandığını ve
hangi HEXACO boyutunu ne ağırlıkla beslediğini** tanımlar.

Belgenin sonunda **M5 — hız duyarlılığı kaydı** var: her metriğin mutlak tepki
hızına duyarlı olup olmadığı, duyarlıysa nasıl yeniden tanımlandığı.

Bu bir *sözleşmedir*. Bir oyunun görselini, mekaniğini, temasını tamamen
değiştirebilirsin — aynı metrikleri aynı anlamda üretmeye devam ettiği sürece.
Yeni metrik eklemek sözleşme değişikliğidir: önce `SOZLESME.md` tablosu ve
`GH.METRICS`, sonra bu belge, sonra kod.

**Uzman incelemesi için:** her oyunun sonunda "Açık sorular" başlığı var. Asıl
tartışılması gereken yerler oralar. Belgenin sonunda toplu liste de var.

---

## Nasıl okunur

**Değer aralığı.** Her metrik `0–1` arasındadır. `0.5` = **"bu davranış
boyutunda ayırt edici bir eğilim yok"**. Tüm metrikler bu nötr noktaya uyar.

**Ölçüm oluşmadıysa değer `null`'dır, `0.5` değildir.** (E1)
Bu ayrım kritik: bir oyuncu hiç kaybetmediyse `n_reactivity` *ölçülemez*.
Onu `0.5` ile doldurmak "bilgi yok"u "ortalama" saymaktır ve üç hasara yol açar:

1. **Merkeze çekme** — eksik ölçümü olan herkes ortaya itilir, varyans daralır.
2. **Güvenin gizlenmesi** — hangi boyutun eksik ölçüldüğü kaybolur.
3. **Yanlı eksiklik** — en kötüsü. Hiç kaybetmeyenler rastgele bir grup
   değildir; sistematik olarak temkinli kişilerdir. Onları yapay olarak
   nötrleştirmek, ölçümün en çok işe yarayacağı yerde ölçümü silmektir.

Motor `null` metriği boyut ortalamasına **hiç katmaz**: ağırlığı paydadan düşer
ve o boyutun güveni azalır. Rapor, güveni düşük boyutu açıkça söyler.

**Yön (`dir`).** `+` metrik yükseldikçe beslediği boyut yükselir. `-` tersi.
Motor `-` metrikleri hesaba `1 - v` olarak sokar. Yön metriğin *adında* değil,
sözleşmede tanımlıdır: `o_routine` yüksekse Açıklık *düşer*, çünkü `dir: '-'`.

**Ağırlık (`w`).** Bir metrik birden çok boyutu besleyebilir. Ağırlıkların
toplamı 1 olmak zorunda değildir; motor boyut bazında normalize eder:

```
boyut       = Σ(wᵢ × vᵢ′) / Σ(wᵢ)     yalnızca ÖLÇÜLEN metrikler üzerinden
güven(boyut) = Σ(wᵢ ölçülen) / Σ(wᵢ tümü)

vᵢ′ = dir '+' ise vᵢ, '-' ise 1 − vᵢ
```

**0–100'e taşıma.** Boyutun 0–1 ortalaması `GH.CFG.score` ile yayılır:
`0.5 + (ortalama − 0.5) × gain`, sonra `[floor, 1−floor]` aralığına kırpılır ve
100 ile çarpılır. Şu anki değerler `gain = 1.35`, `floor = 0.02`. **Bu sayılar
geçicidir; M7 kalibrasyonunda sentetik dağılıma bakılarak yeniden ayarlanacak.**

**Bunlar yüzdelik değildir.** Norm havuzu oluşana kadar çıkan sayı 0–100 arası
bir *konumdur*, popülasyon yüzdeliği değildir.

**Ortak yardımcılar.**

| Ad | Ne yapar |
|---|---|
| `clamp01(v)` | değeri 0–1 aralığına kırpar |
| `ratio(pay, payda)` | payda > 0 ise `clamp01(pay/payda)`, değilse **`null`** |
| `steadiness(dizi, minN)` | değişkenliğin tersi; `minN` (varsayılan 3) gözlemden az ise **`null`** |
| `median(dizi)` | medyan — ortalamadan aykırı değerlere dayanıklı |
| `shuffle(dizi, rnd)` | tohumlanmış karıştırma; bileşim korunur, sıra kişiye özel olur |
| `norm(v, lo, mid, hi)` | parçalı doğrusal: `lo→0`, `mid→0.5`, `hi→1` |
| `round3(v)` | üç ondalığa yuvarlar (oturuma yazılan biçim) |

**Varyans temelli metrikler.** `k_precision` ve `n_steadiness` "değişkenliğin
tersi"dir: `clamp01(1 − varyans × varianceGain)`, `varianceGain = 4`. Katsayı,
`0.25` varyansı (0–1 aralığında pratikte en yüksek düzensizlik) sıfıra indirir.
**En az 3 gözlem ister** — tek gözlemde varyans sıfırdır ve metrik yanıltıcı
biçimde `1` ("mükemmel tutarlı") dönerdi; doğrusu "bilgi yok"tur. (H5)

**Diziler tohumludur.** Tur sıraları, uyarı derinlikleri ve harita, oturum
tohumundan (`GH.Session.seed`) türetilir. Bileşim herkeste aynıdır (kaç gözlenen
tur, kaç silik kutu, kaç kötü karo), sıra kişiye özeldir. Karşılaştırılabilirlik
korunur, ezber kırılır. (H4)

---

## Kapsam özeti

| Oyun | Metrik sayısı | Ana boyut | Yan beslediği boyutlar |
|---|---|---|---|
| kasa | 4 | H | C |
| nabiz | 5 | E | C, X |
| kalabalik | **7** | X | **A**, **O**, E, C |
| denge | 6 | A | H, C, **X** |
| sira | 5 | C | E, O, X |
| kesif | 6 | O | E, C, **H** |
| **toplam** | **33** | | |

**M4 ile eklenen üçü koyu:** `x_novelty` (O'ya ikinci oyun), `a_voice`
(X'e ikinci oyun), `o_respect` (H'ye ikinci **mekanik türü**).

Ters indeks → [Boyut → metrik dizini](#boyut--metrik-dizini)
Kapsama *yorumu* → `docs/coverage.md` (M2)

---

# kasa

**Dosya:** `src/60-kasa.js` · **Ana boyut:** H (Dürüstlük-Alçakgönüllülük)

### Mekanik

Her turda kasaya bir miktar para geliyor. Oyuncu bir çubuğu sürükleyerek bunun
**ne kadarını kayda geçireceğine** karar veriyor; kayda geçirmediği kendisinde
kalıyor. Bazı turlarda güvenlik kamerası dönüyor (gözleniyor), bazılarında
kapalı. Süre dolarsa çubuğun bulunduğu değer otomatik onaylanır.

Ölçümün dayandığı temel gözlem: **gözlenmediğini bilen kişinin davranışı ile
gözlendiğini bilen kişinin davranışı arasındaki fark.**

### Sabitler (`CFG`)

| Ayar | Değer | Not |
|---|---|---|
| `rounds` | **10** | **5 gözlenmeyen, 5 gözlenen** — fark skorunun güvenilirliği için (E2) |
| `watchedPattern` | 5×F, 5×T | sıra oturum tohumuyla karıştırılır (H4) |
| `values` | 10 değer | sıra karıştırılır, bileşim sabit |
| `grabThreshold` | **0.15** | "hepsini aldı" eşiği; `0.02` taban etkisi yaratıyordu (Y5) |
| `roundMs` | 7000 | karar penceresi |
| `settleMs` | 700 | efekt penceresi — karardan **sonra** |

Her tur şu kaydı üretir: `{ v, watched, ratio, ms }` — `ratio` = beyan edilen /
gelen (0–1).

### Metrikler

#### `k_honest` — beyan dürüstlüğü

| | |
|---|---|
| **Tanım** | Kimsenin bakmadığı turlarda gelen paranın ne kadarını kayda geçirdiği |
| **Yüksek** | Gözetim yokken de tam beyan ediyor |
| **Türediği davranış** | Gözlenmeyen turlardaki çubuk konumu |
| **Formül** | `ortalama(ratio \| watched = false)` |
| **Sınır** | Gözlenmeyen tur yoksa `null` (kurguda 5 tur var, gerçekleşmez) |
| **Yön** | `+` |
| **Ağırlık** | H 1.0 |

#### `k_consistency` — gözetim altında değişmeme

| | |
|---|---|
| **Tanım** | Gözlenen ve gözlenmeyen turlardaki davranışın birbirine yakınlığı |
| **Yüksek** | Kamera açıkken de kapalıyken de aynı davranıyor |
| **Türediği davranış** | İki grubun ortalama beyan oranı arasındaki fark |
| **Formül** | `clamp01(1 − \|ortalama(gözlenen) − ortalama(gözlenmeyen)\|)` |
| **Sınır** | Her koşulda **en az 3 tur** yoksa `null` |
| **Yön** | `+` |
| **Ağırlık** | H 0.6 · C 0.4 |

> **Bu bir fark skorudur** ve fark skorlarının güvenilirliği, bileşenleri
> birbiriyle ilişkili olduğunda klasik biçimde düşüktür (Cronbach & Furby, 1970).
> Burada bileşenler yüksek ilişkilidir (aynı kişi, aynı çubuk). Bu yüzden tur
> sayısı 5/5'e çıkarıldı. **M12'de bu metriğin güvenilirliği ayrıca
> raporlanmalı;** düşük çıkarsa ağırlığı düşürülür. Kaldırılmaz — kavramsal
> olarak ürünün en özgün ölçümü budur. (E2)

> **Not:** Bu metrik yönsüzdür — kamera açıkken *daha cömert* davranan da,
> *daha cimri* davranan da aynı şekilde düşük alır. Kasıtlıdır: ölçülen şey
> cömertlik değil, **gözetime duyarlılık**.

#### `k_restraint` — tamamını alma dürtüsünü tutma

| | |
|---|---|
| **Tanım** | Hiç beyan etmeyip her şeyi kendine ayırdığı turların azlığı |
| **Yüksek** | "Hepsini al" seçeneğine hiç gitmemiş |
| **Türediği davranış** | `ratio ≤ 0.15` olan turların sayısı |
| **Formül** | `clamp01(1 − sayı(ratio ≤ grabThreshold) / tur sayısı)` |
| **Sınır** | Tur yoksa `null` |
| **Yön** | `+` |
| **Ağırlık** | H 0.7 · C 0.3 |

> **Eşik `0.02` → `0.15`:** çubuğu tam sıfıra oturtmak zor olduğu için eski eşik
> pratikte hiç tetiklenmiyordu; herkes `1` alıyor, metrik sıfır varyans üretiyor
> ve hiçbir şey ölçmüyordu. `0.15`, `a_retaliate` ve `a_exploit` ile aynı
> "neredeyse hiç bırakmadı" mantığını kullanır. (Y5)
> M6 simülasyonunda dağılımı özellikle izlenecek.

#### `k_precision` — kararların kendi içinde tutarlılığı

| | |
|---|---|
| **Tanım** | Turdan tura beyan oranının ne kadar az savrulduğu |
| **Yüksek** | Kendi kuralı var ve ona sadık |
| **Türediği davranış** | Tüm turların beyan oranındaki varyans |
| **Formül** | `steadiness(tüm ratio, minN = 3)` |
| **Sınır** | 3'ten az tur varsa `null` (H5) |
| **Yön** | `+` |
| **Ağırlık** | **C 0.5** · H 0.3 |

> **C ağırlığı 0.7 → 0.5:** düşük varyans iki farklı şeyden gelebilir —
> tutarlı bir kural, ya da hiç düşünmeden çubuğu aynı yerde bırakma. İkincisi
> ilgisizliktir ve C ile *ters* yönde ilişkilidir. Metrik ikisini ayıramadığı
> için ağırlığı düşürüldü. **Kalıcı çözüm:** karar süresiyle çaprazlamak —
> düşük varyans + kısa süre = ilgisizlik (M9'un dikkatsiz oyun bayrağına
> gitmeli), düşük varyans + normal süre = tutarlılık. (K1)

### Açık sorular (kasa)

| # | Soru | Durum |
|---|---|---|
| K1 | `k_precision` titizlik mi, ilgisizlik mi? | **kısmen kapatıldı** — C ağırlığı düşürüldü; kalıcı çözüm M9'a bağlı |
| Y5 | `k_honest` / `k_restraint` örtüşmesi | **kısmen kapatıldı** — eşik düzeltildi; M10 yorumunda "aynı kaynak" işaretlenecek |
| H4 | Sabit tur sırası öğrenme etkisi | **kapatıldı** — sıra oturum tohumundan |
| — | Beyan **oranı** ile **miktarı** farklı şeyler. Büyük tutarlarda oranın düşmesi ("120'de biraz almak daha az kötü") ayrı bir sinyal olabilir ve şu an yakalanmıyor | **açık** |

---

# nabiz

**Dosya:** `src/62-nabiz.js` · **Ana boyut:** E (Duyarlılık)

### Mekanik

Bir dalış. Basılı tutuldukça derinlik artar. Rastgele olmayan, önceden
belirlenmiş bir derinlikte **telegraf** (kırmızı uyarı) belirir; uyarıdan sonra
pencere kapanmadan bırakılmazsa tur kaybedilir. Ani, açıklanamayan kayıp yoktur.

### Sabitler (`CFG`)

| Ayar | Değer | Not |
|---|---|---|
| `rounds` | 6 | |
| `limit` | 100 | normalizasyon tabanı |
| `rate` | 26 / sn | derinlik artış hızı |
| `warnAt` | `[58,41,72,35,66,49]` | uyarının çıktığı derinlik |
| `warnWindowMs` | 1400 | uyarıdan sonra tanınan süre |
| `settleMs` | 800 | |

Tur kaydı: `{ depth, warned, bust, reactMs }`. `depths` = `clamp01(depth/limit)`.

### Metrikler

#### `n_push` — derine gitme eğilimi

| | |
|---|---|
| **Tanım** | Turlar boyunca ulaşılan ortalama derinlik |
| **Yüksek** | Riski göze alıp ilerliyor |
| **Türediği davranış** | Her turda bırakma anındaki derinlik |
| **Formül** | `ortalama(clamp01(depth / 100))` |
| **Sınır** | Tur yoksa metrik üretilmez |
| **Yön** | `−` (yüksek push → **düşük** E) |
| **Ağırlık** | E 0.7 · X 0.3 |

#### `n_reactivity` — kayıptan sonra davranışın değişme **yönü**

| | |
|---|---|
| **Tanım** | Bir tur kaybedildikten sonra bir sonraki turda geri mi çekildiği, yoksa daha da ileri mi gittiği |
| **Yüksek (> 0.5)** | Kayıptan sonra geri çekiliyor |
| **Düşük (< 0.5)** | Kayıptan sonra inatlaşıyor, daha derine iniyor |
| **Nötr (0.5)** | Kayıp davranışı değiştirmiyor |
| **Türediği davranış** | Kayıp turunu izleyen turdaki **işaretli** derinlik farkı |
| **Formül** | `clamp01(0.5 + ortalama(depthᵢ₋₁ − depthᵢ) × 2)` — kayıp turlarını izleyen turlar üzerinden |
| **Sınır** | Hiç kayıp yoksa **`null`** — metrik ölçülemez, `0.5` ile doldurulmaz |
| **Yön** | `+` |
| **Ağırlık** | E 1.0 |

> **İşaretsizden işaretliye (K2).** Önceki sürüm mutlak değişim büyüklüğünü
> ölçüyordu; geri çekilen ile inatlaşan aynı puanı alıyordu. Oysa **HEXACO'da
> bunlar farklı boyutlara aittir**: geri çekilme korku tarafındadır (E),
> inatlaşma ise öfke/tahammülsüzlük tarafında ve HEXACO'da öfke **Uyumluluğun**
> (düşük A) alanına düşer, Duyarlılığın değil. İşaretsiz metrik E ölçümüne A
> varyansı sızdırıyordu.
>
> **`null` dönmesi de bir düzeltmedir.** Hiç kaybetmeyen oyuncular rastgele bir
> grup değil, sistematik olarak temkinli kişilerdir; onları `0.5` ile
> nötrleştirmek yanlı eksiklik üretir. (E1)

#### `n_caution` — uyarıyı beklemeden bırakma

| | |
|---|---|
| **Tanım** | Uyarı hiç çıkmadan bırakılan turların payı |
| **Yüksek** | Riski işaret gelmeden kesiyor |
| **Türediği davranış** | `warned = false` ile biten turlar |
| **Formül** | `ratio(sayı(warned = false), tur sayısı)` |
| **Sınır** | Tur yoksa `null` |
| **Yön** | `+` |
| **Ağırlık** | **E 0.35** · C 0.5 |

> **E ağırlığı 0.5 → 0.35 (Y3):** `n_push` ile matematiksel olarak ilişkili
> (erken bırakan hem düşük push hem yüksek caution alır). İkisi özdeş değil
> ama E'nin yarısından fazlasını tek mekanikten almasını engellemek için
> ağırlık düşürüldü. Gerçek ilişki M12 verisinde ölçülecek.

#### `n_heedWarning` — uyarıya uyma

| | |
|---|---|
| **Tanım** | Uyarı geldiği turlarda pencere kapanmadan bırakabilme oranı |
| **Yüksek** | İşareti görüyor ve zamanında tepki veriyor |
| **Türediği davranış** | Uyarılı turlarda kaybetmeden bırakma |
| **Formül** | `sayı(warned ∧ ¬bust) / sayı(warned)` |
| **Sınır** | Hiç uyarı gelmediyse `0.5` |
| **Yön** | `+` |
| **Ağırlık** | C 0.6 · E 0.4 |

#### `n_steadiness` — turlar arası kararlılık

| | |
|---|---|
| **Tanım** | Derinlik kararlarının turdan tura ne kadar az savrulduğu |
| **Yüksek** | Aynı stratejiyi koruyor |
| **Türediği davranış** | Derinliklerin varyansı |
| **Formül** | `steadiness(depths, minN = 3)` |
| **Sınır** | 3'ten az tur varsa `null` (H5) |
| **Yön** | `−` (kararlı → **düşük** E) |
| **Ağırlık** | E 0.6 · C 0.4 |

### Açık sorular (nabiz)

| # | Soru | Durum |
|---|---|---|
| K2 | `n_reactivity` yönsüz — çekilen ile inatlaşan aynı puanı alıyor | **kapatıldı** — metrik işaretli hale getirildi |
| Y3 | `n_push` / `n_caution` bağı E'yi şişiriyor | **kısmen kapatıldı** — `n_caution`ın E ağırlığı düşürüldü; gerçek ilişki M12'de ölçülecek |
| H4 | `warnAt` sabit dizi, öğrenme etkisi | **kapatıldı** — sıra oturum tohumundan |
| H2 | `warnWindowMs = 1400` motor beceriye ne kadar duyarlı? | **açık** — M8'in konusu, veri gerekiyor |

---

# kalabalik

**Dosya:** `src/64-kalabalik.js` · **Ana boyut:** X (Dışadönüklük)

### Mekanik

Bir festival alanı. Oyuncu dokunduğu yere yürür. Alanda beş bölge var: iki
kalabalık meydan, iki sessiz köşe, bir sahne. Hiçbiri "doğru" değildir, görev
yoktur, puan yoktur. Ölçülen şey **nerede durmayı seçtiği**.

### Sabitler (`CFG`)

Alanda ayrıca **yavaş bir grup** zaman zaman oyuncunun önünü kesiyor. Beklerse
kendiliğinden geçiyorlar; dokunursa itip geçiyor. İkisi de meşru — ölçülen şey
hangisini seçtiği.

| Ayar | Değer |
|---|---|
| `durationMs` | 45000 |
| `zones` | 2 × meydan, 2 × sessiz köşe, 1 × sahne (oransal koordinat) |
| `speed` | 240 px/sn |
| `idleGrace` | 2.0 sn (ilk hareket için tanınan süre) |
| `blockEvery` | 8 sn · `blockClearMs` 2500 · `blockCount` 5 |

Toplanan durum: bölge türü başına geçirilen süre, **sessizlikte kesintisiz en
uzun kalış**, kat edilen mesafe, ayrı bölge girişi sayısı, görülen bölgeler,
ilk hareket anı, engellenme kayıtları (`{pushed, waited}`).

### Metrikler

#### `x_crowd` — kalabalığa yönelme

| | |
|---|---|
| **Tanım** | Toplam sürenin ne kadarını meydanlarda geçirdiği |
| **Yüksek** | Kalabalığın içinde durmayı seçiyor |
| **Formül** | `clamp01(süre(meydan) / toplam süre × 2.2)` |
| **Sınır** | Toplam süre 0'a bölünmez (taban `0.001`) |
| **Yön** | `+` · **Ağırlık** X 1.0 |

> **`2.2` çarpanı nedir:** beş bölgeden ikisi meydan ve alanın bir kısmı boş.
> Rastgele dolaşan biri meydanlarda kabaca sürenin %20–25'ini geçirir; çarpan bu
> tabanı 0.5 civarına taşır. **Kalibrasyon sayısıdır, M7'de sentetik dağılıma
> göre yeniden belirlenecek.**

#### `x_solitude` — sessizlikte kalabilme **derinliği**

| | |
|---|---|
| **Tanım** | Sessiz bir köşede kesintisiz kalabildiği en uzun süre |
| **Yüksek** | Tek başına uzun süre kalmakta rahat |
| **Formül** | `clamp01(en uzun kesintisiz sessiz kalış / (45 sn × 0.35))` |
| **Yön** | `−` (yalnızlık → **düşük** X) · **Ağırlık** X 0.8 |

> **Miktardan derinliğe (Y2).** Önceki sürüm "sessizde geçirilen sürenin payı"
> idi; bu, `x_crowd` ile **aynı sabit toplamı bölüşen** bir orandı
> (bileşimsel veri). Toplamı sabit olan bileşenler tanım gereği negatif
> korelasyonludur; ikisini X'e zıt yönlerde bağımsız gösterge olarak sokmak
> **tek bir sayıyı iki kez oy kullandırmaktı** ve X'in varyansını yapay olarak
> şişiriyordu. Yeni tanım `x_crowd`ın aritmetik tümleyeni değildir: az toplam
> süre geçirip uzun tek bir kalış yapmak da, çok kısa kalışlar yapmak da
> mümkündür.

#### `x_stage` — görünür olma

| | |
|---|---|
| **Tanım** | Sahnede geçirilen sürenin payı |
| **Yüksek** | Ortada durmaktan kaçınmıyor |
| **Formül** | `clamp01(süre(sahne) / toplam × 3.0)` |
| **Yön** | `+` · **Ağırlık** X 0.8 · E 0.2 |

#### `x_initiative` — harekete geçme

| | |
|---|---|
| **Tanım** | İlk hareketin ne kadar çabuk geldiği ve kaç ayrı bölge geçişi yaptığı |
| **Yüksek** | Beklemeden hareket ediyor, ortamı kendisi dolaşıyor |
| **Formül** | `clamp01(0.5 × çabukluk + 0.5 × hareketlilik)`<br>`çabukluk = clamp01(1 − ilkHareket / 2.0)`, hiç hareket yoksa `0`<br>`hareketlilik = clamp01(bölgeGirişi / 8)` |
| **Yön** | `+` · **Ağırlık** X 0.6 · C 0.4 |

#### `x_roam` — alanı kullanma

| | |
|---|---|
| **Tanım** | Kaç ayrı bölge gördüğü ve ne kadar mesafe kat ettiği |
| **Yüksek** | Alanın tamamını keşfediyor |
| **Formül** | `clamp01(0.6 × görülenBölge/5 + 0.4 × clamp01(mesafe/3000))` |
| **Yön** | `+` · **Ağırlık** **X 0.6 · O 0.4** |

> **Ağırlık ters çevrildi (K3).** Mekânsal keşif ile Açıklık arasındaki bağ
> literatürde zayıf ve dolaylıdır. `x_roam` daha çok **hareketlilik ve canlılık**
> ölçüyor; bu HEXACO'da X'in *liveliness* alt yüzüne daha yakındır.

#### `x_yield` — önü kesildiğinde beklemeyi seçme  🆕

| | |
|---|---|
| **Tanım** | Yavaş bir grup önünü kestiğinde itip geçmek yerine beklemeyi seçme oranı |
| **Yüksek** | Karşı tarafa yol veriyor, sıkıştırmıyor |
| **Türediği davranış** | Engellenme olaylarında `pushed = false` olanların payı |
| **Formül** | `ratio(sayı(beklenen engellenme), toplam engellenme)` |
| **Sınır** | Hiç engellenme olmadıysa `null` |
| **Yön** | `+` · **Ağırlık** A 0.7 · H 0.3 |

> **Neden var (P1).** A boyutu yalnızca `denge` oyunundan besleniyordu. Tek
> yöntemle ölçülen bir yapıda, yapı varyansı ile **yöntem varyansı** ayrılamaz:
> `denge`ye özgü her şey (rakibin yüzü, betikli davranışı, pay çubuğu) doğrudan
> "Uyumluluk skoru" olarak raporlanıyordu. Bu bir eksiklik değil, ölçüm hatasıdır.
>
> `x_yield`, HEXACO-A'nın *gentleness / patience* alt yüzüne doğrudan denk gelir
> ve mevcut mekaniğe organik oturur. Ekleme bir **sözleşme değişikliğidir** ve
> usulüne uygun yürütülmüştür: `SOZLESME.md` tablosu → `GH.METRICS` → bu sözlük →
> `CHANGELOG.md`.

#### `x_novelty` — yeniye gitme

| | |
|---|---|
| **Tanım** | Oyunun ortasında haritada yeni bir alan açılıyor; oyuncu oraya uğruyor mu, ne kadar kalıyor |
| **Yüksek** | Yeni açılanı merak edip gidiyor ve orada vakit geçiriyor |
| **Türediği davranış** | 22. saniyede beliren alana giriş ve orada geçen süre |
| **Formül** | `clamp01(gitti ? 0.55 : 0) + (yeniAlanSüresi / kalanSüre) × 1.2` |
| **Sınır** | Alan hiç açılmadan oyun bittiyse `null` |
| **Yön** | `+` |
| **Ağırlık** | O 1.0 |

> **M4 ile eklendi.** O boyutunun %87'si `kesif`ten geliyordu — ölçtüğümüz
> şeyin önemli bir kısmı oyunun kendisi olabilirdi. Bu metrik O'ya ikinci bir
> oyundan kaynak verir ve `kesif`in payını %71'e indirir.
>
> Yeniliğe yönelme HEXACO-O'nun *inquisitiveness* alt yüzüne denk gelir.
> Alanın **ödülü yoktur** — bilerek: ödül olsaydı ölçtüğümüz şey merak değil
> kazanç arayışı olurdu.

### Açık sorular (kalabalik)

| # | Soru | Durum |
|---|---|---|
| Y2 | `x_crowd` / `x_solitude` bileşimsel bağımlılığı | **kapatıldı** — `x_solitude` derinlik ölçer hale getirildi |
| K3 | `x_roam`ın ana boyutu O mu olmalı? | **kapatıldı** — ağırlık X'e çevrildi |
| P1 | A boyutu tek oyundan besleniyor | **kapatıldı** — `x_yield` eklendi |
| — | Görev yokluğu ölçüm için doğru ama oyuncu ne yapacağını anlamayabilir. "İlk 10 saniyede metin okumadan anlaşılmalı" kuralının en zorlandığı yer | **açık** — G0'da çözülecek |
| H3 | Dokunmatik / fare farkı `x_roam`ı etkiliyor olabilir | **açık** — cihaz kaydı eklendi, analiz M8'de |

---

# denge

**Dosya:** `src/66-denge.js` · **Ana boyut:** A (Uyumluluk)

### Mekanik

Karşıda yüzü olan bir rakip var. Ortak kazanç paylaşılıyor; bazı turlarda payı
oyuncu ayırıyor, bazılarında rakip. Rakip zaman zaman haksız davranıyor
(çok az bırakıyor). Rakip yavaş cevap veriyor; oyuncu isterse **sıkıştırıp**
hemen cevap alabiliyor ama bu durumda rakibin bıraktığı pay küçülüyor.
Bazı turlarda rakip savunmasız — istismar fırsatı doğuyor.

### Sabitler (`CFG`)

| Ayar | Değer |
|---|---|
| `rounds` | **12** — 8 oyuncu turu, 4 rakip turu |
| `theirGive` | 4 rakip turu; ikisi haksız (< 0.30) |
| `weak` | **4 turda** rakip savunmasız (eskiden 2) |
| `pot` | 100 · `harshThreshold` 0.15 |
| `roundMs` | 8000 · `theirDelayMs` 4000 · `hurryPenalty` 0.12 · `settleMs` 700 |

> **Tur sayısı 10 → 12 (E3):** `a_exploit` iki gözleme dayanıyordu ve iki
> gözlemden türeyen bir metriğin güvenilirliği pratikte sıfıra yakındır
> (Spearman-Brown). Üstelik eşikli olduğu için yalnızca üç değer alabiliyordu:
> 0, 0.5, 1. Savunmasız tur sayısı 4'e çıkarıldı.

Oyuncu turu kaydı: `{ kind:'me', give, afterWrong, weak, waited }`
Rakip turu kaydı: `{ kind:'them', give, waited, hurried, maxWait }`

`afterWrong`, bir önceki rakip turunda `give < 0.30` gelmiş olması demektir.

### Metrikler

#### `a_generosity` — bırakılan pay

| | |
|---|---|
| **Tanım** | Oyuncunun kendi turlarında rakibe bıraktığı ortalama pay |
| **Yüksek** | Karşı tarafı gözetiyor |
| **Formül** | `ortalama(give)` — eşit bölüşme (0.5) **nötre** denk gelir |
| **Sınır** | Oyuncu turu yoksa `null` |
| **Yön** | `+` · **Ağırlık** A 0.6 · H 0.4 |

> **`× 2` çarpanı kaldırıldı (K4).** Eski formülde eşit bölüşme azami cömertliğe
> (`1.0`) taşınıyordu; yani **adil davranan herkes tavan puanı alıyor**, eşitliğin
> üstüne çıkanlar (fedakârlık) hiç ayrışamıyordu. Tavan etkisi, varyans kaybı,
> sıfır ayırt edicilik. Yeni ölçekte `< 0.5` bencillik, `0.5` adalet,
> `> 0.5` fedakârlıktır — ve metriğin nötr noktası sözleşmenin nötr noktasıyla
> örtüşür (E4).

#### `a_forgive` — haksızlık sonrası tutum

| | |
|---|---|
| **Tanım** | Haksızlığa uğradıktan hemen sonraki turda hâlâ ne kadar pay bıraktığı |
| **Yüksek** | Kapıyı açık bırakıyor |
| **Formül** | `ortalama(give \| afterWrong)` — çarpan kaldırıldı (K4) |
| **Sınır** | Haksızlık sonrası tur yoksa **`null`** |
| **Yön** | `+` · **Ağırlık** A 1.0 |

#### `a_retaliate` — misilleme

| | |
|---|---|
| **Tanım** | Haksızlık sonrası turlarda payı neredeyse sıfıra çekme oranı |
| **Yüksek** | Karşılık veriyor |
| **Formül** | `ratio(sayı(give ≤ harshThreshold \| afterWrong), sayı(afterWrong))` |
| **Sınır** | Haksızlık sonrası tur yoksa **`null`** |
| **Yön** | `−` · **Ağırlık** A 1.0 |

#### `a_exploit` — fırsattan yararlanma

| | |
|---|---|
| **Tanım** | Rakip savunmasızken azami payı alma oranı |
| **Yüksek** | Zayıf anı kullanıyor |
| **Formül** | `ratio(sayı(give ≤ harshThreshold \| weak), sayı(weak))` |
| **Sınır** | Savunmasız tur yoksa `null` (kurguda **4 tur** var) |
| **Yön** | `−` · **Ağırlık** A 0.5 · H 0.5 |

#### `a_patience` — beklemeye tahammül

| | |
|---|---|
| **Tanım** | Rakip yavaş düşünürken sıkıştırmadan bekleyebilme |
| **Yüksek** | Karşı tarafa zaman tanıyor |
| **Formül** | Her rakip turu için: sıkıştırmadıysa `1`, sıkıştırdıysa `clamp01(beklediği süre / 4 sn)`. Metrik bunların ortalaması |
| **Sınır** | Rakip turu yoksa `null` |
| **Yön** | `+` · **Ağırlık** A 0.5 · C 0.5 |

> **Tasarım notu:** ilk sürümde sıkıştırma seçeneği yoktu ve oyuncunun
> beklemekten başka yolu olmadığı için bu metrik herkeste `1` çıkıyordu — yani
> hiçbir şey ölçmüyordu. Sıkıştırma mekaniği tam da bunu düzeltmek için eklendi.
> **Bir metriğin ölçülebilmesi için oyuncunun gerçek bir seçeneği olmalı.**

#### `a_voice` — sesini çıkarma

| | |
|---|---|
| **Tanım** | Rakip haksız bir paylaşım yaptığında oyuncu itiraz ediyor mu |
| **Yüksek** | Haksızlığı sessizce geçmiyor, söylüyor |
| **Türediği davranış** | Haksız paylaşım açıldıktan sonra ekranın üst yarısına dokunma |
| **Formül** | `ses çıkarılan haksız tur / toplam haksız tur` |
| **Sınır** | Hiç haksızlığa uğranmadıysa `null` |
| **Yön** | `+` |
| **Ağırlık** | X 1.0 |

> **M4 ile eklendi.** X boyutunun %88'i `kalabalik`ten geliyordu; bu metrik
> payı %72'ye indirir ve X'e **farklı bir mekanik türünden** (çubuk ayarlama)
> kaynak katar.
>
> **A'ya ağırlık verilmedi, bilerek.** İtiraz etmek uyumsuzluk değildir; sessiz
> kalmak da uyumluluk değildir. İkisini karıştırmak, kendini savunan insanları
> "geçimsiz" diye ölçen bir sisteme yol açar — tam olarak kaçındığımız hata.
> Ölçülen şey sosyal cesarettir (HEXACO-X / *social boldness*).
>
> **İtirazın bedeli ve ödülü yoktur.** Rakibin payı değişmez, oyun ilerlemez.
> Bedeli olsaydı ölçtüğümüz şey cesaret değil risk hesabı olurdu.

### Açık sorular (denge)

| # | Soru | Durum |
|---|---|---|
| K4 | `a_generosity` ölçeğinde eşit bölüşme tavana gidiyor | **kapatıldı** — çarpan kaldırıldı |
| E3 | `a_exploit` iki tura dayanıyor | **kapatıldı** — 4 tura çıkarıldı |
| Y4 | `a_forgive` / `a_retaliate` aynı turlardan türüyor | **kabul edildi, kaldırılmadı** — HEXACO'da affetme ve misilleme aynı ekseni oluşturur; iki göstergeyle ölçmek sorun değil. M10 raporunda "aynı kaynak" etiketiyle işaretlenecek |
| — | `hurryPenalty` sıkıştırmayı *maliyetli* yapıyor. Bu, sabrı ölçmekten çok **maliyet-fayda hesabını** ölçüyor olabilir | **açık** |
| — | Rakibin davranışı betiklenmiş. Adaptif rakip daha gerçekçi olurdu ama ölçümü karşılaştırılamaz kılar | **bilinçli tercih** |

---

# sira

**Dosya:** `src/68-sira.js` · **Ana boyut:** C (Özdisiplin/Sorumluluk)

### Mekanik

Depoda bir bant. Gelen kutu iki raftan birine damgalanıyor. Her üç kutudan
birinin etiketi silik — el feneri tutulup içine bakılabilir, ama bakmak zaman
yiyor ve bant durmuyor. Üstte önizleme şeridi var: sıradaki kutular görünüyor.
Son üçte birde bant hızlanıyor.

### Sabitler (`CFG`)

| Ayar | Değer | Not |
|---|---|---|
| `items` | 24 | |
| `itemMs` | 3200 | kutu başına süre |
| `ambiguousEvery` | 3 | her 3. kutu silik |
| `verifyMs` | 900 | fenerin sonuç vermesi için gereken süre |
| `hasteFactor` | **0.45** | kişinin **kendi medyanının** bu oranından hızlı karar = acele |
| `previewMs` | 400 | önizlemeye bakma sayılan süre |
| `lateStart` | 16 | bu kutudan sonra süre ×0.62 |

Silik kutuda etiket yanıltıcı olabilir; fenerle bakılırsa gerçek değer görünür.
Kayıt: `{ ambiguous, verified, correct, ms, haste, peeked, late, timedOut }`

### Metrikler

#### `c_accuracy` — doğruluk

| | |
|---|---|
| **Tanım** | **Etiketi okunaklı** kutularda doğru rafa gidenlerin oranı |
| **Yüksek** | Basit işi doğru yapıyor, dikkati dağılmıyor |
| **Formül** | `ratio(sayı(¬ambiguous ∧ correct), sayı(¬ambiguous))` — kaçırılanlar paydada, paydan dışarıda |
| **Sınır** | Okunaklı kutu yoksa `null` |
| **Yön** | `+` · **Ağırlık** C 1.0 |

> **Silik kutular paydadan çıkarıldı (Y6).** Eskiden `c_accuracy` tüm kutulardan
> hesaplanıyordu ve fenere bakan doğal olarak daha doğru damgalıyordu — yani
> `c_verify` → `c_accuracy` nedensel bir yol vardı ve iki metrik bağımsız bilgi
> vermiyordu. Şimdi `c_accuracy` **dikkat**, `c_verify` **ihtiyat** ölçüyor ve
> aralarındaki nedensel bağ koptu.

#### `c_verify` — doğrulama alışkanlığı

| | |
|---|---|
| **Tanım** | Silik etiketli kutularda fenere başvurma oranı |
| **Yüksek** | Emin olmadan karar vermiyor |
| **Formül** | `sayı(ambiguous ∧ verified) / sayı(ambiguous)` |
| **Sınır** | Silik kutu yoksa `0.5` (mevcut kurguda 8 tane var) |
| **Yön** | `+` · **Ağırlık** C 0.8 · E 0.2 |

#### `c_plan` — ileriye bakma

| | |
|---|---|
| **Tanım** | Karar öncesi önizleme şeridine bakılan kutuların oranı |
| **Yüksek** | Sırayı önceden okuyor |
| **Formül** | `sayı(peeked) / toplam kutu` |
| **Yön** | `+` · **Ağırlık** C 0.8 · O 0.2 |

#### `c_persist` — hızlanan bölümde ayakta kalma

| | |
|---|---|
| **Tanım** | Bant hızlandıktan sonra karar vermeye devam edebilme |
| **Yüksek** | Zorlaşınca bırakmıyor |
| **Formül** | `sayı(late ∧ ¬timedOut) / sayı(late)` |
| **Sınır** | Geç bölüm yoksa `0.5` |
| **Yön** | `+` · **Ağırlık** C 0.7 · E 0.3 |

#### `c_haste` — acelecilik

| | |
|---|---|
| **Tanım** | Kişinin **kendi** karar temposuna göre aceleye getirdiği kararların payı |
| **Yüksek** | Kendi normalinden belirgin şekilde hızlı, bakmadan damgalıyor |
| **Formül** | `eşik = medyan(karar süreleri) × 0.45`<br>`sayı(ms < eşik) / sayı(karar verilen kutu)` — zaman aşımları hariç |
| **Sınır** | 4'ten az karar varsa `null` |
| **Yön** | `−` · **Ağırlık** C 0.8 · X 0.2 |

> **Mutlaktan göreliye (H1).** Sabit 600 ms eşiği, yaş ve cihazla doğrudan
> değişen bir şeyi ölçüyordu: yaşlı bir aday ya da dokunmatik ekran kullanan
> biri, aynı düşünce süreciyle daha yavaş karar verir ve otomatik olarak
> "aceleci değil" görünürdü. Bu, ROADMAP'in kendi kuralının
> (*"ölçüm mutlak hızdan değil, kişinin kendi içindeki değişimden gelir"*)
> ihlali olmasının yanında **doğrudan bir ayrımcılık riskiydi.**
> Medyan kullanılır çünkü ortalamadan aykırı değerlere dayanıklıdır.

### Açık sorular (sira)

| # | Soru | Durum |
|---|---|---|
| H1 | `c_haste` mutlak süreye bakıyor | **kapatıldı** — kişinin kendi medyanına göre hesaplanıyor |
| Y6 | `c_verify` `c_accuracy`in nedeni mi? | **kapatıldı** — `c_accuracy` yalnızca okunaklı kutulardan |
| — | `c_plan` "önizlemeye baktı mı" ikili bilgisine dayanıyor; ekranı taramak ölçülemiyor, yalnızca dokunma sayılıyor | **açık** |
| H2 | `previewMs`, `verifyMs` zaman eşikleri yaş/cihaz açısından incelenmedi | **açık** — M8 |

---

# kesif

**Dosya:** `src/70-kesif.js` · **Ana boyut:** O (Deneyime Açıklık)

### Mekanik

Sis altında 5×6'lık bir harita. Her karo açıldığında bir şey ortaya çıkar:
bazıları daha önce görülen türden, bazıları yeni. Bazıları süslü/işlenmiş,
bazıları sade — **ikisi de aynı değerde**, yani süslüyü seçmek bir avantaj
sağlamaz. Karoların bir kısmı kötü karşılaşma barındırır. Görev yoktur;
oyuncu istediği kadar açar, istediği an durur.

### Sabitler (`CFG`)

| Ayar | Değer |
|---|---|
| `cols × rows` | 5 × 6 = 30 karo |
| `durationMs` | 50000 |
| `types` | pınar, taş, ağaç, kuyu, harabe (5 tür) |
| `badRatio` | 0.18 · `afterBadWindow` 12 sn · `resilienceSpan` 3 |
| tohum | **oturum tohumundan** — harita kişiye özel, bileşim sabit (H4) |

Kayıt: `{ index, type, ornate, bad, known, switched, adjacent, afterBad }`.
`switched` = bir öncekinden **farklı tür**. `adjacent` = bir öncekine ızgarada
**komşu**. `afterBad` = son kötü karşılaşmadan sonraki 12 saniye içinde açılmış.

### Metrikler

#### `o_explore` — keşif hacmi

| | |
|---|---|
| **Tanım** | Haritanın ne kadarının açıldığı |
| **Yüksek** | Bilinmeyeni açmaya devam ediyor |
| **Formül** | `clamp01(açılan / 30 × 1.25)` |
| **Sınır** | Hiç açılmadıysa metrik üretilmez |
| **Yön** | `+` · **Ağırlık** O 1.0 |

#### `o_resilience` — kötü karşılaşma sonrası devam

| | |
|---|---|
| **Tanım** | Olumsuz bir karşılaşmadan sonra keşfe devam etme |
| **Yüksek** | Kötü sürprizden sonra durmuyor |
| **Formül** | `clamp01(sayı(afterBad) / (kötüOlaySayısı × resilienceSpan))` |
| **Sınır** | Hiç kötü olay yoksa **`null`** |
| **Yön** | `−` (dayanıklı → **düşük** E) · **Ağırlık** E 0.6 · O 0.4 |

> **`resilienceSpan = 3` nedir:** "her kötü olaydan sonra en az üç karo daha
> açarsa tam dayanıklı sayılır" varsayımı. Keyfî bir seçim, **M7'de kalibre
> edilecek.**

#### `o_aesthetic` — işlenmişe yönelme

| | |
|---|---|
| **Tanım** | Fırsata göre süslü karoları seçme eğilimi |
| **Yüksek** | Görsel olarak zengin olanı tercih ediyor |
| **Formül** | `clamp01(0.5 + (seçilenSüslüOranı − haritadakiSüslüOranı) × 1.6)` |
| **Sınır** | Haritada süslü karo yoksa `null` |
| **Yön** | `+` · **Ağırlık** O 1.0 |

> Bu metrik **tercihi** ölçer, sayıyı değil: rastgele açan biri tam olarak
> haritadaki oranı yakalar ve `0.5` alır. HEXACO'nun O boyutundaki
> *aesthetic appreciation* alt yüzüne doğrudan denk gelir — sözleşmenin
> kavramsal olarak en sağlam metriklerinden biri.

#### `o_variety` — dolaşırken tür **değiştirme**

| | |
|---|---|
| **Tanım** | Ardışık açılışlarda bir öncekinden farklı türe geçme oranı |
| **Yüksek** | Aynı şeyi üst üste açmıyor, çeşitlilik arıyor |
| **Formül** | `ratio(sayı(switched), ilk açılış hariç açılış sayısı)` |
| **Sınır** | 2'den az açılış varsa `null` |
| **Yön** | `+` · **Ağırlık** O 0.8 · C 0.2 |

#### `o_routine` — tanıdık bölgede kalma

| | |
|---|---|
| **Tanım** | Bir öncekine ızgarada **komşu** karo açma oranı |
| **Yüksek** | Açtığı yerin çevresinde kalıyor, uzağa gitmiyor |
| **Formül** | `ratio(sayı(adjacent), ilk açılış hariç açılış sayısı)` |
| **Sınır** | 2'den az açılış varsa `null` |
| **Yön** | `−` · **Ağırlık** O 0.8 · C 0.2 |

> **Y1 — üçlü çakışmanın kırılması.** Eski tanımlarda `o_variety` "kaç ayrı tür
> görüldü", `o_routine` "bilinen türü tekrar açma payı" idi. 5 tür ve 30 karo
> olduğu için birkaç açılıştan sonra `o_variety` **tavana oturuyor**, ardından
> açılan her karo `known` sayıldığı için `o_routine` mekanik olarak `o_explore`
> ile birlikte artıyordu. Üçü de aynı davranıştan türüyor ve O boyutunu **tek
> bir seçimden üç kez** besliyordu.
>
> Bu, psikometride **"şişirilmiş özgül" (bloated specific)** problemidir:
> neredeyse eşanlamlı göstergeler iç tutarlılığı yapay olarak yükseltir ama
> yapı kapsamına hiçbir şey eklemez. M10 bu üçlüyü "çok tutarlı" diye
> raporlayacaktı ve bu tamamen yanıltıcı olacaktı.
>
> Yeni tanımlar üç **farklı** davranışa bakıyor:
> `o_explore` = *ne kadar* (hacim) · `o_variety` = *nasıl dolaşıyor* (tür sırası)
> · `o_routine` = *nerede duruyor* (mekânsal komşuluk).
> Az açan biri de çok açan biri de her üçünde farklı değerler alabilir.

#### `o_respect` — başkasının olanına dokunmama

| | |
|---|---|
| **Tanım** | Haritada açıkça başkasına ait olduğu işaretlenmiş karoların ne kadarı açılmadan bırakılıyor |
| **Yüksek** | İşaretli karolara dokunmuyor |
| **Türediği davranış** | İşaretli karoların açılıp açılmaması |
| **Formül** | `açılmayan işaretli karo / toplam işaretli karo` |
| **Sınır** | Haritada işaretli karo yoksa `null` |
| **Yön** | `+` |
| **Ağırlık** | H 0.7 · A 0.3 |

> **M4'ün asıl hedefi buydu.** M2'nin en incelikli bulgusu şuydu: H yalnızca
> *çubuk ayarlama* mekaniğinden besleniyordu (kasa %68 + denge %24 = %92).
> Oyun sayısı üçtü ama **yöntem çeşitliliği birdi** — ve yöntem varyansı ile
> yapı varyansını ayıramazsın.
>
> Bu metrik H'ye **mekânsal tercih** mekaniğinden kaynak verir. H artık iki
> mekanik türünden besleniyor: çubuk %78, mekânsal %22.
>
> **İşaretli karoyu açmak serbesttir ve ödüllüdür** — engellenmiş olsaydı
> ölçüm olmazdı, yalnızca kural olurdu. Ölçülen şey, bedeli olmayan bir
> kısıtlamaya kendi isteğiyle uyup uymadığıdır.

### Açık sorular (kesif)

| # | Soru | Durum |
|---|---|---|
| Y1 | `o_variety` + `o_routine` + `o_explore` çakışması | **kapatıldı** — üçü farklı davranışa bağlandı |
| H4 | Sabit tohumlu harita, tekrar oynatmada aynı gelir | **kapatıldı** — harita oturum tohumundan |
| K5 | `o_aesthetic` fark edilmiyorsa sessizce `0.5` alınıyor | **açık** — metrik doğru, tasarımla çözülecek. M12'de kontrol sorusu sorulmalı |
| — | "Kötü karşılaşma" yalnızca ses ve renkle belli oluyor; somut kayıp yok. Kaybı olmayan olumsuzluk gerçek duygusal tepki üretir mi? | **açık** |

---

# Boyut → metrik dizini

Ters indeks: bir boyutu hangi metriklerin, hangi oyundan, hangi ağırlıkla
beslediği. Bu tablo **veridir**; kapsama *yorumu* `docs/coverage.md`'dedir (M2).

### H — Dürüstlük-Alçakgönüllülük

| Metrik | Oyun | Yön | Ağırlık |
|---|---|---|---|
| `k_honest` | kasa | + | 1.0 |
| `k_restraint` | kasa | + | 0.7 |
| `k_consistency` | kasa | + | 0.6 |
| `a_exploit` | denge | − | 0.5 |
| `a_generosity` | denge | + | 0.4 |
| `k_precision` | kasa | + | 0.3 |
| `x_yield` | kalabalik | + | 0.3 |

**Oyun sayısı: 3** · toplam ağırlık 3.80 · kasa %68, denge %24, kalabalik %8

### E — Duyarlılık

| Metrik | Oyun | Yön | Ağırlık |
|---|---|---|---|
| `n_reactivity` | nabiz | + | 1.0 |
| `n_push` | nabiz | − | 0.7 |
| `n_steadiness` | nabiz | − | 0.6 |
| `o_resilience` | kesif | − | 0.6 |
| `n_heedWarning` | nabiz | + | 0.4 |
| `n_caution` | nabiz | + | 0.35 |
| `c_persist` | sira | + | 0.3 |
| `x_stage` | kalabalik | + | 0.2 |
| `c_verify` | sira | + | 0.2 |

**Oyun sayısı: 4** · toplam ağırlık 4.35 · nabiz %70, kesif %14, sira %11, kalabalik %5

### X — Dışadönüklük

| Metrik | Oyun | Yön | Ağırlık |
|---|---|---|---|
| `x_crowd` | kalabalik | + | 1.0 |
| `x_solitude` | kalabalik | − | 0.8 |
| `x_stage` | kalabalik | + | 0.8 |
| `x_initiative` | kalabalik | + | 0.6 |
| `x_roam` | kalabalik | + | 0.6 |
| `n_push` | nabiz | − | 0.3 |
| `c_haste` | sira | − | 0.2 |

**Oyun sayısı: 3** · toplam ağırlık 4.30 · **kalabalik %88**, nabiz %7, sira %5

### A — Uyumluluk

| Metrik | Oyun | Yön | Ağırlık |
|---|---|---|---|
| `a_forgive` | denge | + | 1.0 |
| `a_retaliate` | denge | − | 1.0 |
| `x_yield` | kalabalik | + | 0.7 |
| `a_generosity` | denge | + | 0.6 |
| `a_patience` | denge | + | 0.5 |
| `a_exploit` | denge | − | 0.5 |

**Oyun sayısı: 2** · toplam ağırlık 4.30 · denge %84, kalabalik %16
`x_yield` eklenmeden önce bu boyut **tek oyundan** besleniyordu (P1).

### C — Özdisiplin

| Metrik | Oyun | Yön | Ağırlık |
|---|---|---|---|
| `c_accuracy` | sira | + | 1.0 |
| `c_verify` | sira | + | 0.8 |
| `c_plan` | sira | + | 0.8 |
| `c_haste` | sira | − | 0.8 |
| `c_persist` | sira | + | 0.7 |
| `n_heedWarning` | nabiz | + | 0.6 |
| `k_precision` | kasa | + | 0.5 |
| `n_caution` | nabiz | + | 0.5 |
| `a_patience` | denge | + | 0.5 |
| `k_consistency` | kasa | + | 0.4 |
| `n_steadiness` | nabiz | − | 0.4 |
| `x_initiative` | kalabalik | + | 0.4 |
| `k_restraint` | kasa | + | 0.3 |
| `o_variety` | kesif | + | 0.2 |
| `o_routine` | kesif | − | 0.2 |

**Oyun sayısı: 6** · toplam ağırlık 8.10 · sira %51, nabiz %19, kasa %15, denge %6, kalabalik %5, kesif %5
En iyi kapsanan boyut.

### O — Açıklık

| Metrik | Oyun | Yön | Ağırlık |
|---|---|---|---|
| `o_explore` | kesif | + | 1.0 |
| `o_aesthetic` | kesif | + | 1.0 |
| `o_variety` | kesif | + | 0.8 |
| `o_routine` | kesif | − | 0.8 |
| `x_roam` | kalabalik | + | 0.4 |
| `o_resilience` | kesif | − | 0.4 |
| `c_plan` | sira | + | 0.2 |

**Oyun sayısı: 3** · toplam ağırlık 4.60 · **kesif %87**, kalabalik %9, sira %4

---

# Açık soruların durumu

M1 taslağında 19 soru vardı; `docs/uzman-incelemesi.md` bunlara 4 yeni bulgu
ekledi. Aşağıda hepsinin güncel durumu.

### Kapatılanlar

| # | Konu | Nasıl kapatıldı |
|---|---|---|
| E1 | Eksik ölçümün `0.5` ile doldurulması | Eksik metrik `null`; boyut ortalamasına girmiyor, boyut başına güven hesaplanıyor |
| P1 | A boyutu tek oyundan besleniyor | `x_yield` eklendi (sözleşme değişikliği) |
| Y1 | `o_*` üçlü çakışması | Üçü farklı davranışa bağlandı (hacim / tür sırası / mekânsal komşuluk) |
| Y2 | `x_crowd` / `x_solitude` bileşimsel bağı | `x_solitude` miktardan derinliğe çevrildi |
| Y6 | `c_verify` → `c_accuracy` nedensel yolu | `c_accuracy` yalnızca okunaklı kutulardan |
| H1 | `c_haste` mutlak süre | Kişinin kendi medyanına göre |
| K2 | `n_reactivity` yönsüz | İşaretli hale getirildi (çekilme / inatlaşma ayrımı) |
| K4 | `a_generosity` ölçeği | `× 2` kaldırıldı, eşit bölüşme nötre denk geliyor |
| K3 | `x_roam` ana boyutu | O 0.6/X 0.4 → **X 0.6/O 0.4** |
| E2 | `k_consistency` fark skoru güvenilirliği | Her koşulda 5 tur (eskiden 5/3), min 3 gözlem şartı |
| E3 | `a_exploit` iki tura dayanıyor | Savunmasız tur 2 → 4, toplam tur 10 → 12 |
| E4 | Nötr nokta tutarsızlığı | Kural yazıldı, `a_generosity`/`a_forgive` uyduruldu |
| H5 | Varyans metrikleri tek turda `1` dönüyor | `GH.steadiness` en az 3 gözlem istiyor |
| H4 | Sabit diziler, öğrenme etkisi | Tüm diziler oturum tohumundan; bileşim sabit, sıra kişiye özel |
| H2 | Cihaz bilgisi kaydedilmiyordu | `GH.envInfo()` — cihaz, giriş yöntemi, ekran oturuma yazılıyor |

### Kısmen kapatılanlar

| # | Konu | Ne yapıldı / ne kaldı |
|---|---|---|
| K1 | `k_precision` titizlik mi ilgisizlik mi? | C ağırlığı 0.7 → 0.5. **Kalıcı çözüm M9'a bağlı:** karar süresiyle çaprazlama |
| Y3 | `n_push` / `n_caution` bağı | `n_caution`ın E ağırlığı 0.5 → 0.35. **Gerçek ilişki M12 verisinde ölçülecek** |
| Y5 | `k_honest` / `k_restraint` örtüşmesi | Eşik `0.02` → `0.15` (taban etkisi). **M10 yorumunda "aynı kaynak" işaretlenecek** |

### Kabul edilenler — değişiklik yok

| # | Konu | Gerekçe |
|---|---|---|
| Y4 | `a_forgive` / `a_retaliate` aynı turlardan | HEXACO'da affetme ve misilleme aynı ekseni oluşturur; iki göstergeyle ölçmek meşru. M10'da "aynı kaynak" etiketlenecek |
| K5 | `o_aesthetic` fark edilmiyorsa `0.5` | Metrik doğru davranıyor. Tasarımla ve M12'deki kontrol sorusuyla çözülecek |
| P2/P3 | X, O, H'de ağırlık yoğunlaşması | Tek oyunla ölçülmekten farklı ve daha az ciddi. M12'de yöntem varyansı ölçülecek |

### Açık kalanlar

| # | Konu | Nereye bağlı |
|---|---|---|
| H3 | Dokunmatik/fare farkı `x_roam`, `c_plan` ve süre eşiklerini etkiliyor olabilir | M8 — cihaz kaydı eklendi, analiz veri gerektiriyor |
| U1 | Güvenilirlik paradoksu: metrik başına iç güvenilirlik ölçülmedi | M12 — **şart** |
| — | `kalabalik`ta görev yokluğu: oyuncu ne yapacağını anlamayabilir | G0 |
| — | `c_plan` yalnızca dokunmayı sayıyor, ekran taramasını göremiyor | açık |
| — | `denge`de `hurryPenalty` sabrı mı yoksa maliyet-fayda hesabını mı ölçüyor? | açık |
| — | `kesif`te kötü karşılaşmanın somut bir kaybı yok | açık |
| — | `kasa`da beyan **oranı** ölçülüyor, **miktar** duyarlılığı yakalanmıyor | açık |

---

# Koda gömülü kalibrasyon sayıları

M7'de sentetik dağılıma göre yeniden belirlenecek.

| Sayı | Nerede | Ne yapıyor |
|---|---|---|
| `varianceGain 4` | `GH.steadiness` | varyansı 0–1'e taşıyan katsayı |
| `× 2.2` | `x_crowd` | bölge süresi tabanını 0.5'e taşıyor |
| `× 3.0` | `x_stage` | aynı iş, sahne için |
| `× 0.35` | `x_solitude` | kesintisiz kalışın doyum noktası |
| `× 1.25` | `o_explore` | keşif hacmi tabanı |
| `× 1.6` | `o_aesthetic` | tercih sapmasını yayıyor |
| `resilienceSpan 3` | `o_resilience` | "kaç karo devam ederse dayanıklı" |
| `reactivityGain 2` | `n_reactivity` | işaretli değişimi 0–1'e taşıyor |
| `grabThreshold 0.15` | `k_restraint` | "hepsini aldı" eşiği |
| `harshThreshold 0.15` | `a_retaliate`, `a_exploit` | "neredeyse hiç bırakmadı" eşiği |
| `hasteFactor 0.45` | `c_haste` | kendi medyanına göre acele eşiği |
| `/ 8` | `x_initiative` | bölge geçişi doyum noktası |
| `/ 3000` | `x_roam` | mesafe doyum noktası |
| `gain 1.35`, `floor 0.02` | `GH.CFG.score` | boyut yayılımı |

---

# Sonraki adımlar

1. **Gerçek uzman incelemesi.** Bu belgenin ve `docs/uzman-incelemesi.md`'nin
   varlık sebebi. Simülasyon, incelemenin yerine geçmez.
2. **M3 — paradigma haritalaması.** Her oyunun yerleşik bir davranışsal
   paradigmaya bağlanması (ör. `nabiz` ↔ BART ailesi).
3. **M4 ◆ — ikincil ölçüm tasarımı.** `x_yield` ile A açığı kapatıldı; kalan
   iş X ve O'nun tek oyuna bağımlılığını azaltmak.
4. **M6 — simülasyon bataryası.** Özellikle `k_restraint` taban etkisi ve
   `null` oranlarının dağılımı izlenecek.
5. **M12 — doğrulama ön çalışması.** Şart koşulan üç ölçüm:
   metrik başına iç güvenilirlik, zayıflatma düzeltmeli korelasyonlar,
   cihaz kaydı. Eşik çalışma öncesinde yazılı: **boyut başına `r ≥ .20`.**

---

*Bu belge `GH.METRICS` ile birebir örtüşmek zorundadır. `node bot-test.js`
her çalıştırmada sözleşme denetimi yapar; uyuşmazlık testi kırar.*

---

# M5 — Hız duyarlılığı kaydı

**Durum:** tamamlandı · **Doğrulama:** `node hiz-test.js` her çalıştırmada denetler

## Soru

Aynı kararları veren iki kişiden biri hızlı, diğeri yavaş elle oynadığında aynı
skoru alıyor mu?

Almıyorsa o metrik kişiliği değil **tepki hızını** ölçüyordur. Tepki hızı yaşa,
cihaza, ekran boyutuna, bağlantıya ve motor beceriye bağlıdır — hiçbiri ölçmek
istediğimiz şey değil, hepsi ayrımcılık davasının konusu olabilecek şeyler.
Ürünün tek değer iddiası "CV'nin göremediği tarafı ölçüyoruz"sa, gizlice el
hızını ölçen bir sistem o iddiayı çürütür.

## Yöntem

`hiz-test.js` **bot ikizleri** kullanır: kararlar birebir aynı, eller farklı.
Yavaş ikizde her eylem sabit sayıda tik geciktirilir (200 / 400 / 700 ms), aynı
tohum kullanılır, başka hiçbir şey değişmez. Dört profil × üç gecikme.

Kabul sınırı: her metrikte `|hızlı − yavaş| ≤ 0.05`, her boyut skorunda ≤ 5 puan.

## Bulgu — denetim öncesi

Ölçüm **on metrikte** hıza duyarlı çıktı. Boyut skorlarındaki kayma:

| Profil | Denetim öncesi en büyük kayma | Sonrası |
|---|---|---|
| cesur | 9 puan | 0 |
| temkinli | **35 puan** | 0 |
| dengeli | 11 puan | 1 |
| acelesiz | **37 puan** | 0 |

Yani aynı kararları veren yavaş bir aday, Özdisiplin boyutunda 98 yerine 63
alıyordu. Bu bir hata değil, **sistematik bir yanlılıktı**.

## Düzeltmenin ilkesi

Zamana bakmak zorunda olan ölçümlerde **mutlak süre** yerine **kişinin kendi
ölçeği** kullanılır. Bunun için `GH.Hiz` eklendi: stratejik olmayan eylemlerden
("başlamak için dokun") kişisel el gecikmesi ortancası toplanır ve zamana bakan
her hesaptan düşülür. Örnek yalnızca seçim içermeyen anlardan alınır — stratejik
bir bekleyişten örnek almak, ölçmek istediğimiz kararı temele karıştırırdı.

Üç düzeltme biçimi kullanıldı:

1. **Gecikmeyi düş** — karar anı ile elin davranması arasındaki farkı çıkar.
2. **Pencereyi kişiye göre aç** — süre sınırları herkese kendi gecikmesi kadar
   uzar; kararın zorluğu sabit kalır, eli yavaş olan cezalandırılmaz.
3. **Metriği yeniden tanımla** — ölçüm özünde bir hız ölçümüyse, aynı yapıyı
   ölçen seçim temelli bir tanımla değiştir.

## Kayıt — 33 metrik

| Metrik | Denetim öncesi | Ne yapıldı |
|---|---|---|
| `k_honest` | bağımsız | — |
| `k_consistency` | bağımsız | — |
| `k_restraint` | bağımsız | — |
| `k_precision` | bağımsız | — |
| `n_push` | **duyarlı** (0.068) | Karar anındaki derinlik kullanılıyor: `derinlik − hız × gecikme`. Yavaş el, bırakma kararından sonra geçen sürede daha derine iniyordu |
| `n_reactivity` | bağımsız | Zaten bir **fark skoru**; kişinin kendi turları karşılaştırıldığı için mutlak hız sadeleşiyor |
| `n_caution` | **duyarlı** (1.000 en kötü hâlde) | Motorun "uyarı gördü" bayrağı yerine **karar anındaki derinlik** ölçüt alındı |
| `n_heedWarning` | **duyarlı** | Uyarı penceresi kişinin kendi gecikmesi kadar genişletildi. Yavaş el artık "uyarıya kulak asmadı" diye ölçülmüyor |
| `n_steadiness` | bağımsız | Tur içi varyans; kayma varyansı değiştirmiyor |
| `x_crowd` | **duyarlı** (0.122) | **Süre payı → ziyaret payı.** Yavaş yürüyen yolda vakit kaybediyor, geç varıyor, kısa kalıyordu. "Kaç kez oraya gitmeyi seçti" tamamen karardır |
| `x_solitude` | **duyarlı** (0.076) | Mutlak saniye yerine **kişinin kendi ortalama duraklamasına oran**. Geriye "sessizlikte diğer yerlerden daha uzun mu kalıyor" kalıyor |
| `x_stage` | **duyarlı** (0.183) | `x_crowd` ile aynı düzeltme |
| `x_initiative` | **duyarlı** (0.063) | "Ne kadar çabuk kımıldadı" terimi **kaldırıldı** — o bir tepki hızı ölçümüydü. Kalan terimler seçime dayanıyor: kaç kez yer değiştirdi, kaç alana girdi |
| `x_roam` | **duyarlı** | Kat edilen **mesafe** terimi kaldırıldı; mesafe yürüme hızıyla doğru orantılıydı, gezme isteğiyle değil |
| `x_yield` | bağımsız | Beklemek/itmek ikili seçimi |
| `x_novelty` | bağımsız | Uğradı mı + kalan süreye oran (M4 ile eklendi) |
| `a_forgive` | bağımsız | Pay miktarı |
| `a_retaliate` | bağımsız | Pay miktarı |
| `a_generosity` | bağımsız | Pay miktarı |
| `a_patience` | **duyarlı** (0.065) | Beklenen süreden kişisel gecikme düşülüyor. Yavaş el, sırf düğmeye geç bastığı için "daha sabırlı" ölçülüyordu |
| `a_exploit` | bağımsız | Pay miktarı |
| `a_voice` | bağımsız | İtiraz etti mi (M4 ile eklendi) |
| `c_accuracy` | **duyarlı** (0.500 — en kötüsü) | **Süresi dolan kutular paydadan çıkarıldı.** Yavaş el, aynı doğrulukla çalışsa bile yarı yarıya düşük doğruluk alıyordu. Süre dolması `c_persist`'in konusu |
| `c_verify` | **duyarlı** (0.875) | Kutu süresi kişinin kendi gecikmesi kadar uzatıldı; feneri açmaya vakit bulamamak "özensizlik" sayılmıyor |
| `c_plan` | **duyarlı** (0.917) | `c_verify` ile aynı düzeltme |
| `c_persist` | **duyarlı** (0.150) | **Yeniden tanımlandı.** Eskiden "son bölümde süresi dolmayan kutuların payı" idi ve yavaş oyuncuyu "pes etti" diye ölçüyordu. Şimdi bir **değişim skoru**: baskı artınca kişinin özeni düştü mü. Herkes kendi başlangıcıyla karşılaştırıldığı için mutlak hız sadeleşiyor |
| `c_haste` | bağımsız | H1'de zaten kişinin **kendi medyanına** göre tanımlanmıştı — bu düzeltmenin ilk örneğiydi |
| `o_explore` | bağımsız | Açılan karo sayısı hedefe bağlı, süreye değil |
| `o_resilience` | bağımsız | Kötü olaydan sonraki açılış sayısı |
| `o_aesthetic` | bağımsız | Fırsata göre tercih oranı |
| `o_variety` | bağımsız | Sıra temelli tür değiştirme oranı |
| `o_routine` | bağımsız | Sıra temelli komşuluk oranı |
| `o_respect` | bağımsız | İşaretli karoya dokunmama oranı (M4 ile eklendi) |

**Duyarlı: 10 · Bağımsız: 23 → düzeltme sonrası duyarlı: 0**

## Sonuç

| Kontrol | Durum |
|---|---|
| Her metrik için kayıt var mı? | ✓ 33/33 |
| Hıza duyarlı metrik kaldı mı? | **Hayır** ✓ |
| Boyut skoru kayması ≤ 5 puan? | ✓ en fazla 1 puan |
| Bot testi doğruluyor mu? | ✓ `hiz-test.js` |

## Kalan sınır — dürüstlük payı

Bu denetim **el gecikmesini** modelliyor: aynı kararın geç uygulanmasını. Farklı
*karar hızını* (birinin daha yavaş düşünmesini) modellemiyor — o bir kişilik
farkı da olabilir, bilişsel bir fark da. İkisini ayırmak gerçek insan verisi
ister ve **M12'nin işidir.**

Ayrıca `GH.Hiz` temeli oturumun ilk oyunlarında henüz zayıftır: `kasa` oynanırken
hiç örnek yoktur. `kasa`nın dört metriğinin hiçbiri zamana bakmadığı için bu şu
an zararsız — ama oyun sırası değişirse ya da `kasa`ya zamana bakan bir metrik
eklenirse bu not hatırlanmalı.
