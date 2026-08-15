/* server/db/bolge.js — şehir -> coğrafi bölge.
   Yalnızca anonim kayıt için: tam şehir kimliği daraltır, bölge kaba kovadır
   (ROADMAP: "tam şehir değil bölge"). Skorlamaya ya da filtrelemeye girmez —
   kurum paneli gerçek şehirle filtreler, bu tablo yalnız `anonim_olcum` içindir.

   Kaynak: Türkiye'nin 7 coğrafi bölgesi, 81 il. Tanınmayan giriş 'bilinmiyor'. */

'use strict';

const BOLGELER = {
  marmara: ['istanbul','balikesir','bilecik','bursa','canakkale','edirne','kirklareli','kocaeli','sakarya','tekirdag','yalova'],
  ege: ['afyonkarahisar','aydin','denizli','izmir','kutahya','manisa','mugla','usak'],
  akdeniz: ['adana','antalya','burdur','hatay','isparta','kahramanmaras','mersin','osmaniye'],
  ic_anadolu: ['aksaray','ankara','cankiri','eskisehir','karaman','kayseri','kirikkale','kirsehir','konya','nevsehir','nigde','sivas','yozgat'],
  karadeniz: ['amasya','artvin','bartin','bayburt','bolu','corum','duzce','giresun','gumushane','karabuk','kastamonu','ordu','rize','samsun','sinop','tokat','trabzon','zonguldak'],
  dogu_anadolu: ['agri','ardahan','bingol','bitlis','elazig','erzincan','erzurum','hakkari','igdir','kars','malatya','mus','tunceli','van'],
  guneydogu: ['adiyaman','batman','diyarbakir','gaziantep','kilis','mardin','siirt','sanliurfa','sirnak']
};

/* Türkçe karakterleri sadeleştirir, karşılaştırmayı biçimden bağımsız kılar. */
function sadelestir(s) {
  return String(s || '').toLocaleLowerCase('tr')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u')
    .replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/[^a-z]/g, '');
}

const HARITA = new Map();
for (const [bolge, iller] of Object.entries(BOLGELER)) {
  for (const il of iller) HARITA.set(il, bolge);
}

function bolgeBul(sehir) {
  return HARITA.get(sadelestir(sehir)) || 'bilinmiyor';
}

module.exports = { bolgeBul, BOLGELER };
