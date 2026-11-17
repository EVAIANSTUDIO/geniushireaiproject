# GeniusHire — KVKK / hukuki inceleme kapısı (17 Kasım 2026)

**Durum: Taslak, gerçek kişi verisi toplamak için onaylanmadı.**
MVP testinde örnek/sentetik veriler kullanılmalı; gerçek kullanıcılara
açılmadan önce hukuki ve teknik inceleme tamamlanmalıdır.

## Kod düzeyinde yapılanlar

- Aydınlatma metni `legal/` altında bağımsız HTML olarak sunulur;
  kayıt sunucuya **ancak** bu ekran göründükten sonra kuyruğa alınır.
  `aydinlatma_kaydi` tablosu sürümü ve sunum anını saklar. Bu bir
  açık rıza kaydı değildir; istemciden gelen sürüm iddiası tek başına
  sunumun ispatı olarak yeterli görülmemeli.
- `havuz`: işverenlere profil açma; `arastirma`: ikincil bilimsel/
  yöntem analizi. Bağımsız ve boş kutular; reddetmek oyun/rapor
  hizmetini engellemez. İzinler sürümlü, tarihli, geri alınabilir.
- Kullanıcı aynı anda iki izni atomik olarak günceller; son geri çekme
  kaydı havuz yetkisini düşürür. API kişisel izin durumunu verir.
- Doğrulanmış girişle kullanıcı kendi kayıtlarını dışa aktarabilir ve
  kimlikle bağlantılı tüm verilerini onayla silebilir. Sırf 'oyun'
  oturumu ile bu işlemler yapılamaz. Yeni tam silme yolunda anonim
  ölçüm kopyası oluşturulmaz. Eski anonim kopyaların yeniden tanımlanma
  riski ayrıca değerlendirilmelidir.
- Canlı başlatma: `GH_KVKK_KATI=1` ve `GH_HUKUK_ONAY_KAYDI` olmadan
  başarısız; bunlar hukuk incelemesinin yerine geçmeyen teknik
  hatırlatıcılardır.

## Hukuk danışmanı + veri sorumlusu tarafından tamamlanacaklar

1. **Veri sorumlusu ve iletişim:** Tam şirket/unvan, adres, KVKK
   başvuru kanalı ve veri sorumlusu kimliği.
2. **Hukuki dayanak:** Hesap/rapor üretimi için her işleme faaliyetine
   KVKK m.5 çerçevesinde özel ve gerçek dayanak belirlenmeli. İkincil
   araştırma ve işverenle paylaşım için ayrı rıza metinleri onaylanmalı;
   rıza dışındaki olası kanuni dayanaklar da ayrı değerlendirilmeli.
3. **Saklama/imha:** E-posta, oyun olayları, metrikler, raporlar,
   oturum jetonları, loglar, yedekler ve anonim veri için ayrı
   saklama süreleri/imha prosedürü belirlenmeli.
4. **Çocuklar ve özel nitelikli veri:** Pilot kapsamının 18+ olması,
   yaş doğrulama yöntemi ve davranış profillerinden hassas veri
   çıkarımı riski hukuken ve psikometrik olarak incelenmeli.
5. **Yurt dışı aktarım — BLOKE EDİCİ:** Resend gibi dış işlem
   e-postası sağlayıcısına e-posta adresi aktarılmasının KVKK m.9
   ve 2024 sonrası uygun güvence mekanizmaları kapsamında
   değerlendirilmesi gerekir. Türkiye merkezli sağlayıcıya geçiş
   seçeneği de incelenmeli; gerekli hukuki mekanizma yoksa
   Resend canlı sistemde kullanılmamalı.
6. **Üçüncü kişiye bildirim:** Rıza geri çekme/silme sonrası daha
   önce erişen kurumlara ve veri işleyenlere bildirim prosedürü,
   inceleme kaydı ve erasure orchestration yapılmalı. Şu anda
   bu canlı dağıtım altyapısı kurulmuş değildir.
7. **Hak başvuruları:** KVKK m.11 / m.13 kapsamında başvuruların
   kimlik doğrulamasıyla alınması ve en geç 30 gün içinde
   yanıtlanması için iletişim ve iş süreçleri oluşturulmalı.
8. **Güvenlik:** Rate-limit/anti-abuse, TLS/HSTS, güvenli
   yedek+geri yükleme, erişim günlükleri, görev bazlı erişim,
   sağlayıcı sözleşmeleri ve sızıntı müdahalesi tamamlanmalı.
9. **Araştırma geçerliliği:** Şu an oyun skorları psikometrik
   doğrulamadan geçmiş değildir; bilimsel iddialar ve işveren
   öneri ekranları gerçek pilotta ancak uzman denetimiyle açılmalı.
10. **Onay izi:** Hukuk incelemesinin tarihi, onaylayan, metin
   sürümleri, risk kabulü ve yayımlama onayı kaydedilmeli.

## Resmi kaynaklar

- KVKK Aydınlatma Tebliği: https://www.kvkk.gov.tr/Icerik/4132/aydinlatma-yukumlulugunun-yerine-getirilmesinde-uyulacak-usul-ve-esaslar-hakkinda-teblig
- Açık rıza rehberi: https://www.kvkk.gov.tr/Icerik/2037/Acik-Riza-Alirken-Dikkat-Edilecek-Hususlar
- Aydınlatma yükümlülüğü: https://www.kvkk.gov.tr/Icerik/6765/AYDINLATMA-YUKUMLULUGUNUN-YERINE-GETIRILMESI-HAKKINDA-KAMUOYU-DUYURUSU
- Yurtdışına aktarım: https://www.kvkk.gov.tr/Icerik/2053/Yurtdisina-Aktarim
- Silme / yok etme yönetmeliği: https://www.kvkk.gov.tr/Icerik/5441/KISISEL-VERILERIN-SILINMESI-YOK-EDILMESI-VEYA-ANONIM-HALE-GETIRILMESI-HAKKINDA-YONETMELIK
- İlgili kişi başvurusu: https://www.kvkk.gov.tr/Icerik/2046/Ilgili-Kisiler-Tarafindan-Yapilan-Basvurularin-Cevaplanmasi-Yukumlulugu
