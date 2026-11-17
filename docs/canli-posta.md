# GeniusHire — işlem e-postası kurulumu

> Durum: 17 Kasım 2026 itibarıyla **kod entegrasyonu hazır**; gerçek alan adı,
> gönderen doğrulaması, API anahtarı ve canlı gönderim testi **henüz yapılmadı**.

## Modlar

- Lokal / otomatik test: `GH_POSTA_SAGLAYICI=sahte` (varsayılan). Link
  terminale ve sahte kutuya yazılır. **Gerçek posta gönderilmez.**
- Gerçek: `GH_POSTA_SAGLAYICI=resend`. Yalnızca doğrulanmış gönderenden
  Resend'in `POST https://api.resend.com/emails` uç noktasına HTTPS üzerinden
  gönderim yapılır. Node.js `fetch` kullanılır, SDK kurulmaz.

## Sahip olunması gerekenler

1. GeniusHire'a ait alan adının gönderim DNS kayıtları Resend üzerinde
   doğrulanmalı (ör. `mail.geniushire.example`, gerçek adres ayrıca seçilecek).
2. Resend'de sadece e-posta gönderebilen, prod için ayrı yetkili bir API
   anahtarı oluşturulmalı. Anahtar **GitHub'a, sohbete veya frontend'e**
   yazılmamalı; sunucu secret ortamından verilmeli.
3. Gönderen, doğrulanmış alan adının altında olmalı.
4. Canlı sunucu TLS sonlandırmalı (reverse proxy), çerezler Secure olmalı.
5. Gerçek cihaz/posta kutusunda giriş bağlantısı tek kullanım, 15 dakika
   son kullanma, spam/istenmeyen klasörü ve e-posta sağlayıcı hataları
   ayrıca doğrulanmalı. Bu dosya gerçek teslim testi yapıldığı iddiası değildir.

Ortam değişkenleri (DEĞERLER SADECE ÖRNEKTİR):

```bash
GH_ENV=production
GH_HOST=127.0.0.1
GH_TABAN_ADRES=https://geniushire.example
GH_GUVENLI_CEREZ=1
GH_GIRIS_BAGI_DONSUN=0
GH_POSTA_SAGLAYICI=resend
GH_RESEND_API_KEY=REPLACE_WITH_PRIVATE_SECRET
GH_POSTA_GONDEREN="GeniusHire <giris@geniushire.example>"
GH_POSTA_TIMEOUT_MS=8000
```

**Güvenlik:** Gerçek API anahtarı loglanmaz, Git'e commit edilmez.
Giriş bağlantısı yalnızca e-posta metninde taşınır. Başarılı HTTP kabulü
bile gelen kutusuna teslim garantisi değildir. 4xx/5xx veya ulaşamama
durumunda API başarı bildirmez; 503 `posta_gecici_hata` döner.
Güvenlik kaynaklı e-posta adresi varlığı/zamanlama sızıntısı ve kayıt
kötüye kullanımı, Aralık genel yayın kapısı öncesinde ayrıca denetlenecek.

## Doğrulama

```bash
node posta-test.js
node test.js
```

Bu testler Resend'e gerçek e-posta göndermez; ağ isteklerini sahteleştirir.
Canlı anahtar ve DNS hazır olunca önceden onaylanmış test hesabına tek bir
gerçek gönderim denemesi ayrıca yapılmalı. Herhangi bir canlı erişim
`#giris=` anahtarı API cevabında veya sunucu logunda görünmemeli.

## Dış referanslar

- https://resend.com/docs/api-reference/emails/send-email
- https://resend.com/docs/dashboard/emails/idempotency-keys
