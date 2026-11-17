# GeniusHire — üretim altyapısı / yayın kapısı
**Durum: Kod ve kurulum şablonları hazır; gerçek VPS/domain/DNS/TLS ve uzak yedekleme yapılmadı.**
Bu dosya altyapı operatörü içindir, otomatik canlıya çıkış beyanı değildir.

## Öngörülen topoloji

```
Internet -> DNS -> Nginx :443 (TLS/limits) -> 127.0.0.1:8787 Node
                                             |
                                  /var/lib/geniushire/gh.db (yerel disk)
                                             |
                         /var/backups/geniushire (şifreli uzak kopya ayrıca)
```

- Node doğrudan internete bağlanmamalıdır. Örnek Nginx konfigürasyonunu
  `ops/nginx/geniushire.conf` inceleyerek gerçek alan adına uyarlayın.
  Sertifikaları ACME/Let's Encrypt ile doğrulayın; `nginx -t` ve TLS
  doğrulamasını gerçek sunucuda tamamlayın. Nginx erişim logunda URI yok;
  hata loglarında URI yer alabilme riski nedeniyle dosya izinleri/rotasyon
  incelemesi ayrıca gereklidir.
- Nginx istekleri güvenilir `X-Real-IP`, `X-Forwarded-Proto: https`
  ve sabit `Host` başlığı ile yalnızca loopback'e yönlendirir.
  CDN/load-balancer kullanılacaksa gerçek IP zincirini güvenilir IP listesi
  ile yeniden tasarlayın; gelişi güzel `X-Forwarded-For` güvenmeyin.
- Kod, HTTPS/Host/Origin kontrolünü (üretimde POST için Origin zorunlu)
  ikinci savunma hattı olarak yapar; tüm giriş uçlarında 429
  ve `Retry-After` verir. Sınırlar süreç içi olduğu için çoklu Node
  süreçlerinde ortak sayaç yoktur — edge limit gerçek yayın için şarttır.
- HSTS kalıcı etki yaratır: önce sertifika/alan adını doğrulayın, ardından
  gerçek domain için açın. Örnek dosyada placeholder vardır.

## Örnek sunucu ortamı

Gerçek değerler GitHub'a, frontend'e veya sohbete yazılmaz.
`/etc/geniushire/gh.env` dosyası root/geniushire erişimli ve 0600 olmalı.
Aşağıdakiler **şablon** değerlerdir:

```sh
GH_ENV=production
GH_HOST=127.0.0.1
GH_PORT=8787
GH_PROXY_LOCAL=1
GH_DB=/var/lib/geniushire/gh.db
GH_BACKUP_DIR=/var/backups/geniushire
GH_BACKUP_HAZIR_KAYDI=CHANGE_AFTER_REAL_RESTORE_DRILL
GH_TABAN_ADRES=https://geniushire.example
GH_GUVENLI_CEREZ=1
GH_GIRIS_BAGI_DONSUN=0
GH_KVKK_KATI=1
GH_HUKUK_ONAY_KAYDI=CHANGE_AFTER_LEGAL_SIGNOFF
GH_POSTA_SAGLAYICI=resend
GH_RESEND_API_KEY=SECRET_IN_SERVER_ONLY
GH_POSTA_GONDEREN="GeniusHire <login@geniushire.example>"
```

Bu anahtarları ve hukuk/yedek kaydı değerlerini **gerçek test/onay olmadan
doldurmayın**. Uygulamanın açılması, sertifikanın ve yedeğin doğru
kurulduğunu tek başına kanıtlamaz. KVKK yurt dışına aktarım değerlendirmesi
yapılmadan Resend gönderimi de açılmamalı.

## Servis / dosya sistemi

- Uygulama dizini `/opt/geniushire` yalnız kod; veri `/var/lib/geniushire`,
  yedek `/var/backups/geniushire` içinde, ayrı disk/şifreli offsite
  kopya tercih edilir.
- `geniushire` adlı ayrı sistem kullanıcısını oluşturun; veri/backup
  dizinleri kullanıcıya özel, 0700; dosyalar 0600.
- `ops/systemd/geniushire.service`, `geniushire-backup.service`,
  `geniushire-backup.timer` örneklerini gerçek sunucuda değerlendirin;
  systemd servisleri bu repodan **otomatik kurulmaz**.
- `node build.js && node test.js` ardından staging üzerinde gerçek
  TLS/OAuth olmayan magic link, POST Origin kontrolü, 429 sınırı ve
  kişisel veri erişim senaryolarını deneyin.
- Güvenlik ve gizlilik: HTTPS, erişim yetkileri, yama yönetimi, veri
  saklama ve erişim günlükleri, sağlayıcı sözleşmeleri, kötüye kullanım
  ve olay müdahale planı periyodik gözden geçirilmeli.

## Tutarlı yedek alma ve kontrol

SQLite WAL kipindeyken çalışan `.db` dosyasını **tek başına kopyalamayın**.
`VACUUM INTO` ile tutarlı anlık görüntü alınır; yeni dosya özel
izinlerle yazılır. Oturumlar bu sırada değişebilir: snapshot bir
tutarlı andır, çalışan DB'nin sonraki satır sayısı aynı olmak zorunda değil.

```sh
node ops/backup.js create /var/lib/geniushire/gh.db /var/backups/geniushire
node ops/backup.js verify /var/backups/geniushire/GENIUSHIRE-YEDEK-ADI.db
node ops/backup.js drill  /var/backups/geniushire/GENIUSHIRE-YEDEK-ADI.db
```

Çıktılar `.db` ve yanındaki `.db.json` SHA-256 manifest dosyasıdır.
`drill` komutu kopyayı **geçici bir dizine** geri yükler; gerçek canlı
dosyayı değiştirmez. Bozulmuş hash/SQLite bütünlüğü tespit edilir.
Günlük servis `ops/backup-daily.js` bu iki adımı yapar. Şifreleme,
ayrı yetki, bağımsız depolama ve saklama süresi yapılandırılmadan tek bir
diskteki snapshot felaket kurtarma çözümü değildir.

## GERÇEK restore (operatör onayıyla, kesinti penceresinde)

1. Önce canlı servisleri durdurun; öncesinde temiz kurtarma kopyası alın.
2. Onaylı/şifreli depodan son başarılı snapshot + manifestı indirin;
   `node ops/backup.js verify` ve `drill` ikisi de yeşil olsun.
3. Sistem durduğu halde eski `.db`, `-wal`, `-shm` dosyalarını
   karışmayacak şekilde aynı diskte ayrı bir karantina klasörüne taşıyın.
4. Snapshot `.db` dosyasını veri dizinine 0600 izinlerle kopyalayın;
   yeni dosya adını uygulamanın `GH_DB` yoluyla eşleştirin.
5. Veri sahibi, şema ve oturum sayıları, doğrulanmış e-posta girişi,
   `/api/health` ve silinmiş kullanıcıların geri gelmemesi
   (silme talebi sonrası eski backup restore riski!) kontrol edilsin.
6. Veri koruma ekibinin karar verdiği saklama süresini ve son silme
   kayıtları/yeniden oynatma stratejisini uygulayın. Geri yükleme
   kişisel veri silme taleplerini geriye almamalıdır.

## Yayına çıkmadan önce hâlâ **gerçekte** yapılması gerekenler

- [ ] Gerçek VPS, DNS A/AAAA, doğru sertifika, firewall (sadece 80/443) ve
      dış dünyadan Node portunun kapalı olduğu doğrulaması
- [ ] Üretimde `nginx -t`, 80->443, HSTS, HTTP headers, proxy güveni ve
      `429` yük testi; telefon/masaüstü gerçek cihaz kontrolü
- [ ] Gerçek sağlayıcıyla e-posta teslimi, SPF/DKIM/DMARC ve Resend/alternatif
      sağlayıcının KVKK m.9 aktarım incelemesi
- [ ] Gerçek veri sorumlusu ve hukuk onayı (güncel metin / rıza / süreler)
- [ ] Yedek timer etkinleştirme, günlük rapor/izleme, ayrı şifreli offsite
      kopya ve gerçek sunucuda onaylı geri yükleme provası
- [ ] Felaket kurtarma hedefi (RPO/RTO), retention ve silme sonrası backup
      geri yüklemede veri tekrar ortaya çıkması prosedürü
- [ ] Dış güvenlik gözden geçirmesi: CSP inline script sınırlaması,
      CSRF, rate limit, hesap varlığı yan kanalı, brute force,
      tüm üretim loglarının denetimi

**Kesin sınır:** Bu kod sadece altyapı hazırlığıdır. Gerçek DNS/TLS ve
backup kurulumu, hukuki işleme şartları, e-posta ve gerçek cihaz testleri
tamamlanmadıkça halka açık aday kaydı yapılmamalıdır.

Kaynaklar: https://www.sqlite.org/lang_vacuum.html ,
https://nginx.org/en/docs/http/ngx_http_limit_req_module.html ,
https://nodejs.org/api/sqlite.html .
