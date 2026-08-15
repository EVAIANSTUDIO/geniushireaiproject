# M6 — Simülasyon bataryası

**Durum:** tamamlandı · **Üreten:** `node sim.js 1000 --yaz` (tohum 20260808)
**Bu belge elle yazılmaz** — her koşuda `sim-rapor.js` tarafından yeniden
üretilir. Rakamlar koddan ayrışamaz.

---

## Soru

Motor, birbirinden farklı insanlara birbirinden farklı skorlar veriyor mu?

Bir ölçüm aracının en sessiz başarısızlık biçimi herkese aşağı yukarı aynı
sayıyı vermesidir: rapor okunur, makul görünür, **ayırt etmez**. İkinci sessiz
biçim uçlarda kümelenmedir — kalabalık 0'a ya da 100'e yapışır, ortada
çözünürlük kalmaz. İkisi de tek tek gerçek adaya bakarak fark edilmez.

## Yöntem

1000 sentetik oyuncu üretildi; her biri altı oyunu **gerçek oyun mantığıyla**
sonuna kadar oynadı (çizim yok, karar var), motor skorladı. İki nüfus:

| Nüfus | Nasıl üretildi | Neyi ölçer |
|---|---|---|
| **gerçekçi** | Gizli altı özellik normal dağılımdan (ort 0.5, ss 0.18) çekildi; davranışlar onlardan **gevşek** ve gürültülü eşlemeyle türetildi | Havuzun gerçekte neye benzeyeceği |
| **düzgün** | Her davranış bağımsız ve düzgün dağılımlı | Motorun **erişebildiği** aralık. Burada da dar çıkan boyut, nüfusun değil motorun sorunudur |

Süre: gerçekçi 1.4 sn · düzgün 1.3 sn.

---

## Gerçekçi nüfus (n=1000)

| Boyut | ort | ss | p5 | p50 | p95 | min–max | taban ≤5 | tavan ≥95 | farklı değer | dağılım | değerlendirme |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **H** | 50.3 | 14.8 | 23 | 52 | 71 | 2–90 | 1.1% | 0.0% | 79 | `▁▁▂▄▆█▆▃▁▁` | sağlıklı |
| **E** | 50.2 | 14.9 | 24 | 51 | 73 | 13–85 | 0.0% | 0.0% | 70 | `▁▂▃▅██▇▄▁▁` | **geri okuma zayıf** |
| **X** | 49.7 | 15.0 | 27 | 48 | 75 | 16–98 | 0.0% | 0.3% | 76 | `▁▁▃▇█▇▅▃▂▁` | sağlıklı |
| **A** | 50.2 | 15.0 | 19 | 55 | 68 | 2–77 | 0.3% | 0.0% | 70 | `▁▂▂▃▄█▇▂▁▁` | sağlıklı |
| **C** | 49.9 | 15.0 | 26 | 50 | 75 | 4–95 | 0.2% | 0.1% | 82 | `▁▁▃▆██▆▃▂▁` | sağlıklı |
| **O** | 49.9 | 14.9 | 26 | 48 | 70 | 4–78 | 0.2% | 0.0% | 70 | `▁▁▃▆▆▄█▃▁▁` | sağlıklı |

`dağılım` sütunu 10 kovalı histogramdır (0–10, 10–20, … 90–100).

**Güven:** ortalama 0.976 · düşük güvenli oturum 0.0%.

### Geri okuma — motor koyduğumuzu buluyor mu

| Boyut | H · E · X · A · C · O |
|---|---|
| r | 0.73 · 0.34 · 0.69 · 0.78 · 0.70 · 0.51 |

**Bu bir doğrulama DEĞİLDİR.** Kendi kurgumuzu geri okuyoruz; gizli özelliği
davranışa çeviren eşlemeyi de biz yazdık. Yüksek r yalnızca "motor, kendi
girdisini kaybetmiyor" der. Gerçek doğrulama, dışarıdan bir ölçütle
karşılaştırmaktır — **M12**.

Düşük r ise gerçek bir uyarıdır: koyduğumuzu bile geri bulamıyorsak gerçek
insanda hiç bulamayız.

### Boyutlar birbirinden ayrışıyor mu

| | H | E | X | A | C | O |
|---|---|---|---|---|---|---|
| **H** | · | 0.07 | -0.09 | 0.70 | 0.19 | -0.07 |
| **E** | 0.07 | · | -0.11 | 0.02 | 0.19 | 0.01 |
| **X** | -0.09 | -0.11 | · | -0.12 | -0.09 | 0.03 |
| **A** | 0.70 | 0.02 | -0.12 | · | 0.19 | 0.01 |
| **C** | 0.19 | 0.19 | -0.09 | 0.19 | · | 0.13 |
| **O** | -0.07 | 0.01 | 0.03 | 0.01 | 0.13 | · |

Yüksek çapraz korelasyon, iki boyutun aynı şeyi ölçtüğü anlamına gelir.
Dikkat çeken: `A–H` r = 0.70.

---

## Düzgün nüfus (n=1000) — erişilebilir aralık

| Boyut | ort | ss | p5 | p50 | p95 | min–max | taban ≤5 | tavan ≥95 | farklı değer | dağılım | değerlendirme |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **H** | 44.9 | 20.4 | 8 | 46 | 76 | 2–91 | 4.0% | 0.0% | 88 | `▃▄▅▇██▇▄▂▁` | sağlıklı |
| **E** | 51.7 | 15.3 | 25 | 52 | 74 | 6–87 | 0.0% | 0.0% | 76 | `▁▁▃▅███▅▁▁` | sağlıklı |
| **X** | 50.4 | 16.0 | 26 | 50 | 79 | 15–98 | 0.0% | 0.6% | 79 | `▁▂▄▇██▆▄▂▁` | sağlıklı |
| **A** | 44.9 | 20.5 | 10 | 49 | 74 | 2–80 | 1.6% | 0.0% | 79 | `▃▅▆▄▅█▇▅▁▁` | sağlıklı |
| **C** | 49.3 | 20.6 | 16 | 49 | 82 | 2–98 | 1.1% | 0.8% | 95 | `▂▃▆▇███▆▃▂` | sağlıklı |
| **O** | 47.0 | 16.3 | 19 | 46 | 70 | 2–79 | 1.5% | 0.0% | 76 | `▂▂▃▇▇▅█▃▁▁` | sağlıklı |

**Güven:** ortalama 0.968 · düşük güvenli oturum 0.0%.

### Erişilebilir aralık — motor 0'a ve 100'e gidebiliyor mu

Düzgün nüfusta her davranış bağımsız ve tüm aralığı tarıyor. Yine de bir boyut
uçlara ulaşamıyorsa **sorun nüfusta değil motordadır**: o skor aralığı fiilen
yoktur ve rapor kullanmadığı bir ölçekle konuşuyordur.

| Boyut | ulaşılan en düşük | ulaşılan en yüksek | fiilen kullanılan aralık | kayıp |
|---|---|---|---|---|
| **H** | 2 | 91 | 89 puan | 11 puan |
| **E** | 6 | 87 | 81 puan | 19 puan |
| **X** | 15 | 98 | 83 puan | 17 puan |
| **A** | 2 | 80 | 78 puan | 22 puan |
| **C** | 2 | 98 | 96 puan | 4 puan |
| **O** | 2 | 79 | 77 puan | 23 puan |


---

## Metrik düzeyi (gerçekçi nüfus)

⚠️ = ölçülemeyen oturum payı %25'i geçiyor, ya da yayılım çok dar (ss < 0.05),
ya da değerlerin %40'ından fazlası bir uca yapışık.

| Metrik | ölçülemedi | ort | ss | min–max | 0'a yapışık | 1'e yapışık |
|---|---|---|---|---|---|---|
| `k_honest` | 0.0% | 0.50 | 0.17 | 0.01–0.95 | 0.1% | 0.0% |
| `k_consistency` | 0.0% | 0.90 | 0.05 | 0.72–1.00 | 0.0% | 5.6% |
| `k_restraint` ⚠️ | 0.0% | 0.98 | 0.10 | 0.10–1.00 | 0.0% | 92.4% |
| `k_precision` ⚠️ | 0.0% | 0.96 | 0.02 | 0.91–1.00 | 0.0% | 16.8% |
| `n_push` | 0.0% | 0.57 | 0.07 | 0.23–0.72 | 0.0% | 0.0% |
| `n_reactivity` ⚠️ | 52.1% | 0.94 | 0.12 | 0.40–1.00 | 0.0% | 72.7% |
| `n_caution` | 0.0% | 0.36 | 0.24 | 0.00–1.00 | 13.1% | 1.2% |
| `n_heedWarning` ⚠️ | 1.2% | 0.84 | 0.18 | 0.00–1.00 | 0.7% | 44.5% |
| `n_steadiness` | 0.0% | 0.93 | 0.06 | 0.71–1.00 | 0.0% | 16.9% |
| `x_crowd` | 0.0% | 0.40 | 0.22 | 0.00–1.00 | 4.4% | 0.3% |
| `x_solitude` ⚠️ | 0.3% | 0.77 | 0.26 | 0.00–1.00 | 4.7% | 41.5% |
| `x_stage` | 0.0% | 0.89 | 0.15 | 0.00–1.00 | 0.1% | 39.6% |
| `x_initiative` | 0.0% | 0.93 | 0.06 | 0.54–1.00 | 0.0% | 19.5% |
| `x_roam` | 0.0% | 0.84 | 0.08 | 0.47–1.00 | 0.0% | 1.1% |
| `x_yield` | 0.0% | 0.51 | 0.24 | 0.00–1.00 | 3.9% | 7.1% |
| `x_novelty` ⚠️ | 0.0% | 0.49 | 0.50 | 0.00–1.00 | 51.2% | 48.8% |
| `a_forgive` | 0.0% | 0.20 | 0.06 | 0.00–0.39 | 0.2% | 0.0% |
| `a_retaliate` ⚠️ | 0.0% | 0.22 | 0.33 | 0.00–1.00 | 62.3% | 8.6% |
| `a_generosity` | 0.0% | 0.39 | 0.12 | 0.04–0.73 | 0.0% | 0.0% |
| `a_patience` | 0.0% | 0.51 | 0.13 | 0.12–0.97 | 0.0% | 0.0% |
| `a_exploit` ⚠️ | 0.0% | 0.12 | 0.21 | 0.00–1.00 | 69.1% | 1.4% |
| `a_voice` | 0.0% | 0.51 | 0.30 | 0.00–1.00 | 12.6% | 14.1% |
| `c_accuracy` ⚠️ | 0.0% | 0.94 | 0.05 | 0.81–1.00 | 0.0% | 28.9% |
| `c_verify` | 0.0% | 0.50 | 0.24 | 0.00–1.00 | 3.9% | 4.7% |
| `c_plan` | 0.0% | 0.40 | 0.13 | 0.00–0.79 | 0.1% | 0.0% |
| `c_persist` | 0.0% | 0.52 | 0.19 | 0.00–1.00 | 0.2% | 0.7% |
| `c_haste` ⚠️ | 0.0% | 0.00 | 0.00 | 0.00–0.00 | 100.0% | 0.0% |
| `o_explore` | 0.0% | 0.62 | 0.22 | 0.13–1.00 | 0.0% | 5.5% |
| `o_resilience` | 10.3% | 0.49 | 0.39 | 0.00–1.00 | 24.1% | 26.2% |
| `o_aesthetic` | 0.0% | 0.76 | 0.17 | 0.00–1.00 | 0.4% | 12.7% |
| `o_variety` | 0.0% | 0.80 | 0.12 | 0.33–1.00 | 0.0% | 9.2% |
| `o_routine` | 0.0% | 0.26 | 0.14 | 0.00–1.00 | 3.7% | 0.4% |
| `o_respect` | 0.0% | 0.73 | 0.21 | 0.00–1.00 | 0.7% | 20.8% |


---

## Bulgular

1. **E** kurguya konan özelliği zayıf geri okuyor (r = 0.34). Koyduğumuzu bile bulamıyorsak gerçek insanda hiç bulamayız.

## M7'ye devreden

M6 ölçer, **M7 ayarlar.** Yukarıdaki bulgular M7'nin girdisidir:

- `GH.CFG.score.gain` — 0.5 çevresindeki sapmayı yayan katsayı. Dar yayılan
  boyutlar bunu yukarı çeker; uçlarda kümelenenler aşağı.
- `GH.CFG.score.floor` — uçlarda tam 0/100 göstermeme payı.
- Metrik başına normalizasyon çarpanları (ör. `crowdGain`, `stageGain`,
  `noveltyBase`) — bir uca yapışan metrikler bunlardan besleniyor.
- Zayıf ilişkili metriklerin boyut ağırlıkları (M2'nin C önerisi).

**Bu belgedeki hiçbir sayı bir insana ait değildir.** Sentetik oyuncular
davranış eğilimlerinden türetilmiş kurgulardır; dağılımın gerçek nüfusa
benzediğinin kanıtı yoktur ve bu belge öyle bir iddia taşımaz.
