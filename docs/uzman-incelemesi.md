# M1 açık sorularının incelenmesi — psikometrik değerlendirme

> ## ✅ Gerçek uzman incelemesi — 7 Ağustos 2026
>
> `docs/metrics.md` (30 metrik, motor `hexaco-2`) psikometri tarafındaki uzmana
> gösterildi. **Görüş olumlu:** mevcut sürüm başarılı bulundu, bu haliyle devam
> edilmesi önerildi. Uzman, **ikinci doğrulama incelemesini bir miktar somut
> veri elde edildiğinde** yapacağını bildirdi.
>
> Sonuçları:
> - **M1 kapandı** (`[x]`). Sözlük artık taslak değil, sözleşmedir.
> - **M4 kapısı açıldı** — sözleşme değişikliği (yeni metrik ekleme) artık
>   serbest. M2'nin devrettiği iş listesi geçerli: X ve O için ikinci kaynak,
>   H için farklı *mekanik türünden* kaynak.
> - **İkinci inceleme M12'ye bağlandı.** Uzmanın beklediği "somut veri",
>   M12'nin (IPIP-HEXACO doğrulama ön çalışması) çıktısıdır. M12 sonuçları
>   çıkmadan ikinci inceleme talep edilmez — elde gösterilecek veri olmaz.
>
> Aşağıdaki ön inceleme belgesi **geçerliliğini koruyor**: uygulanan
> düzeltmelerin gerekçe kaydıdır ve ikinci incelemeye giderken tartışma zemini
> olarak kullanılacaktır.

---

**Tarih:** 5 Ağustos 2026
**İnceleme konusu:** `docs/metrics.md` (M1 taslağı), 19 açık soru
**Motor sürümü:** `hexaco-1`

---

## Özet yargı

Metrik sözleşmesi **kavramsal olarak büyük ölçüde sağlam**, ancak dört tane
**yapısal** sorun var ve bunlar düzeltilmeden yapılacak bir geçerlilik çalışması
(M12) yanıltıcı sonuç üretir — hem yanlış pozitif hem yanlış negatif yönde.

Aciliyet sırası:

| Öncelik | Sorun | Neden acil |
|---|---|---|
| 1 | Eksik ölçümün `0.5` ile doldurulması | Ölçüm yokluğunu "ortalama" sayıyor; boyut ortalamalarını merkeze çekip varyansı öldürüyor |
| 2 | Bileşimsel (compositional) metriklerin bağımsız gösterge sayılması | `x_crowd`/`x_solitude` ve `o_*` üçlüsü matematiksel olarak birbirine bağlı; aynı sayı birden çok kez oy kullanıyor |
| 3 | A boyutunun tek oyundan beslenmesi | Tek yöntem = yöntem varyansı; boyut ölçülmüyor, oyun ölçülüyor |
| 4 | Koşullu metriklerin sistematik eksikliği | Hiç kaybetmeyen oyuncuda `n_reactivity` oluşmuyor — ve kaybetmeyenler rastgele bir grup değil |

Bunların dışındaki 15 soru düzeltilebilir kusurlar; hiçbiri projeyi durdurmaz.

---

## Genel metodolojik uyarılar

Bu üç başlık tek tek metriklerden bağımsız, **tüm yaklaşımı** ilgilendiriyor.
Ürün iddiasını kurarken bunların bilinmesi gerekiyor.

### U1 — Güvenilirlik paradoksu

Davranışsal görevlerin en bilinen tuzağı: bir görev **grup düzeyinde** çok
sağlam bir etki üretebilir ama **bireysel farkları** güvenilir ölçmeyebilir.
Sebep, deneysel görevlerin tasarım gereği denekler arası varyansı *bastırması*;
oysa bireysel fark ölçümü tam olarak o varyansa muhtaçtır.
(Hedge, Powell & Sumner, 2018, *Behavior Research Methods*.)

**Sonuç:** M12'de doğrudan korelasyona bakmak yetmez. **Önce her metriğin
kendi iç güvenilirliği** (yarıya bölme / turlar arası tutarlılık) ölçülmeli.
Güvenilirliği düşük bir metriğin ölçüt ile korelasyonu matematiksel olarak
tavanlanır — düşük korelasyon "geçersiz" değil, "güvenilmez" anlamına gelebilir.
Korelasyonlar **zayıflatma düzeltmesi** (attenuation correction) ile birlikte
raporlanmalı.

### U2 — Davranışsal ölçüm ile öz-bildirim zaten zayıf uyuşur

Davranışsal görevler ile anketler arasındaki korelasyonlar literatürde
genellikle düşüktür; risk tercihi alanında bu özellikle iyi belgelenmiştir
(Frey ve ark., 2017, *Science Advances*; ayrıca Dang, King & Inzlicht, 2020,
*Trends in Cognitive Sciences*).

**Sonuç:** M12 için gerçekçi beklenti kurulmalı. Boyut başına `r ≈ .20–.35`
**başarı sayılmalıdır**; `r ≈ .60` beklemek hayal kırıklığı üretir ve projeyi
haksız yere gömer. Bu eşik M12 başlamadan yazılı olarak sabitlenmeli, sonuç
görüldükten sonra değil.

> Bu aynı zamanda ürünün lehine bir argümandır: eğer oyun ölçümü anketle
> mükemmel örtüşseydi, anket varken oyuna gerek kalmazdı. **Aradığımız şey
> zaten kısmi örtüşme** — ortak bir çekirdek, artı ankette olmayan bir bilgi.
> ROADMAP'teki "CV'ye diklik" iddiasının psikometrik kardeşi budur.

### U3 — HEXACO'da öfke, E'ye değil A'ya aittir

Beş Faktör modelindeki Nevrotiklik ile HEXACO'daki Duyarlılık (E) **aynı şey
değildir.** HEXACO'da öfke ve tahammülsüzlük (düşük) Uyumluluk tarafına düşer;
E ise korku, kaygı, bağlılık ve duygusallık etrafında toplanır.

**Denetim sonucu:** Sözleşme bu ayrımı **doğru kurmuş**. `a_retaliate` A'ya
negatif, `a_patience` A'ya pozitif bağlanmış — HEXACO teorisiyle uyumlu.
Ancak `n_reactivity` (kayıptan sonra davranış değişimi) şu haliyle **korku ile
öfkeyi ayırmıyor**; bu, E ölçümüne A varyansı sızdırma riski taşır. Bkz. K2.

---

## Soru soru inceleme

### Yapısal sorunlar (Y) — en kritik başlık

#### Y1 — `o_variety` + `o_routine` + `o_explore` çakışması ⛔ ENGELLEYİCİ

**Yargı: Haklı tespit, hatta belgede yazılandan daha ciddi.**

Üç metrik de aynı davranıştan (kaç karo, hangi sırayla açıldı) türüyor ve
matematiksel olarak birbirine bağlı. 5 tür ve 30 karo olduğunda birkaç açılıştan
sonra `o_variety` tavana oturuyor, ardından açılan her karo `known` sayıldığı
için `o_routine` mekanik olarak `o_explore` ile birlikte artıyor.

Bu, **"şişirilmiş özgül" (bloated specific) problemidir**: neredeyse eşanlamlı
göstergeler iç tutarlılığı yapay olarak yükseltir ama yapı kapsamına hiçbir şey
eklemez. M10 bu üçlüyü "çok tutarlı" diye raporlayacak ve bu tamamen yanıltıcı
olacaktır.

**Öneri — üçünü farklı davranışlara bağla:**

| Metrik | Yeni tanım | Neden bağımsız |
|---|---|---|
| `o_explore` | açılan karo / toplam (hacim) | *ne kadar* |
| `o_variety` | ardışık açılışlarda tür **değiştirme** oranı | *nasıl dolaşıyor* — hacimden bağımsız |
| `o_routine` | bir önceki karoya **komşu** açma oranı | *mekânsal* alışkanlık — tür bilgisinden bağımsız |

Az açan biri de çok açan biri de her üç metrikte farklı değerler alabilir hale
gelir. Bağımlılık kırılır.

#### Y2 — `x_crowd` / `x_solitude` bileşimsel bağımlılığı ⛔ ENGELLEYİCİ

**Yargı: Haklı, ve mevcut hali istatistiksel olarak savunulamaz.**

İkisi sabit bir toplamın (oyun süresi) paylarıdır — bileşimsel veri. Toplamı
sabit olan bileşenler tanım gereği negatif korelasyonludur; bunları X boyutuna
**zıt yönlerde bağımsız gösterge** olarak sokmak, tek bir sayıyı iki kez
oy kullandırmaktır. X'in varyansı yapay olarak şişer.

**Öneri:** `x_crowd` miktar olarak kalsın. `x_solitude` **derinliğe** dönsün:
*en uzun kesintisiz sessiz-bölge kalışı*. Böylece "sessizde çok vakit geçiren"
ile "sessizde uzun süre kalabilen" ayrışır; ikincisi X'in sosyal enerji
boyutuyla daha doğrudan ilişkilidir ve `x_crowd`ın aritmetik tümleyeni değildir.

#### Y3 — `n_push` / `n_caution` bağı

**Yargı: Haklı ama Y1/Y2 kadar ciddi değil.**

İkisi ilişkili ama özdeş değil: `n_push` sürekli bir büyüklük (ortalama
derinlik), `n_caution` kesikli bir sayım (uyarı öncesi bırakılan turlar).
Aynı oyuncu derine inip yine de her turda uyarı öncesi bırakabilir.

**Öneri:** Kaldırma; ağırlıkları düşür. E'de `n_push` 0.7 ve `n_caution` 0.5
toplamda E'nin yarısından fazlasını tek mekanikten alıyor. `n_caution`
0.5 → 0.35 önerilir. İlişkinin gerçek boyutu M12 verisinde ölçülmeli.

#### Y4 — `a_forgive` / `a_retaliate` bağı

**Yargı: Kabul edilebilir, kaldırılmasın.**

İkisi aynı turlardan türüyor ama farklı işlevleri var: biri sürekli
(ortalama pay), diğeri eşikli (aşırı tepki oranı). HEXACO literatüründe
affetme ile misilleme aynı ekseni oluşturur; iki göstergeyle ölçmek sorun değil,
**yeter ki iç tutarlılık yorumlanırken bu bilinsin.**

**Öneri:** Bırak, ama M10 raporunda "aynı kaynak" etiketiyle işaretle.

#### Y5 — `k_honest` / `k_restraint` bağı

**Yargı: Haklı, ama asıl sorun başka yerde.**

`k_restraint` eşikli bir sayım (`ratio ≤ 0.02`), `k_honest` sürekli ortalama.
Ayrışıyorlar. Ancak `k_restraint` **taban etkisine** çok açık: çubuğu hiç tam
sıfıra çekmeyen bir örneklemde bu metrik herkeste 1 olur ve hiçbir varyans
üretmez. Sıfır varyanslı bir gösterge hiçbir şey ölçmez.

**Öneri:** M6 simülasyonunda `k_restraint` dağılımı özellikle izlensin.
Tavan etkisi görülürse eşik yükseltilmeli (ör. `≤ 0.15`, `a_retaliate` ile aynı
mantık) ya da metrik sürekli hale getirilmeli.

#### Y6 — `c_verify` `c_accuracy`in nedeni mi?

**Yargı: Kısmen, ve bu bir kusur değil — ama ölçümü ayırmak gerek.**

Fenere bakan doğru damgalar; yani `c_verify` → `c_accuracy` nedensel bir yol.
Ancak `c_accuracy` **silik olmayan** kutularda da tanımlı ve orada doğrulukla
ilgisi yok.

**Öneri:** `c_accuracy` **yalnızca silik olmayan** kutulardan hesaplansın.
O zaman `c_accuracy` "dikkat", `c_verify` "ihtiyat" ölçer ve nedensel bağ kopar.
Bu, iki metriği gerçekten bağımsız kılan temiz bir çözümdür.

---

### Kavramsal sorular (K)

#### K1 — `k_precision` gerçekten titizlik mi?

**Yargı: Şüphe haklı. Şu anki haliyle C'ye bağlanması zayıf.**

Beyan oranındaki düşük varyans iki farklı şeyden gelebilir: (a) tutarlı bir
ahlaki kural, (b) hiç düşünmeden çubuğu aynı yerde bırakma. İkincisi **ilgisizlik**
göstergesidir ve C ile ters yönde ilişkilidir. Şu haliyle metrik ikisini
ayıramıyor.

**Öneri:** Karar süresiyle çaprazla. Düşük varyans + **kısa** karar süresi
= ilgisizlik (M9'un dikkatsiz oyun bayrağına gitmeli), düşük varyans +
**normal** karar süresi = tutarlılık. Kısa vadede: `k_precision`ın C ağırlığı
0.7 → 0.5'e indirilsin, H 0.3 korunsun.

#### K2 — `n_reactivity` yönsüz ⛔ ÖNEMLİ

**Yargı: Ciddi kavramsal hata. U3 ile birleşince E ölçümünü kirletiyor.**

Kayıptan sonra **geri çekilen** kişi ile **daha da derine dalan** kişi aynı
puanı alıyor. Oysa HEXACO'da bunlar farklı boyutlara aittir: geri çekilme korku
(E), inatlaşma ise öfke/tahammülsüzlük (düşük A) tarafındadır. Yönsüz metrik
E'ye A varyansı sızdırır.

**Öneri:** Metriği **işaretli** hale getir. `0.5` değişim yok, `> 0.5` geri
çekilme (E+), `< 0.5` inatlaşma. Ayrı bir metriğe bölmek daha temiz olurdu ama
sözleşme değişikliği gerektirir; işaretli tek metrik yeterli bir düzeltmedir.

#### K3 — `x_roam`ın ana boyutu O mu olmalı?

**Yargı: Bağ zayıf. Ağırlık ters çevrilmeli.**

Mekânsal keşif ile Açıklık arasındaki ilişki literatürde zayıf ve dolaylıdır.
`x_roam` daha çok **hareketlilik ve canlılık** ölçüyor; bu HEXACO'da X'in
(liveliness) alt yüzüne daha yakındır.

**Öneri:** Ağırlığı ters çevir: O 0.6 / X 0.4 → **X 0.6 / O 0.4**.
Ayrıca bu, O'nun `kesif` oyununa aşırı bağımlılığını artırır — P2 ile birlikte
değerlendirilmeli.

#### K4 — `a_generosity` ölçeği ⛔ ÖNEMLİ

**Yargı: Kesinlikle hatalı. Düzeltilmeli.**

`× 2` çarpanı eşit bölüşmeyi (`give = 0.5`) azami cömertliğe (`1.0`) taşıyor.
Yani **adil davranan herkes tavan puanı alıyor**, ve eşit bölüşmenin üstüne
çıkanlar (fedakârlık) hiç ayrışamıyor. Tavan etkisi, varyans kaybı, sıfır
ayırt edicilik.

**Öneri:** Çarpanı kaldır. `a_generosity = ortalama(give)`. Eşit bölüşme `0.5`
(nötr), fedakârlık `> 0.5`, bencillik `< 0.5`. Ölçeğin nötr noktası ile
sözleşmenin nötr noktası da böylece örtüşür. Aynı düzeltme `a_forgive` için de
geçerli.

#### K5 — `o_aesthetic` fark edilmiyorsa?

**Yargı: Haklı ama tasarımla çözülür, metrikle değil.**

Ayrımı fark etmeyen oyuncu rastgele davranır ve `0.5` alır — yani "tercihi yok"
denir. Bu **doğru** sonuçtur. Sorun, "fark etmedi" ile "umursamadı"nın aynı
görünmesidir; ikisi psikolojik olarak farklıdır ama pratikte ayırmak zordur.

**Öneri:** Süslü/sade ayrımını görsel olarak belirgin yap ve M12'de bir kontrol
sorusu sor ("haritada iki farklı karo görünümü fark ettin mi?"). Metriğe
dokunma. `o_aesthetic` zaten HEXACO'nun O boyutunun doğrudan bir alt yüzüdür
(aesthetic appreciation) — kavramsal olarak en sağlam metriklerden biri.

---

### Kapsama (P)

#### P1 — A boyutu tek oyundan besleniyor ⛔ ENGELLEYİCİ

**Yargı: Bu bir eksiklik değil, ölçüm hatasıdır.**

Tek yöntemle ölçülen bir yapıda, yapı varyansı ile yöntem varyansı ayrılamaz.
`denge` oyununa özgü her şey (rakibin yüzü, betikli davranışı, pay çubuğu)
doğrudan "Uyumluluk skoru" olarak raporlanır. Kurumsal bir alıcı bunu sorarsa
savunulacak bir cevap yoktur.

**Öneri:** İkinci kaynak **M12'den önce** eklenmeli. En düşük maliyetli yer
`kalabalik`: festival alanında oyuncunun önünü kesen yavaş bir grup. Oyuncu
bekleyebilir ya da itip geçebilir. Bu, HEXACO-A'nın *gentleness/patience* alt
yüzüne doğrudan denk gelir ve mevcut mekaniğe organik oturur.

Yeni metrik: `x_yield` — engellenme durumlarında beklemeyi seçme oranı.
Ağırlık A 0.7 / H 0.3. Bu bir **sözleşme değişikliğidir**; usulüne uygun
yürütülmeli (SOZLESME.md tablosu → GH.METRICS → sözlük → CHANGELOG).

#### P2 / P3 — X, O ve H'de ağırlık yoğunlaşması

**Yargı: Kabul edilebilir, ama izlenmeli.**

Tek oyunla ölçülmekten (P1) farklı ve daha az ciddi bir durumdur. Ancak
X'te ağırlığın ~%80'i `kalabalik`ten, O'da ~%75'i `kesif`ten geliyor.

**Öneri:** Faz 1'de kabul et, M12'de oyun-içi ve oyun-arası korelasyonları ölç.
Yöntem varyansı baskın çıkarsa M4'te ikinci kaynaklar eklenir.

---

### Ölçüm hijyeni (H)

#### H1 — `c_haste` mutlak süreye bakıyor ⛔ ENGELLEYİCİ

**Yargı: Haklı ve kritik. Aynı zamanda M5'in de, M8'in de konusu.**

600 ms sabit eşik, yaş ve cihazla doğrudan değişen bir şeyi ölçer. Yaşlı bir
aday ya da dokunmatik ekran kullanan biri, aynı düşünce süreciyle daha yavaş
karar verir ve otomatik olarak "aceleci değil" görünür. Bu, ROADMAP'in kendi
kuralının ihlali olmasının yanında **doğrudan bir ayrımcılık riskidir**.

**Öneri:** Eşik kişinin **kendi medyan karar süresinin** oranı olsun
(ör. medyanın %45'inden hızlı kararlar "acele"). Böylece yavaş oynayan da hızlı
oynayan da kendi içinde değerlendirilir. Medyan, ortalamadan daha dayanıklıdır
(aykırı değerlerden etkilenmez).

#### H2 / H3 — zaman eşikleri ve cihaz farkı

**Yargı: Haklı, ama M8'in işi. Şimdi çözülemez, çünkü veri yok.**

**Öneri:** M12 veri toplarken cihaz türü, ekran boyutu ve giriş yöntemi
kaydedilsin. Bunlar sonradan geriye dönük toplanamaz — **şimdi kaydedilmezse
M8 hiç yapılamaz.**

#### H4 — sabit diziler ve öğrenme etkisi

**Yargı: Haklı. D3 kararı (6-12 ay sonra farklı oyunlarla tekrar) bunu kısmen
karşılıyor ama yeterli değil.**

**Öneri:** Sabit dizileri **oturum tohumundan** üret; sıralama kişiye göre
değişsin, dağılım (kaç gözlenen tur, kaç silik kutu, uyarı derinliği aralığı)
sabit kalsın. Karşılaştırılabilirlik korunur, ezber kırılır.

#### H5 — varyans metrikleri tek turda 1 döndürüyor

**Yargı: Haklı ve kolay çözülür.**

Tek gözlemde varyans sıfırdır, metrik `1` döner — yani "mükemmel tutarlı".
Bu yanlış bir bilgidir; doğrusu "bilgi yok"tur.

**Öneri:** Varyans temelli metrikler **en az 3 gözlem** ister; altındaysa metrik
üretilmesin (`null`). Bu, aşağıdaki E1 düzeltmesiyle birlikte anlam kazanır.

---

## İncelemede ortaya çıkan yeni bulgular

Bunlar M1'in 19 sorusunda yoktu.

### E1 — Eksik ölçümün `0.5` ile doldurulması ⛔ EN KRİTİK

Sözleşme "0.5 = nötr = bilgi yok" diyor ama motor bu ikisini **aynı şekilde
işliyor**: eksik metrik `0.5` değeriyle, tam ağırlığıyla boyut ortalamasına
giriyor.

Bu üç ayrı hasara yol açıyor:

1. **Merkeze çekme.** Eksik metriği olan herkes boyutta ortaya doğru itiliyor;
   varyans daralıyor, ayırt edicilik düşüyor.
2. **Güvenin gizlenmesi.** Güven şu an genel bir sayı; hangi *boyutun* eksik
   ölçüldüğü kaybolmuş durumda. Bir aday E'de tam, A'da yarım ölçülmüş olabilir
   ve rapor bunu göstermiyor.
3. **Yanlı eksiklik.** En kötüsü bu. `n_reactivity` yalnızca oyuncu kaybettiyse
   oluşuyor; `a_forgive` yalnızca haksızlığa uğradıysa. **Hiç kaybetmeyenler
   rastgele bir grup değil** — sistematik olarak temkinli kişiler. Onların
   E skoru `0.5` ile doldurularak yapay biçimde nötrleştiriliyor; yani
   ölçümün en çok işe yarayacağı kişilerde ölçüm siliniyor.

**Öneri:** Eksik metrik boyut ortalamasına **hiç girmesin** (ağırlığı payda
dışında kalsın), ve **boyut başına güven** hesaplansın:
`güven(boyut) = mevcut ağırlık toplamı / toplam ağırlık`.
Rapor düşük güvenli boyutu açıkça söylesin.

### E2 — `k_consistency` bir fark skorudur

`|ortalama(gözlenen) − ortalama(gözlenmeyen)|` bir fark skorudur ve fark
skorlarının güvenilirliği, bileşenleri birbiriyle ilişkili olduğunda klasik
biçimde düşüktür (Cronbach & Furby, 1970). Burada bileşenler yüksek ilişkili
olacaktır (aynı kişi, aynı çubuk).

**Öneri:** Metriği kaldırma — kavramsal olarak ürünün en özgün ölçümü bu.
Ama **her koşulda tur sayısını artır** (şu an 5 gözlenmeyen / 3 gözlenen;
5 / 5 olmalı) ve M12'de bu metriğin güvenilirliğini ayrıca raporla. Düşük
çıkarsa ağırlığı düşürülür.

### E3 — `a_exploit` iki tura dayanıyor

İki gözlemden türeyen bir metriğin güvenilirliği pratikte sıfıra yakındır
(Spearman-Brown). Üstelik eşikli olduğu için yalnızca üç değer alabiliyor:
0, 0.5, 1.

**Öneri:** Savunmasız tur sayısı 2 → 4'e çıkarılsın (toplam tur 10 → 12).

### E4 — Nötr noktası ile ölçek noktası çelişkisi

Sözleşme `0.5`'i nötr ilan ediyor ama birkaç metrikte `0.5` **nötr davranış**
değil, keyfi bir ölçek noktası (`a_generosity`de eşit bölüşme `1.0`'a gidiyor,
`o_aesthetic`te rastgelelik `0.5`'e geliyor — ikisi tutarsız).

**Öneri:** Kural yazılsın ve tüm metrikler ona uydurulsun:
**`0.5` = "bu davranış boyutunda ayırt edici bir eğilim yok".**
`a_generosity` düzeltmesi (K4) bu kuralın gereğidir.

---

## Uygulama sırası

| Sıra | İş | Gerekçe |
|---|---|---|
| 1 | E1 — eksik ölçüm ele alma + boyut başına güven | Diğer her ölçümü etkiliyor |
| 2 | P1 — `x_yield` ile A'ya ikinci kaynak (sözleşme değişikliği) | M12'yi bloke ediyor |
| 3 | Y1, Y2 — `o_*` ve `x_*` bağımlılıklarının kırılması | Boyut varyansını bozuyor |
| 4 | H1 — `c_haste` göreli hale | Ayrımcılık riski |
| 5 | K2, K4 — işaretli reaktivite, cömertlik ölçeği | Kavramsal hata |
| 6 | E2, E3, H5 — tur sayıları ve asgari gözlem | Güvenilirlik |
| 7 | K1, K3, Y3, Y6 — ağırlık ve tanım ince ayarları | İyileştirme |
| 8 | H2, H4 — cihaz kaydı, tohumlanmış diziler | M8 ve D3 hazırlığı |

K5, Y4, Y5, P2, P3 → şimdilik değişiklik yok, M6/M12'de izlenecek.

---

## M12 için şart koşulan ölçümler

Doğrulama çalışması bu üçü olmadan yorumlanamaz:

1. **Metrik başına iç güvenilirlik** (turlar arası / yarıya bölme). U1 gereği.
2. **Zayıflatma düzeltmeli korelasyonlar**, ham korelasyonların yanında.
3. **Cihaz, giriş yöntemi ve ekran boyutu kaydı.** Sonradan toplanamaz.

Ve bir eşik, çalışma başlamadan yazılmalı: **boyut başına `r ≥ .20` başarıdır.**

---

## Kaynaklar

Simülasyonda dayanılan literatür. **Gerçek uzman tarafından teyit edilmelidir.**

- Hedge, C., Powell, G., & Sumner, P. (2018). The reliability paradox: Why
  robust cognitive tasks do not produce reliable individual differences.
  *Behavior Research Methods*, 50, 1166–1186.
- Frey, R., Pedroni, A., Mata, R., Rieskamp, J., & Hertwig, R. (2017). Risk
  preference shares the psychometric structure of major psychological traits.
  *Science Advances*, 3(10).
- Dang, J., King, K. M., & Inzlicht, M. (2020). Why are self-report and
  behavioral measures weakly correlated? *Trends in Cognitive Sciences*, 24(4).
- Cronbach, L. J., & Furby, L. (1970). How we should measure "change" — or
  should we? *Psychological Bulletin*, 74(1).
- Lee, K., & Ashton, M. C. (2004). Psychometric properties of the HEXACO
  Personality Inventory. *Multivariate Behavioral Research*, 39(2).
- Ashton, M. C., Lee, K., & Goldberg, L. R. (2007). The IPIP–HEXACO scales.
  *Personality and Individual Differences*, 42(7).
- Lejuez, C. W. ve ark. (2002). Evaluation of a behavioral measure of risk
  taking: The Balloon Analogue Risk Task (BART). *Journal of Experimental
  Psychology: Applied*, 8(2).
