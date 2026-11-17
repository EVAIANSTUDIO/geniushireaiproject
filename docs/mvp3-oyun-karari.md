# GeniusHire MVP3 — oyun seçimi, teknik ölçüm sınırı ve pilot kapısı
**Karar tarihi:** 17 Kasım 2026  
**Sürüm:** mvp3-play-2026-11-1, temel oynanış little-worlds-0.5  
**Durum:** Üç oyunlu teknik pilot — **kişilik/işe uygunluk testi DEĞİL**.

## Üç oyunluk aday deneyimi

| Sıra | Ortam | Oyuncunun yaptığı | Pilotun yalnızca bildirdiği olgular |
|---|---|---|---|
| 1 | Paket Merkezi / Control Center | Farklı şekilli paketleri doğru istasyona gönderir; bazılarını kontrol eder | Tamamlanan paket, kontrol eylemi, oyun olay dizisi |
| 2 | Birlik Atölyesi / Team Trouble | İki üretim istasyonunu kullanır, üç parçayı birleştirip oyuncak yapar | Tamamlanan oyuncak, parça/işçi eylemleri |
| 3 | Keşif Serası / Discovery Lab | İki pigmenti karıştırarak hedef çiçekleri yetiştirir | Tamamlanan çiçek, renk karışımı denemeleri |

**Neden bu üçü?** Birbirinden farklı, kısa ve dokunmayla anlaşılır
mekanikler sunuyor. Paket akışı, eşzamanlı üretim ve kombinasyon denemesi
farklı oynanabilirlik sorunları yaratabiliyor; ilk pilotta çeşitlilik
sağlıyor. Her oyun üç bölümle bitiyor. Bu seçim **ölçüm geçerliliğine
dayanmıyor**: başka oyunlar sonradan değiştirilebilir.

## İlk sürüme alınmayan üç oyun

- **The Deal / Pazar Sokağı:** sipariş eşleştirme mekanizması dürüstlük
  veya adalet ölçümü değildir.
- **Social Pulse / Buluşma Bahçesi:** simgelere göre misafir oturtma
  sosyallik veya dışadönüklük ölçümü değildir.
- **Pressure Room / Geçit İstasyonu:** kapı/ışık rotası kaygı, korku
  ya da dayanıklılık göstergesi sayılmaz.

Bu oyunlar silinmedi. Tam altılı setin kaynakları
`assessment-v2/suite.html` içinde araştırma/development dalında korunur;
üç oyunlu dağıtımda yalnız `pilot.html` ve gerekli görsel/oyun modülleri
`dist/pilot/` dizinine kopyalanır.

## Eski motorla teknik sınır

- Eski `src/40-hexaco.js` + 33 metrik + altı oyun **ayrı çalışan
  eski demo** olarak kalır. Yeni `little-worlds-0.5` kayıtları ona
  dönüştürülmez ve eski yüzdelik/HEXACO raporuna beslenmez.
- Yeni oyunların bütün olay kayıtları `PlayRun` içinde yerel bellekte
  tutulur. `pilot-model.js` seçilmiş üç oyun dışında kayıt oluşturmaz;
  tamamlanan her oyunun olaylarını yeniden oynatıp **tam eşleşmeyi**
  doğrular. Pilot gözlemi yalnız üç bölüm sayısı, tamamlanan işlemler,
  kontrol/karışım denemesi ve eylem türü sayılarından ibarettir.
- `recordKind=factual-gameplay-only` kayıtlarında aday kimliği,
  e-posta, kişilik boyutu, puan, işveren önerisi veya yetenek sıralaması
  bulunmaz. Kayıt dosyasını dışarı almak **kullanıcının elle indirme**
  tercihidir; otomatik ağ isteği veya backend depolaması yoktur.
- Sekme boyunca yalnız üç oyunun tamamlanma durumu `sessionStorage`
  içinde tutulur. Ham olay kayıtları otomatik kalıcı depolamaya girmez.
- Üç oyundan altı HEXACO boyutunun, 33 metriğin veya insan kaynakları
  uygunluğunun doğrulandığı çıkarılamaz. **Bir kişilik/işe alım raporu
  üretme kapısı bilinçli olarak kapalı tutuldu.**

## Teknik QA ve kabul

- `node assessment-v2/test-play.mjs`: 24 tohum x 6 oyun, toplam
  144 tam oyun ve deterministik replay.
- `node assessment-v2/test-pilot.mjs`: üç oyun x 24 tohum,
  üç bölüm/oyun, factual snapshot, sahtecilik reddi, kişisel veri/score
  alanlarının yokluğu ve `/pilot/` üzerinden HTTP sunumu.
- Mevcut temel regresyon `node test.js` içine tüm V2 testleri eklendi,
  Node 22 ve 24 üzerinde CI çalışır. Bu otomatik kontroller **kullanıcı
  anlama veya ölçüm güvenirliği testi değildir**.

## Bağımsız insan deneyi — bir sonraki kabul kapısı

1. **8–12 ilk kez oynayan gönüllüyle** rehbersiz ilk deneme: hedefi
   anlatabiliyor mu, ilk hamleyi yapabiliyor mu, üç bölümde nerede
   takılıyor? Bu sayı sadece UX keşif hedefidir, psikometrik örneklem
   büyüklüğü değildir.
2. Mobil/dokunmatik, küçük ekran, klavye, düşük hareket tercihi ve
   renk algısı farklılıkları için erişilebilirlik senaryolarını dene.
3. Oyun süreleri, yanlış girişten toparlanma, tamamlanabilirlik ve
   yorulma noktalarını gerçek cihazda gözle; kolaylık/başarıyı
   kişilik belirtisi olarak etiketleme.
4. Bağımsız psikometrist ve veri koruma sorumlusu, *hangi davranışın
   hangi yapı için geçerli işaret olduğu* hipotezlerini, karıştırıcıları,
   gerekçeleri, alternatifleri ve araştırma izni metnini onaylamalı.
5. Sonra gerçek pilot için önceden tanımlı M12 test-tekrar,
   kriter ilişkisi, fırsat sayısı, ölçüm değişmezliği ve güven
   aralıkları protokolü oluştur. Özellikle 3 oyunla 6 boyuta tam
   rapor vermemek için rapor kapısını yeniden tasarla.
6. Hukuki inceleme, 18+ hedef, ret/geri alma ve yurt dışına aktarım
   şartları tamamlanmadan oyun verisini kişiye bağlı şekilde toplama,
   işveren eşleştirmesi veya otomatik değerlendirme yapma.

## Test edilebilir çıktı

- Yerel ana GeniusHire sunucusu: `node build.js && node server.js`
- Pilot yolu: `http://127.0.0.1:8787/pilot/pilot.html`
- Üç oyunun tamamlanmasıyla sadece **oyun olguları** gösterilir.
- Pilot, mevcut aday kaydı/işveren panelini değiştirmez.
- **Henüz canlı URL ve saha pilotu yok.** Etik/hukuki ve bilimsel
  gözden geçirme tamamlanmadan halka açılmaz.

Kaynak: [v0.5 oynanış ve limitler](../assessment-v2/WORK-04.md),
[önceki ölçüm varsayımları](../assessment-v2/WORK-02.md),
[mevcut uzman ön değerlendirmesi](uzman-incelemesi.md).
