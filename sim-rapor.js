/* sim-rapor.js — M6 bataryasının çıktısını belgeye çevirir.
   Rakamlar elle yazılmaz: rapor her koşuda yeniden üretilir, böylece belge
   koddan ayrışamaz. */

'use strict';

const y1 = x => (x * 100).toFixed(1) + '%';
const s2 = x => (x === null || x === undefined) ? '—' : x.toFixed(2);
const n1 = x => x.toFixed(1);

function sparkline(hist) {
  const bar = '▁▂▃▄▅▆▇█';
  const enb = Math.max.apply(null, hist) || 1;
  return hist.map(v => bar[Math.min(bar.length - 1, Math.round(v / enb * (bar.length - 1)))]).join('');
}

/* Eşikler tek yerde: rapor metni ile tablo aynı ölçütü kullansın. */
const ESIK = {
  ucKumelenme: 0.10,     // taban+tavan payı
  darSS: 8,              // standart sapma
  darAralik: 25,         // p95 − p5
  zayifGeriOkuma: 0.5,   // gizli özellikle korelasyon
  cozunurluk: 0.05       // farklı değer sayısı / n
};

function degerlendir(o, n) {
  const notlar = [];
  if (o.tavan + o.taban > ESIK.ucKumelenme) notlar.push('**uçlarda kümelenme**');
  if (o.ss < ESIK.darSS) notlar.push('**dar yayılım**');
  if (o.p95 - o.p5 < ESIK.darAralik) notlar.push('**kullanılan aralık dar**');
  if (o.farkli / n < ESIK.cozunurluk) notlar.push('**düşük çözünürlük**');
  if (o.geriOkuma !== null && o.geriOkuma < ESIK.zayifGeriOkuma) notlar.push('**geri okuma zayıf**');
  return notlar.length ? notlar.join(', ') : 'sağlıklı';
}

function boyutTablosu(GH, r, sabit) {
  let t = '| Boyut | ort | ss | p5 | p50 | p95 | min–max | taban ≤' + sabit.UC_BANDI +
          ' | tavan ≥' + (100 - sabit.UC_BANDI) + ' | farklı değer | dağılım | değerlendirme |\n';
  t += '|---|---|---|---|---|---|---|---|---|---|---|---|\n';
  for (const d of GH.DIMS) {
    const o = r.boyutOzet[d];
    t += '| **' + d + '** | ' + n1(o.ort) + ' | ' + n1(o.ss) + ' | ' + Math.round(o.p5) + ' | ' +
      Math.round(o.p50) + ' | ' + Math.round(o.p95) + ' | ' + o.min + '–' + o.max + ' | ' +
      y1(o.taban) + ' | ' + y1(o.tavan) + ' | ' + o.farkli + ' | `' + sparkline(o.hist) + '` | ' +
      degerlendir(o, r.n) + ' |\n';
  }
  return t;
}

function caprazTablo(GH, r) {
  let t = '| | ' + GH.DIMS.join(' | ') + ' |\n|---|' + GH.DIMS.map(() => '---|').join('') + '\n';
  for (const a of GH.DIMS) {
    t += '| **' + a + '** |';
    for (const b of GH.DIMS) {
      if (a === b) t += ' · |';
      else t += ' ' + s2(r.capraz[a < b ? a + b : b + a]) + ' |';
    }
    t += '\n';
  }
  return t;
}

function metrikTablo(GH, r) {
  let t = '| Metrik | ölçülemedi | ort | ss | min–max | 0\'a yapışık | 1\'e yapışık |\n|---|---|---|---|---|---|---|\n';
  for (const m of Object.keys(GH.METRICS)) {
    const o = r.metrikOzet[m];
    const bayrak = (o.nullOran > 0.25 || o.ss < 0.05 || o.taban > 0.4 || o.tavan > 0.4) ? ' ⚠️' : '';
    t += '| `' + m + '`' + bayrak + ' | ' + y1(o.nullOran) + ' | ' + s2(o.ort) + ' | ' + s2(o.ss) + ' | ' +
      (o.min === null ? '—' : s2(o.min) + '–' + s2(o.max)) + ' | ' + y1(o.taban) + ' | ' + y1(o.tavan) + ' |\n';
  }
  return t;
}

/* Düzgün nüfusta ulaşılan en düşük/en yüksek skor: motorun fiili tavanı. */
function erisimTablosu(GH, d) {
  let t = '| Boyut | ulaşılan en düşük | ulaşılan en yüksek | fiilen kullanılan aralık | kayıp |\n';
  t += '|---|---|---|---|---|\n';
  for (const dim of GH.DIMS) {
    const o = d.boyutOzet[dim];
    const genislik = o.max - o.min;
    const kayip = 100 - genislik;
    const bayrak = kayip > 35 ? ' ⚠️' : '';
    t += '| **' + dim + '**' + bayrak + ' | ' + o.min + ' | ' + o.max + ' | ' + genislik +
      ' puan | ' + kayip + ' puan |\n';
  }
  return t;
}

function raporYaz(GH, bataryalar, sabit) {
  const g = bataryalar.find(b => b.ad === 'gercekci');
  const d = bataryalar.find(b => b.ad === 'duzgun');
  const ana = g || bataryalar[0];

  /* Bulgular otomatik türetiliyor — belge kendi rakamıyla çelişemesin. */
  const sorunlar = [];
  for (const dim of GH.DIMS) {
    const o = ana.boyutOzet[dim];
    if (o.tavan + o.taban > ESIK.ucKumelenme) {
      sorunlar.push('**' + dim + '** uçlarda kümeleniyor: taban ' + y1(o.taban) + ', tavan ' + y1(o.tavan) +
        '. Tavana yapışan ' + Math.round(o.tavan * ana.n) + ' kişi birbirinden ayırt edilemiyor.');
    }
    if (o.ss < ESIK.darSS) sorunlar.push('**' + dim + '** dar yayılıyor (ss ' + n1(o.ss) + ').');
    if (o.p95 - o.p5 < ESIK.darAralik) {
      sorunlar.push('**' + dim + '** nüfusun %90\'ını ' + Math.round(o.p95 - o.p5) + ' puanlık bir aralığa sıkıştırıyor (' +
        Math.round(o.p5) + '–' + Math.round(o.p95) + ').');
    }
    if (o.farkli / ana.n < ESIK.cozunurluk) {
      sorunlar.push('**' + dim + '** düşük çözünürlüklü: ' + ana.n + ' kişiye yalnızca **' + o.farkli +
        ' farklı değer** düşüyor. Skor sürekli değil, birkaç basamaklı bir merdiven — besleyen metrikler kendi uçlarına yapışıyor.');
    }
    if (o.geriOkuma !== null && o.geriOkuma < ESIK.zayifGeriOkuma) {
      sorunlar.push('**' + dim + '** kurguya konan özelliği zayıf geri okuyor (r = ' + s2(o.geriOkuma) +
        '). Koyduğumuzu bile bulamıyorsak gerçek insanda hiç bulamayız.');
    }
  }
  const guclu = [];
  for (const [k, v] of Object.entries(ana.capraz)) {
    if (v !== null && Math.abs(v) > 0.5) guclu.push('`' + k[0] + '–' + k[1] + '` r = ' + s2(v));
  }

  return `# M6 — Simülasyon bataryası

**Durum:** tamamlandı · **Üreten:** \`node sim.js ${ana.n} --yaz\` (tohum ${sabit.TOHUM})
**Bu belge elle yazılmaz** — her koşuda \`sim-rapor.js\` tarafından yeniden
üretilir. Rakamlar koddan ayrışamaz.

---

## Soru

Motor, birbirinden farklı insanlara birbirinden farklı skorlar veriyor mu?

Bir ölçüm aracının en sessiz başarısızlık biçimi herkese aşağı yukarı aynı
sayıyı vermesidir: rapor okunur, makul görünür, **ayırt etmez**. İkinci sessiz
biçim uçlarda kümelenmedir — kalabalık 0'a ya da 100'e yapışır, ortada
çözünürlük kalmaz. İkisi de tek tek gerçek adaya bakarak fark edilmez.

## Yöntem

${ana.n} sentetik oyuncu üretildi; her biri altı oyunu **gerçek oyun mantığıyla**
sonuna kadar oynadı (çizim yok, karar var), motor skorladı. İki nüfus:

| Nüfus | Nasıl üretildi | Neyi ölçer |
|---|---|---|
| **gerçekçi** | Gizli altı özellik normal dağılımdan (ort 0.5, ss 0.18) çekildi; davranışlar onlardan **gevşek** ve gürültülü eşlemeyle türetildi | Havuzun gerçekte neye benzeyeceği |
| **düzgün** | Her davranış bağımsız ve düzgün dağılımlı | Motorun **erişebildiği** aralık. Burada da dar çıkan boyut, nüfusun değil motorun sorunudur |

Süre: gerçekçi ${g ? g.sure : '—'} sn · düzgün ${d ? d.sure : '—'} sn.

---

## Gerçekçi nüfus (n=${ana.n})

${boyutTablosu(GH, ana, sabit)}
\`dağılım\` sütunu 10 kovalı histogramdır (0–10, 10–20, … 90–100).

**Güven:** ortalama ${ana.guvenOrt.toFixed(3)} · düşük güvenli oturum ${y1(ana.dusukGuven)}.

### Geri okuma — motor koyduğumuzu buluyor mu

| Boyut | ${GH.DIMS.map(x => x).join(' · ')} |
|---|---|
| r | ${GH.DIMS.map(x => s2(ana.boyutOzet[x].geriOkuma)).join(' · ')} |

**Bu bir doğrulama DEĞİLDİR.** Kendi kurgumuzu geri okuyoruz; gizli özelliği
davranışa çeviren eşlemeyi de biz yazdık. Yüksek r yalnızca "motor, kendi
girdisini kaybetmiyor" der. Gerçek doğrulama, dışarıdan bir ölçütle
karşılaştırmaktır — **M12**.

Düşük r ise gerçek bir uyarıdır: koyduğumuzu bile geri bulamıyorsak gerçek
insanda hiç bulamayız.

### Boyutlar birbirinden ayrışıyor mu

${caprazTablo(GH, ana)}
Yüksek çapraz korelasyon, iki boyutun aynı şeyi ölçtüğü anlamına gelir.
${guclu.length ? 'Dikkat çeken: ' + guclu.join(' · ') + '.' : 'Belirgin bir çift yok (hepsi |r| ≤ 0.5).'}

---

## Düzgün nüfus (n=${d ? d.n : 0}) — erişilebilir aralık

${d ? boyutTablosu(GH, d, sabit) : '_çalıştırılmadı_'}
${d ? '**Güven:** ortalama ' + d.guvenOrt.toFixed(3) + ' · düşük güvenli oturum ' + y1(d.dusukGuven) + '.' : ''}

### Erişilebilir aralık — motor 0'a ve 100'e gidebiliyor mu

Düzgün nüfusta her davranış bağımsız ve tüm aralığı tarıyor. Yine de bir boyut
uçlara ulaşamıyorsa **sorun nüfusta değil motordadır**: o skor aralığı fiilen
yoktur ve rapor kullanmadığı bir ölçekle konuşuyordur.

${d ? erisimTablosu(GH, d) : '_düzgün nüfus çalıştırılmadı_'}

---

## Metrik düzeyi (gerçekçi nüfus)

⚠️ = ölçülemeyen oturum payı %25'i geçiyor, ya da yayılım çok dar (ss < 0.05),
ya da değerlerin %40'ından fazlası bir uca yapışık.

${metrikTablo(GH, ana)}

---

## Bulgular

${sorunlar.length
  ? sorunlar.map((x, i) => (i + 1) + '. ' + x).join('\n')
  : 'Otomatik eşiklerin hiçbiri tetiklenmedi: uçlarda kümelenme %10\'un, yayılım darlığı eşiğinin altında.'}

## M7'ye devreden

M6 ölçer, **M7 ayarlar.** Yukarıdaki bulgular M7'nin girdisidir:

- \`GH.CFG.score.gain\` — 0.5 çevresindeki sapmayı yayan katsayı. Dar yayılan
  boyutlar bunu yukarı çeker; uçlarda kümelenenler aşağı.
- \`GH.CFG.score.floor\` — uçlarda tam 0/100 göstermeme payı.
- Metrik başına normalizasyon çarpanları (ör. \`crowdGain\`, \`stageGain\`,
  \`noveltyBase\`) — bir uca yapışan metrikler bunlardan besleniyor.
- Zayıf ilişkili metriklerin boyut ağırlıkları (M2'nin C önerisi).

**Bu belgedeki hiçbir sayı bir insana ait değildir.** Sentetik oyuncular
davranış eğilimlerinden türetilmiş kurgulardır; dağılımın gerçek nüfusa
benzediğinin kanıtı yoktur ve bu belge öyle bir iddia taşımaz.
`;
}

module.exports = { raporYaz, sparkline };
