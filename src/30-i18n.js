/* 30-i18n.js — TR/EN arayüz metinleri.
   Kural: kullanıcıya görünen her dize t('...') üzerinden gelir,
   TR ve EN karşılığı aynı anda eklenir. Oyunlar kendi metinlerini
   55-merge.js üzerinden buraya ekler. */

GH.I18N = {
  lang: 'tr',
  dict: {
    tr: {
      'brand': 'GeniusHire',
      'lang.toggle': 'EN',

      'welcome.title': 'Altı kısa oyun. Bir çalışma karakteri raporu.',
      'welcome.body': 'Oyunları oynarken verdiğin kararlar, çalışma tarzını anlatan bir rapora dönüşür. Doğru ya da yanlış cevap yok. Yaklaşık 20 dakika sürer.',
      'welcome.emailLabel': 'E-posta adresin',
      'welcome.emailNote': 'Raporun buraya gelir. Şifre yok — e-postandaki bağlantı senin anahtarın.',
      'welcome.start': 'Başla',
      'welcome.pilot': 'Yeni 3 oyunluk pilotu dene — hesap gerekmiyor',
      'welcome.pilotNote': 'Bu üç oyun yalnız oynanışı test eder; kişilik veya işe uygunluk puanı üretmez.',
      'welcome.emailErr': 'Geçerli bir e-posta adresi yaz.',

      'consent.title': 'Başlamadan önce',
      'consent.body': 'Oyunlardaki davranışlarından ölçüm üretiyoruz. Raporun sana ait.',
      'consent.pool': 'Profilim havuzda kalsın; bana uygun pozisyonlar için kurumlara önerilebileyim.',
      'consent.poolNote': 'İsteğe bağlı. Kurumlara sunulan profil, senin gördüğün rapordan daha ayrıntılıdır.',
      'consent.accept': 'Tercihlerimle devam et',
      'consent.research': 'Oyun verilerimin yöntemi geliştirmek ve geçerliliği araştırmak için ayrıca analiz edilmesine izin veriyorum.',
      'consent.researchNote': 'İsteğe bağlı. Rapor almak için bunu seçmek zorunda değilsin.',
      'consent.optional': 'İki izin de bağımsız ve isteğe bağlı. Hiçbirini seçmeden oyunlara devam edebilirsin.',
      'privacy.noticeSummary': 'E-posta ve oyun verilerin hakkında bilgi almak için aydınlatma metnini inceleyebilirsin. Bu bilgilendirme açık rıza yerine geçmez.',
      'privacy.noticeLink': 'Aday verileri aydınlatma metni (hukuki taslak)',
      'privacy.manage': 'Gizlilik',
      'privacy.manageTitle': 'Veri tercihlerim',
      'privacy.manageIntro': 'Araştırma ve kurumlarla paylaşım birbirinden bağımsızdır. İzinleri istediğin zaman geri alabilirsin.',
      'privacy.manageUnauthorized': 'Tercihlerine ulaşabilmek için önce hesabınla giriş yapmalısın.',
      'privacy.save': 'Tercihlerimi kaydet',
      'privacy.saved': 'Tercihler kaydedildi.',
      'privacy.error': 'Tercihlerin sunucudaki durumunu doğrulayamadık. Lütfen tekrar dene.',
      'privacy.back': 'Geri dön',
      'privacy.export': 'Verilerimi dışa aktar (doğrulanmış giriş)',
      'privacy.exportError': 'Veri dışa aktarımı için e-posta doğrulaman gerekli.',
      'privacy.dataTitle': 'Kendi verilerin',
      'privacy.dataNote': 'Veri indirme ve hesap silme için e-postayla doğrulanmış giriş gerekir.',
      'privacy.delete': 'Hesabımı ve bağlı verilerimi sil',
      'privacy.deleteConfirm': 'Bu işlem geri alınamaz. Onaylamak için HESABIMI SIL yaz.',
      'privacy.deleteError': 'Silme tamamlanamadı. E-posta ile doğrulanmış giriş yapıp tekrar dene.',

      'map.title': 'Altı köşe',
      'map.body': 'İstediğin sırayla oynayabilirsin. Hepsi bitince raporun hazır olur.',
      'map.play': 'Oyna',
      'map.done': 'Tamamlandı',
      'map.finish': 'Raporumu hazırla',
      'map.left': 'kalan',

      'form.title': 'Son adım',
      'form.body': 'Raporunu görmeden önce birkaç kısa bilgi. Bunlar ölçümüne karışmaz.',
      'form.name': 'Ad soyad',
      'form.city': 'Şehir',
      'form.edu': 'Eğitim seviyesi',
      'form.roles': 'Hangi alanlarda iş arıyorsun?',
      'form.rolesNote': 'En fazla 3 seçim.',
      'form.sector': 'Sektör tercihin (isteğe bağlı)',
      'form.status': 'Durumun',
      'form.phone': 'Telefon (isteğe bağlı)',
      'form.phoneNote': 'Yalnızca sana uygun bir pozisyon çıkarsa ulaşmak için.',
      'form.age': 'Yaş aralığın',
      'form.ageNote': 'Yalnızca testin adil çalıştığını denetlemek için. Skorlamaya girmez, kuruma iletilmez.',
      'form.submit': 'Raporumu göster',
      'form.err': 'İşaretli alanları doldur.',
      'form.pick': 'Seç',

      'edu.hs': 'Lise', 'edu.assoc': 'Ön lisans', 'edu.ba': 'Lisans',
      'edu.ma': 'Yüksek lisans', 'edu.phd': 'Doktora',
      'status.active': 'Aktif iş arıyorum', 'status.open': 'Bakınıyorum', 'status.no': 'Aramıyorum',
      'age.u25': '25 altı', 'age.2534': '25-34', 'age.3544': '35-44', 'age.4554': '45-54', 'age.55p': '55+',

      'report.title': 'Çalışma karakterin',
      'report.code': 'Rapor kodu',
      'report.strengths': 'Öne çıkan yanların',
      'report.roles': 'Yakın olduğun alanlar',
      'report.also': 'Şunu da düşünebilirsin',
      'report.alsoNote': 'Aradığın alandan farklı ama örüntün buraya da yakın duruyor.',
      'report.conf': 'Ölçüm güveni',
      'report.confLow': 'Bu rapor düşük güvenle üretildi: bazı oyunlarda yeterli veri oluşmadı. Tekrar oynamak sonucu netleştirir.',
      'report.tutarsiz.bir': 'Bir alanda oyunlar birbirinden farklı şeyler söyledi. O kısmı temkinli yazdık — tekrar oynamak netleştirir.',
      'report.tutarsiz.cok': '{n} alanda oyunlar birbirinden farklı şeyler söyledi. O kısımları temkinli yazdık — tekrar oynamak netleştirir.',
      'report.share': 'Kartı indir',
      'report.again': 'Baştan oyna',
      'report.note': 'Bu skorlar 0-100 arası bir konumdur, popülasyon yüzdeliği değildir.',

      'pause.title': 'Duraklatıldı',
      'pause.body': 'Hazır olduğunda devam et.',
      'pause.resume': 'Devam et',
      'ready.title': 'Hazır mısın?',
      'ready.go': 'Başla',
      'done.title': 'Bitti',
      'done.next': 'Haritaya dön',

      'sync.bekliyor': 'Kaydediliyor…',
      'sync.kuyruk': 'Kaydedilmeyi bekleyen {n} kayıt var. Bağlantı gelince gönderilecek.',
      'sync.cevrimdisi': 'Çevrimdışısın. Oynamaya devam edebilirsin; sonuçların bağlantı gelince kaydedilir.',
      'sync.hata': 'Kayıt sunucuya ulaşmadı. Verin tarayıcında duruyor, kaybolmadı.',
      'sync.tamam': 'Kaydedildi.',

      'giris.title': 'Bu e-posta zaten kayıtlı',
      'giris.body': 'Şifre yok. Posta kutuna bir giriş bağlantısı gönderdik; ona tıklayınca geçmiş raporun açılır.',
      'giris.tekrar': 'Bağlantıyı tekrar gönder',
      'giris.gonderildi': 'Bağlantı gönderildi. Posta kutuna bak.',
      'giris.yerel': 'Lokal demo — bağlantı:',
      'giris.hata': 'Bağlantı geçersiz ya da süresi dolmuş. Yenisini iste.',
      'giris.basarili': 'Giriş yapıldı.',
      'giris.gecmis': 'Geçmiş raporun',
      'giris.cikis': 'Çıkış yap',

      'report.kodBekliyor': 'kod sunucuya bağlanınca kesinleşecek',
      'report.kodOnayli': 'doğrulanmış',

      'dikkat.baslik': 'Bu turu tekrar oynaman gerekiyor',
      'dikkat.body': 'Bu oturumda güvenilir bir ölçüm oluşmadı. Bu bir suçlama değil — bazen bağlantı kopar, bazen dikkat dağılır. Rapor üretmek yerine tekrar oynamanı öneriyoruz.',
      'dikkat.again': 'Tekrar oyna',
      'dikkat.hizli': 'Oyunlar tasarlandığından çok daha kısa sürdü — kararlara vakit kalmamış.',
      'dikkat.sifirVaryans': 'Kararlar turdan tura hiç değişmemiş.',
      'dikkat.eksikOlcum': 'Ölçümlerin önemli bir kısmı hiç oluşmamış.',
      'dikkat.eksikOlcumAgir': 'Oyunların yarısından fazlasında hiç ölçüm oluşmamış.',
      'dikkat.eksikOlcumAgir': 'Oyunların yarısından fazlasında hiç ölçüm oluşmamış.',
      'dikkat.why': 'Neden:',
      'dim.H': 'Dürüstlük', 'dim.E': 'Duyarlılık', 'dim.X': 'Dışadönüklük',
      'dim.A': 'Uyum', 'dim.C': 'Özdisiplin', 'dim.O': 'Açıklık'
    },
    en: {
      'brand': 'GeniusHire',
      'lang.toggle': 'TR',

      'welcome.title': 'Six short games. One work-character report.',
      'welcome.body': 'The choices you make while playing turn into a report about how you work. There are no right or wrong answers. Takes about 20 minutes.',
      'welcome.emailLabel': 'Your email address',
      'welcome.emailNote': 'Your report arrives here. No password — the link in your email is your key.',
      'welcome.start': 'Start',
      'welcome.pilot': 'Try the new 3-game pilot — no account needed',
      'welcome.pilotNote': 'These games test mechanics only; they do not provide personality or job-fit scores.',
      'welcome.emailErr': 'Please enter a valid email address.',

      'consent.title': 'Before we start',
      'consent.body': 'We derive measurements from how you behave in the games. Your report is yours.',
      'consent.pool': 'Keep my profile in the pool so companies can be introduced to me for suitable roles.',
      'consent.poolNote': 'Optional. The profile shown to companies is more detailed than the report you see.',
      'consent.accept': 'Continue with my choices',
      'consent.research': 'I separately agree to my game data being analysed for improving and validating the assessment method.',
      'consent.researchNote': 'Optional. You can get your own report without this permission.',
      'consent.optional': 'Both permissions are independent and optional. You can proceed without selecting either.',
      'privacy.noticeSummary': 'Read the information notice to understand how your email and game data are processed. This notice is separate from consent.',
      'privacy.noticeLink': 'Candidate data information notice (legal draft)',
      'privacy.manage': 'Privacy',
      'privacy.manageTitle': 'My data preferences',
      'privacy.manageIntro': 'Research and employer sharing are separate. You can withdraw either permission at any time.',
      'privacy.manageUnauthorized': 'Sign in to your account before managing your preferences.',
      'privacy.save': 'Save my preferences',
      'privacy.saved': 'Preferences saved.',
      'privacy.error': 'Could not confirm your preferences on the server. Please retry.',
      'privacy.back': 'Back',
      'privacy.export': 'Export my data (verified sign-in)',
      'privacy.exportError': 'Please verify your email before exporting your data.',
      'privacy.dataTitle': 'Your data',
      'privacy.dataNote': 'Verified email sign-in is required to export or delete your account data.',
      'privacy.delete': 'Delete my account and linked data',
      'privacy.deleteConfirm': 'This cannot be undone. Type HESABIMI SIL to confirm.',
      'privacy.deleteError': 'Deletion could not be completed. Please sign in with your verified email and retry.',

      'map.title': 'Six corners',
      'map.body': 'Play in any order. Your report is ready once all six are done.',
      'map.play': 'Play',
      'map.done': 'Done',
      'map.finish': 'Build my report',
      'map.left': 'left',

      'form.title': 'Last step',
      'form.body': 'A few short details before your report. These do not affect your measurement.',
      'form.name': 'Full name',
      'form.city': 'City',
      'form.edu': 'Education level',
      'form.roles': 'Which areas are you looking for work in?',
      'form.rolesNote': 'Pick up to 3.',
      'form.sector': 'Sector preference (optional)',
      'form.status': 'Your status',
      'form.phone': 'Phone (optional)',
      'form.phoneNote': 'Only to reach you if a suitable role comes up.',
      'form.age': 'Your age range',
      'form.ageNote': 'Only to audit that the test works fairly. Never used in scoring, never shared with companies.',
      'form.submit': 'Show my report',
      'form.err': 'Please complete the marked fields.',
      'form.pick': 'Select',

      'edu.hs': 'High school', 'edu.assoc': 'Associate', 'edu.ba': 'Bachelor',
      'edu.ma': "Master's", 'edu.phd': 'Doctorate',
      'status.active': 'Actively looking', 'status.open': 'Open to offers', 'status.no': 'Not looking',
      'age.u25': 'Under 25', 'age.2534': '25-34', 'age.3544': '35-44', 'age.4554': '45-54', 'age.55p': '55+',

      'report.title': 'Your work character',
      'report.code': 'Report code',
      'report.strengths': 'What stands out',
      'report.roles': 'Areas close to you',
      'report.also': 'You could also consider',
      'report.alsoNote': 'Different from what you selected, but your pattern sits close to it too.',
      'report.conf': 'Measurement confidence',
      'report.confLow': 'This report was produced with low confidence: some games did not yield enough data. Playing again sharpens the result.',
      'report.tutarsiz.bir': 'In one area the games disagreed with each other. We wrote that part cautiously — playing again will sharpen it.',
      'report.tutarsiz.cok': 'In {n} areas the games disagreed with each other. We wrote those parts cautiously — playing again will sharpen them.',
      'report.share': 'Download card',
      'report.again': 'Play again',
      'report.note': 'These scores are positions on a 0-100 range, not population percentiles.',

      'pause.title': 'Paused',
      'pause.body': 'Continue when you are ready.',
      'pause.resume': 'Resume',
      'ready.title': 'Ready?',
      'ready.go': 'Start',
      'done.title': 'Done',
      'done.next': 'Back to map',

      'sync.bekliyor': 'Saving…',
      'sync.kuyruk': '{n} record(s) waiting to be saved. They will be sent when the connection returns.',
      'sync.cevrimdisi': 'You are offline. Keep playing; your results will be saved when the connection returns.',
      'sync.hata': 'The record did not reach the server. Your data is still in your browser — nothing was lost.',
      'sync.tamam': 'Saved.',

      'giris.title': 'This e-mail is already registered',
      'giris.body': 'There is no password. We sent a sign-in link to your inbox; opening it brings back your report.',
      'giris.tekrar': 'Send the link again',
      'giris.gonderildi': 'Link sent. Check your inbox.',
      'giris.yerel': 'Local demo — link:',
      'giris.hata': 'The link is invalid or has expired. Request a new one.',
      'giris.basarili': 'Signed in.',
      'giris.gecmis': 'Your previous report',
      'giris.cikis': 'Sign out',

      'report.kodBekliyor': 'the code becomes final once the server is reached',
      'report.kodOnayli': 'verified',

      'dikkat.baslik': 'You need to play this round again',
      'dikkat.body': 'This session did not produce a reliable measurement. This is not an accusation — connections drop, attention wanders. Instead of producing a report, we suggest playing again.',
      'dikkat.again': 'Play again',
      'dikkat.hizli': 'The games finished far faster than they were designed to — there was no time to decide.',
      'dikkat.sifirVaryans': 'The decisions never changed from round to round.',
      'dikkat.eksikOlcum': 'A large share of the measurements never formed.',
      'dikkat.eksikOlcumAgir': 'More than half the games produced no measurement at all.',
      'dikkat.eksikOlcumAgir': 'More than half the games produced no measurement at all.',
      'dikkat.why': 'Why:',
      'dim.H': 'Honesty', 'dim.E': 'Emotionality', 'dim.X': 'Extraversion',
      'dim.A': 'Agreeableness', 'dim.C': 'Conscientiousness', 'dim.O': 'Openness'
    }
  },

  add(entries) {
    for (const lang in entries) {
      if (!this.dict[lang]) this.dict[lang] = {};
      Object.assign(this.dict[lang], entries[lang]);
    }
  },
  set(lang) {
    if (this.dict[lang]) { this.lang = lang; GH.Store.set('lang', lang); }
  },
  missing: []
};

GH.t = function (key, vars) {
  const d = GH.I18N.dict[GH.I18N.lang] || {};
  let s = d[key];
  if (s === undefined) {
    if (GH.I18N.missing.indexOf(key) < 0) GH.I18N.missing.push(key);
    s = (GH.I18N.dict.tr && GH.I18N.dict.tr[key]) || key;
  }
  if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
  return s;
};
