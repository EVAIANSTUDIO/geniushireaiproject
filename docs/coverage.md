# M2 — Kapsama analizi

**Durum:** tamamlandı · **M4 uygulandı (7 Ağu 2026)** — `hexaco-2`, 33 metrik
**Girdi:** `docs/metrics.md` boyut → metrik ters indeksi
**Soru:** her boyut kaç farklı oyundan besleniyor, tek kaynağa bağlı olan var mı,
hangi boyutlar zayıf?

M1 *neyi ölçtüğümüzü* tanımlar. M2 *ölçümün nereden geldiğini* inceler. İkisi
farklı sorulardır: bir metrik kavramsal olarak kusursuz olabilir ama beslediği
boyut tek bir oyundan geliyorsa, ölçtüğümüz şey boyut değil **oyundur**.

---

## Neden önemli

Psikometride buna **yöntem varyansı** denir. Bir yapıyı tek yöntemle ölçtüğünde,
elde ettiğin sayının ne kadarının yapıdan, ne kadarının yöntemden geldiğini
ayıramazsın. `denge` oyununa özgü her şey — rakibin yüzü, betikli davranışı, pay
çubuğunun görünümü — doğrudan "Uyumluluk skoru" olarak raporlanır.

`SOZLESME.md` bunu zaten kural olarak yazmıştı:

> *"Bir boyut tek oyunla ölçülüyorsa bu bir eksikliktir, kapatılacaktır."*

---

## Boyut × oyun matrisi

Hücrelerdeki sayı, o boyutun toplam ağırlığının yüzde kaçının o oyundan
geldiğidir.

### M4 sonrası (güncel)

| | kasa | nabiz | kalabalik | denge | sira | kesif | **oyun** | **ağırlık** |
|---|---|---|---|---|---|---|---|---|
| **H** | **58** | – | 7 | 20 | – | 16 | **4** | 4.50 |
| **E** | – | **70** | 5 | – | 11 | 14 | 4 | 4.35 |
| **X** | – | 6 | **72** | 19 | 4 | – | **4** | 5.30 |
| **A** | – | – | 15 | **78** | – | 7 | **3** | 4.60 |
| **C** | 15 | 19 | 5 | 6 | **51** | 5 | **6** | 8.10 |
| **O** | – | – | 25 | – | 4 | **71** | 3 | 5.60 |

### M4 öncesi (karşılaştırma için)

| | baskın oyun | pay | → | yeni pay |
|---|---|---|---|---|
| **H** | kasa | 68 | → | **58** |
| **X** | kalabalik | **88** | → | **72** |
| **A** | denge | **84** | → | **78** |
| **O** | kesif | **87** | → | **71** |
| E | nabiz | 70 | → | 70 |
| C | sira | 51 | → | 51 |

Okuma: X boyutunun ağırlığının %72'si `kalabalik`ten geliyor; kalanı üç oyundan.

---

## Bulgular

### 1. Tek kaynağa bağlı boyut kalmadı ✓

`x_yield` eklenmeden önce **A yalnızca `denge`den** besleniyordu. Bu, M1
incelemesinde P1 olarak kaydedildi ve kapatıldı: `kalabalik` oyununa yavaş grup
mekaniği eklendi, oyuncunun beklemeyi mi yoksa itip geçmeyi mi seçtiği ölçülüyor.
HEXACO-A'nın *gentleness / patience* alt yüzüne denk gelir.

A artık iki oyundan besleniyor (denge %84, kalabalik %16).

### 2. Tek oyun baskınlığı kırıldı ✓ (M4)

Kapsama sayısı yeterli değil; **dağılım** da önemli. M2 üç boyutta ağırlığın
büyük çoğunluğunun tek oyundan geldiğini bulmuştu. M4 bunu kapattı:

| Boyut | Baskın oyun | Eski pay | Yeni pay | Ne eklendi |
|---|---|---|---|---|
| X | kalabalik | %88 | **%72** | `a_voice` — `denge`de haksızlığa itiraz |
| O | kesif | %87 | **%71** | `x_novelty` — `kalabalik`te açılan yeni alan |
| A | denge | %84 | **%78** | `o_respect`in A payı |
| H | kasa | %68 | **%58** | `o_respect` — `kesif`te işaretli karolar |
| E | nabiz | %70 | %70 | (zaten kabul edilebilir) |
| C | sira | %51 | %51 | ✓ en sağlıklı dağılım |

**Ölçüt: hiçbir boyut tek oyuna %80'den fazla bağlı değil.** En yüksek pay
A'da %78. Ölçüt sağlandı.

Not: bu, yöntem varyansının bittiği anlamına gelmez — yalnızca *tek kaynak
riskinin* kabul edilebilir düzeye indiği anlamına gelir. Gerçek sınav M12'dir:
aynı boyutu besleyen farklı oyunlardaki metrikler birbiriyle uyuşuyor mu?

### 3. C boyutu aşırı beslenmiş olabilir

C, altı oyunun **hepsinden** besleniyor ve toplam ağırlığı 8.10 — diğerlerinin
neredeyse iki katı. Bu ilk bakışta iyi görünür ama iki riski var:

- **Kavramsal genişleme.** "Özdisiplin" o kadar çok davranışa bağlanmış ki,
  ölçtüğü şey daralmak yerine bulanıklaşmış olabilir. `k_consistency`
  (gözetime duyarlılık), `a_patience` (beklemeye tahammül) ve `c_accuracy`
  (damga doğruluğu) gerçekten aynı yapının göstergeleri mi?
- **Ağırlık dengesizliği.** C'nin toplam ağırlığı diğer boyutların iki katıysa,
  bir metrikteki gürültü C'de daha az, ama C'nin *ayırt ediciliği* de daha
  düşük olabilir (ortalamaya yaklaşma).

**Öneri:** M6 simülasyonunda C'nin dağılımı özellikle izlensin. Diğer
boyutlardan belirgin şekilde dar çıkarsa, zayıf ilişkili metriklerin C
ağırlıkları düşürülmeli (ilk adaylar: `k_restraint` 0.3, `o_variety` 0.2,
`o_routine` 0.2 — üçü de ana boyutu C olmayan, ikincil bağlantılar).

### 4. Oyun başına yük dengesiz

| Oyun | Kaç metrik | Kaç boyut besliyor |
|---|---|---|
| kalabalik | 6 | 5 (X, A, O, E, C) |
| nabiz | 5 | 3 (E, C, X) |
| denge | 5 | 3 (A, H, C) |
| sira | 5 | 4 (C, E, O, X) |
| kesif | 5 | 3 (O, E, C) |
| kasa | 4 | 2 (H, C) |

`kalabalik` beş boyuta katkı veriyor — en yüklü oyun. Bu, oyunun mekaniğinin
değişmesinin en geniş etkiyi yaratacağı yer demektir. G dalında `kalabalik`
elden geçirilirken bot testinin geçmesi özellikle kritik.

`kasa` yalnızca iki boyut besliyor ve dördü de aynı çubuk hareketinden türüyor.
En dar yüzeyli oyun.

---

## Yöntem çeşitliliği — farklı bir bakış

Kapsamayı "kaç oyun" diye saymak eksik kalıyor, çünkü oyunlar birbirine
benzeyebiliyor. Mekanik türüne göre bakalım:

| Mekanik türü | Oyunlar | Ölçüm biçimi |
|---|---|---|
| Sürekli miktar ayarlama | kasa, denge | çubuğu bir yere koy |
| Zamanlama / durma kararı | nabiz | ne zaman bırakacaksın |
| Mekânsal tercih | kalabalik, kesif | nereye gideceksin / neyi açacaksın |
| Hız–doğruluk dengesi | sira | ne kadar bakacaksın |

Dört farklı ölçüm biçimi var; bu iyi. M2'nin **en incelikli bulgusu** şuydu:
**H yalnızca "çubuk ayarlama" biçiminden besleniyordu** (kasa %68 + denge %24 =
%92, ikisi de aynı mekanik türü). Oyun sayısı üçtü ama yöntem çeşitliliği birdi —
ve yöntem varyansı ile yapı varyansı ancak farklı yöntemlerle ayrılabilir.

**M4 bunu kapattı.** `o_respect` H'ye *mekânsal tercih* mekaniğinden kaynak
verdi. Mekanik türüne göre güncel dağılım:

| Boyut | Mekanik türü dağılımı | Tür sayısı |
|---|---|---|
| **H** | çubuk %78 · **mekânsal %22** | **2** ✓ |
| E | zamanlama %70 · mekânsal %18 · hız-doğruluk %11 | 3 |
| X | mekânsal %72 · çubuk %19 · zamanlama %6 · hız-doğruluk %4 | 4 |
| A | çubuk %78 · mekânsal %22 | 2 |
| C | hız-doğruluk %51 · çubuk %21 · zamanlama %19 · mekânsal %10 | 4 |
| O | mekânsal %96 · hız-doğruluk %4 | 2 |

**Ölçüt: H'nin kaynakları en az iki farklı mekanik türünden.** Sağlandı.

**Kalan zayıflık — O.** O'nun %96'sı *mekânsal tercih* mekaniğinden geliyor
(kesif %71 + kalabalik %25). Oyun sayısı ikiye çıktı ama **mekanik türü hâlâ
bir**. Bu artık en dar yöntem yüzeyi. M4'ün ölçütü O için karşılandı (tek oyun
payı %80'in altında) ama iş bitmedi: bir sonraki tur O'ya `nabiz` ya da
`sira` mekaniğinden kaynak aramalı. **Kayda geçirilmiştir.**

---

## Sonuç

| Kontrol | Durum |
|---|---|
| Tek oyundan beslenen boyut var mı? | **Hayır** ✓ (A, `x_yield` ile kapatıldı) |
| Tek oyuna %80'den fazla bağlı boyut var mı? | **Hayır** ✓ (M4; en yüksek A %78) |
| H en az iki mekanik türünden besleniyor mu? | **Evet** ✓ (M4; çubuk %78 · mekânsal %22) |
| Tek mekanik türüne bağlı boyut var mı? | **Evet** ⚠️ O %96 mekânsal — sonraki tura kaldı |
| Her boyut en az 2 oyundan besleniyor mu? | **Evet** ✓ (en az 2, en çok 6) |
| Tek oyun baskınlığı var mı? | **Evet** ⚠️ X %88, O %87, A %84 |
| Yöntem çeşitliliği yeterli mi? | **Kısmen** ⚠️ H tek mekanik türüne bağlı |
| Ağırlık dağılımı dengeli mi? | **Hayır** ⚠️ C, diğerlerinin iki katı |

**M2 kapanır.** Kalan işler M4'e (ikincil ölçüm tasarımı) ve M6/M7'ye
(simülasyon ve kalibrasyon) devrediliyor:

1. **M4 — X ve O için ikinci kaynak.** Şu an %87-88 tek oyuna bağlılar.
2. **M4 — H için farklı *mekanik türünden* kaynak.** Sayı değil, çeşitlilik sorunu.
3. **M6 — C'nin dağılımını izle.** Dar çıkarsa ikincil C ağırlıklarını düşür.
4. **M12 — yöntem varyansını ölç.** Aynı boyutu besleyen farklı oyunlardaki
   metrikler birbiriyle uyuşuyor mu? Uyuşmuyorsa ölçtüğümüz şey oyundur.

---

*Bu belgedeki tüm sayılar `GH.METRICS`'ten türetilmiştir. Ağırlıklar
değiştiğinde bu belge yeniden üretilmelidir.*
