/* 10-panel.js — kurum paneli (görev 14).

   Aday arayüzünden tamamen ayrı bir sayfa: farklı izleyici, farklı görsel
   register, farklı kimlik. Adayın tarayıcısına bu kodun tek satırı inmez.

   Panel "işe alınmalı" demez ve diyemez — kurum raporunun kuralı burada da
   geçerli. Ekranda hiçbir yerde sıralama puanı, uygunluk yüzdesi ya da
   tavsiye yoktur; yalnız ölçüm, ölçümün kalitesi ve sınırları. */

var P = {
  durum: { kullanici: null, havuzSayisi: 0 },
  liste: null,
  rapor: null,
  secenekler: null,
  kisaListe: [],
  secili: {},          // adayId -> true (karşılaştırma seçimi)
  filtre: {},
  karsilastirma: null,
  pozisyonlar: [],
  taslak: null,        // düzenlenen pozisyon profili
  oneri: null,         // sıralama sonucu
  gorunum: 'havuz',    // havuz | kisaliste | pozisyon
  not: '',
  sayfa: 1,
  adet: 25
};

var DIMS = ['H', 'E', 'X', 'A', 'C', 'O'];
var DIM_AD = { H: 'Dürüstlük', E: 'Duyarlılık', X: 'Dışadönüklük',
               A: 'Uyumluluk', C: 'Özdisiplin', O: 'Açıklık' };

/* ---------- küçük yardımcılar ---------- */
function el(tag, attrs, kids) {
  var n = document.createElement(tag);
  if (attrs) for (var k in attrs) {
    if (k === 'class') n.className = attrs[k];
    else if (k === 'text') n.textContent = attrs[k];
    else if (k === 'html') n.innerHTML = attrs[k];
    else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
    else if (attrs[k] !== null && attrs[k] !== undefined) n.setAttribute(k, attrs[k]);
  }
  if (kids) [].concat(kids).forEach(function (c) { if (c) n.appendChild(c); });
  return n;
}

function istek(yol, govde, yontem) {
  return fetch(yol, {
    method: yontem || (govde ? 'POST' : 'GET'),
    headers: govde ? { 'content-type': 'application/json' } : {},
    body: govde ? JSON.stringify(govde) : undefined,
    credentials: 'same-origin'
  }).then(function (c) {
    return c.json().catch(function () { return null; })
      .then(function (v) { return { durum: c.status, veri: v }; });
  });
}

var EGITIM = { hs: 'Lise', assoc: 'Önlisans', ba: 'Lisans', ma: 'Yüksek lisans', phd: 'Doktora' };
var DURUM = { active: 'Aktif arıyor', open: 'Bakınıyor', no: 'Aramıyor' };
var ROL = {
  dev: 'Yazılım & Geliştirme', infra: 'Sistem & Altyapı', data: 'Veri & Analiz',
  product: 'Ürün & Proje', design: 'Tasarım & Yaratıcı', sales: 'Satış & İş Geliştirme',
  marketing: 'Pazarlama & İletişim', support: 'Müşteri İlişkileri', finance: 'Finans & Muhasebe',
  people: 'İnsan Kaynakları', ops: 'Operasyon & Tedarik', legal: 'Hukuk & Uyum',
  quality: 'Kalite & Süreç', training: 'Eğitim & Danışmanlık'
};
var rolAd = function (r) { return ROL[r] || r; };
var tarih = function (ms) {
  if (!ms) return '—';
  var d = new Date(ms);
  return d.getDate() + '.' + (d.getMonth() + 1) + '.' + d.getFullYear();
};

/* ---------- ekranlar ---------- */

function goster(node) {
  var app = document.getElementById('app');
  app.innerHTML = '';
  app.appendChild(ustBar());
  app.appendChild(node);
  window.scrollTo(0, 0);
}

function ustBar() {
  var sag = [];
  if (P.durum.kullanici) {
    sag.push(el('span', { class: 'muted small', text: P.durum.kullanici.kurumAdi + ' · ' + P.durum.kullanici.eposta }));
    sag.push(el('button', {
      class: 'btn ghost', type: 'button', text: 'Çıkış',
      onclick: function () { istek('/api/kurum/cikis', {}).then(function () { P.durum.kullanici = null; girisEkrani(); }); }
    }));
  }
  return el('div', { class: 'top' }, [
    el('div', { class: 'brand' }, [
      el('span', { text: 'GeniusHire' }),
      el('small', { text: 'Kurum Paneli' })
    ]),
    el('div', { class: 'row' }, sag)
  ]);
}

function girisEkrani() {
  var input = el('input', { type: 'email', id: 'eposta', autocomplete: 'email', placeholder: 'ad@kurum.com' });
  var notEl = el('p', { class: 'small muted', text: P.not });
  var kutu = el('div', { class: 'card' }, [
    el('h1', { text: 'Kurum paneline giriş' }),
    el('p', { class: 'muted', text: 'Şifre yok. E-posta adresini yaz, gelen bağlantıya tıkla.' }),
    el('label', { for: 'eposta', text: 'Kurum e-postan' }), input,
    el('button', {
      class: 'btn wide', type: 'button', text: 'Giriş bağlantısı gönder',
      style: 'margin-top:14px',
      onclick: function () {
        var v = (input.value || '').trim();
        if (!v) { P.not = 'E-posta adresi yaz.'; return girisEkrani(); }
        istek('/api/kurum/giris-iste', { eposta: v }).then(function (c) {
          P.not = 'Bağlantı gönderildi. Posta kutunu kontrol et.';
          P.bag = (c.veri && c.veri.bag) || null;
          girisEkrani();
        }).catch(function () { P.not = 'Bağlantı gönderilemedi.'; girisEkrani(); });
      }
    }),
    notEl
  ]);
  /* Lokal demoda e-posta gönderilmediği için bağlantı ekranda gösterilir.
     Gerçek ortamda sunucu bunu döndürmez. */
  if (P.bag) {
    kutu.appendChild(el('p', { class: 'small muted', text: 'Lokal demo — bağlantı:' }));
    kutu.appendChild(el('p', { class: 'small mono' }, [el('a', { href: P.bag, text: P.bag })]));
  }
  goster(kutu);
}

/* Filtreyi sorgu dizesine çevirir. Boş alanlar hiç gönderilmez ki
   "filtre yok" ile "boş filtre" karışmasın. */
function filtreSorgu() {
  var p = [];
  ['sehir', 'egitim', 'durum', 'rol'].forEach(function (k) {
    var v = P.filtre[k];
    if (v && v.length) p.push(k + '=' + encodeURIComponent(v.join(',')));
  });
  var b2 = P.filtre.boyut || {};
  var bant = Object.keys(b2).map(function (d) { return d + ':' + b2[d][0] + '-' + b2[d][1]; });
  if (bant.length) p.push('boyut=' + encodeURIComponent(bant.join(',')));
  return p.join('&');
}

function filtreSayisi() {
  var n = 0;
  ['sehir', 'egitim', 'durum', 'rol'].forEach(function (k) {
    if (P.filtre[k] && P.filtre[k].length) n += P.filtre[k].length;
  });
  n += Object.keys(P.filtre.boyut || {}).length;
  return n;
}

/* Çoklu seçim kutusu: bir alan içinde VEYA. */
function coklu(baslik, alan, secenekler, etiketle) {
  var kutu = el('div', {}, [el('label', { text: baslik })]);
  var sar = el('div', { class: 'row', style: 'gap:6px' });
  (secenekler || []).forEach(function (o) {
    var secili = (P.filtre[alan] || []).indexOf(o.deger) >= 0;
    sar.appendChild(el('button', {
      type: 'button',
      class: 'tag' + (secili ? '' : ' gri'),
      style: 'cursor:pointer;border:0;font:inherit;font-size:12px;font-weight:600',
      text: (etiketle ? etiketle(o.deger) : o.deger) + ' ' + o.adet,
      onclick: function () {
        var l = (P.filtre[alan] || []).slice();
        var i = l.indexOf(o.deger);
        if (i >= 0) l.splice(i, 1); else l.push(o.deger);
        if (l.length) P.filtre[alan] = l; else delete P.filtre[alan];
        P.sayfa = 1;
        listeYukle();
      }
    }));
  });
  kutu.appendChild(sar);
  return kutu;
}

/* Boyut bandı: kurum "özdisiplini yüksek" diye düşünür, üç bant yeter.
   Sürgü yerine bant, çünkü 63 ile 67 arasında ayrım yapmak ölçüm gürültüsünü
   karar gerekçesine çevirmek olurdu. */
var BANTLAR = [
  { ad: 'düşük', aralik: [0, 39] },
  { ad: 'orta', aralik: [40, 59] },
  { ad: 'yüksek', aralik: [60, 100] }
];

function boyutFiltresi() {
  var kutu = el('div', {}, [
    el('label', { text: 'Boyut bandı' }),
    el('p', { class: 'small muted', style: 'margin:-2px 0 8px',
      text: 'Bant seçmek eleme yapar. Ölçümün sınırlarını kurum raporunda görebilirsin.' })
  ]);
  DIMS.forEach(function (d) {
    var satir = el('div', { class: 'row', style: 'gap:6px;margin-bottom:5px' }, [
      el('span', { class: 'small muted', style: 'min-width:92px', text: DIM_AD[d] })
    ]);
    BANTLAR.forEach(function (b3) {
      var mevcut = (P.filtre.boyut || {})[d];
      var secili = mevcut && mevcut[0] === b3.aralik[0] && mevcut[1] === b3.aralik[1];
      satir.appendChild(el('button', {
        type: 'button',
        class: 'tag' + (secili ? '' : ' gri'),
        style: 'cursor:pointer;border:0;font:inherit;font-size:12px;font-weight:600',
        text: b3.ad,
        onclick: function () {
          P.filtre.boyut = P.filtre.boyut || {};
          if (secili) delete P.filtre.boyut[d];
          else P.filtre.boyut[d] = b3.aralik;
          if (!Object.keys(P.filtre.boyut).length) delete P.filtre.boyut;
          P.sayfa = 1;
          listeYukle();
        }
      }));
    });
    kutu.appendChild(satir);
  });
  return kutu;
}

function filtrePaneli() {
  var s2 = P.secenekler || {};
  var kart = el('div', { class: 'card' }, [
    el('div', { class: 'row spread' }, [
      el('h2', { text: 'Filtreler' }),
      filtreSayisi() ? el('button', {
        class: 'btn ghost', type: 'button', text: 'Filtreleri temizle',
        onclick: function () { P.filtre = {}; P.sayfa = 1; listeYukle(); }
      }) : null
    ]),
    coklu('Aradığı alan', 'rol', s2.rol, rolAd),
    coklu('Şehir', 'sehir', (s2.sehir || []).slice(0, 14)),
    coklu('Eğitim', 'egitim', s2.egitim, function (x) { return EGITIM[x] || x; }),
    coklu('Durum', 'durum', s2.durum, function (x) { return DURUM[x] || x; }),
    boyutFiltresi()
  ]);
  return kart;
}

/* ---------- seçim ve kısa liste ---------- */

function seciliIdler() {
  return Object.keys(P.secili).filter(function (k) { return P.secili[k]; });
}

function kisaListedeMi(adayId) {
  return P.kisaListe.some(function (a) { return a.adayId === adayId; });
}

function kisaListeDegistir(adayId, cikar) {
  return istek('/api/kurum/kisa-liste', { adayId: adayId, cikar: !!cikar })
    .then(function (c) {
      if (c.durum === 200) P.kisaListe = c.veri.adaylar;
      return c;
    });
}

function secimCubugu() {
  var n = seciliIdler().length;
  if (!n) return null;
  return el('div', { class: 'card', style: 'position:sticky;bottom:10px;z-index:5' }, [
    el('div', { class: 'row spread' }, [
      el('span', { class: 'small', text: n + ' aday seçili' }),
      el('div', { class: 'row' }, [
        el('button', {
          class: 'btn ghost', type: 'button', text: 'Seçimi bırak',
          onclick: function () { P.secili = {}; cizim(); }
        }),
        el('button', {
          class: 'btn ghost', type: 'button', text: 'Kısa listeye ekle',
          onclick: function () {
            var idler = seciliIdler();
            var sira = Promise.resolve();
            idler.forEach(function (id) { sira = sira.then(function () { return kisaListeDegistir(id, false); }); });
            sira.then(function () { P.secili = {}; cizim(); });
          }
        }),
        el('button', {
          class: 'btn', type: 'button',
          text: 'Karşılaştır',
          disabled: (n < 2 || n > 5) ? 'disabled' : null,
          onclick: function () { karsilastirAc(seciliIdler()); }
        })
      ])
    ]),
    (n < 2 || n > 5) ? el('p', { class: 'small muted', style: 'margin:8px 0 0',
      text: 'Karşılaştırma için 2–5 aday seç. Daha fazlası yan yana okunamaz hale gelir.' }) : null
  ]);
}

function karsilastirmaEkrani() {
  var k = P.karsilastirma;
  if (!k) return;

  var basliklar = [el('th', { text: 'Boyut' })];
  k.adaylar.forEach(function (a) {
    basliklar.push(el('th', {}, [
      el('div', { text: a.ad || '—' }),
      el('div', { class: 'small muted', style: 'font-weight:400;text-transform:none;letter-spacing:0',
        text: [a.sehir, DURUM[a.durum]].filter(Boolean).join(' · ') })
    ]));
  });

  var tbody = el('tbody');
  k.boyutlar.forEach(function (b) {
    var hucreler = [el('td', {}, [
      el('strong', { text: b.ad }),
      b.guvenilir ? null : el('div', { class: 'small muted',
        text: b.anlamliFark ? 'ölçüm zayıf — karşılaştırma güvenilir değil'
                            : 'aralarında anlamlı fark yok' })
    ])];
    k.adaylar.forEach(function (a) {
      var d = a.boyutlar[b.boyut];
      hucreler.push(el('td', {}, [
        el('div', { class: 'skor' }, [
          el('span', { class: 'bar' }, [el('i', { style: 'width:' + d.skor + '%' + (b.guvenilir ? '' : ';opacity:.45') })]),
          el('b', { text: String(d.skor) })
        ]),
        d.uyariSayisi ? el('div', { class: 'small muted', text: '⚠ ölçüm uyarısı' }) : null
      ]));
    });
    tbody.appendChild(el('tr', {}, hucreler));
  });

  goster(el('div', {}, [
    el('div', { class: 'card' }, [
      el('div', { class: 'row spread' }, [
        el('h1', { text: 'Karşılaştırma' }),
        el('button', {
          class: 'btn ghost', type: 'button', text: '← Havuza dön',
          onclick: function () { P.karsilastirma = null; cizim(); }
        })
      ]),
      el('p', { class: 'notice bilgi', text: k.not })
    ]),
    el('div', { class: 'card' }, [
      el('table', {}, [el('thead', {}, [el('tr', {}, basliklar)]), tbody]),
      el('p', { class: 'small muted', style: 'margin-top:12px',
        text: 'Soluk çubuk: o boyutta karşılaştırma güvenilir değil — ya fark ölçüm gürültüsünden küçük ya da adaylardan birinin ölçümü zayıf.' })
    ]),
    el('div', { class: 'card' }, [
      el('h2', { text: 'Adayların raporları' }),
      el('div', { class: 'row' }, k.adaylar.map(function (a) {
        return el('button', {
          class: 'btn ghost', type: 'button', text: a.ad,
          onclick: function () { P.karsilastirma = null; raporAc(a.adayId); }
        });
      }))
    ])
  ]));
}

function adayTablosu(adaylar, kisaListeGorunumu) {
  var tbody = el('tbody');
  adaylar.forEach(function (a) {
    var roller = el('td');
    (a.roller || []).slice(0, 2).forEach(function (r) {
      roller.appendChild(el('span', { class: 'tag', text: rolAd(r) }));
    });
    if ((a.roller || []).length > 2) {
      roller.appendChild(el('span', { class: 'tag gri', text: '+' + (a.roller.length - 2) }));
    }

    var kutu = el('input', { type: 'checkbox', style: 'width:auto;min-height:auto' });
    kutu.checked = !!P.secili[a.adayId];
    kutu.addEventListener('click', function (e) { e.stopPropagation(); });
    kutu.addEventListener('change', function () {
      P.secili[a.adayId] = kutu.checked;
      if (!kutu.checked) delete P.secili[a.adayId];
      cizim();
    });

    var ad = el('td', {}, [el('strong', { text: a.ad || '—' })]);
    if (a.ornek) ad.appendChild(el('span', { class: 'tag ornek', text: 'örnek', style: 'margin-left:6px' }));

    var listede = kisaListedeMi(a.adayId);
    var kisaBtn = el('button', {
      class: 'btn ghost', type: 'button',
      style: 'padding:5px 10px;min-height:auto;font-size:12px',
      text: listede ? 'Listeden çıkar' : 'Kısa listeye',
      onclick: function (e) {
        e.stopPropagation();
        kisaListeDegistir(a.adayId, listede).then(cizim);
      }
    });

    tbody.appendChild(el('tr', { onclick: function () { raporAc(a.adayId); } }, [
      el('td', {}, [kutu]),
      ad,
      el('td', { class: 'muted', text: a.sehir || '—' }),
      el('td', { class: 'muted', text: EGITIM[a.egitim] || '—' }),
      el('td', { class: 'muted', text: DURUM[a.durum] || '—' }),
      roller,
      el('td', {}, [kisaBtn])
    ]));
  });

  return el('table', {}, [
    el('thead', {}, [el('tr', {}, [
      el('th', { text: '' }), el('th', { text: 'Aday' }), el('th', { text: 'Şehir' }),
      el('th', { text: 'Eğitim' }), el('th', { text: 'Durum' }),
      el('th', { text: 'Aradığı alan' }), el('th', { text: kisaListeGorunumu ? '' : 'Kısa liste' })
    ])]),
    tbody
  ]);
}

function sekmeler() {
  var yap = function (ad, anahtar, sayi) {
    return el('button', {
      class: 'btn' + (P.gorunum === anahtar ? '' : ' ghost'), type: 'button',
      text: ad + (sayi !== null && sayi !== undefined ? ' (' + sayi + ')' : ''),
      onclick: function () { P.gorunum = anahtar; P.karsilastirma = null; cizim(); }
    });
  };
  return el('div', { class: 'row', style: 'margin-bottom:14px' }, [
    yap('Havuz', 'havuz', P.liste ? P.liste.toplam : null),
    yap('Kısa liste', 'kisaliste', P.kisaListe.length),
    yap('Pozisyonlar', 'pozisyon', P.pozisyonlar.length)
  ]);
}

function listeEkrani() {
  var l = P.liste;
  if (!l) return goster(el('div', { class: 'card' }, [el('p', { class: 'muted', text: 'Yükleniyor…' })]));

  var sonSayfa = Math.max(1, Math.ceil(l.toplam / l.adet));
  var sayfalama = el('div', { class: 'sayfalama' }, [
    el('button', {
      class: 'btn ghost', type: 'button', text: '← Önceki',
      disabled: l.sayfa <= 1 ? 'disabled' : null,
      onclick: function () { if (l.sayfa > 1) { P.sayfa = l.sayfa - 1; listeYukle(); } }
    }),
    el('span', { class: 'muted small', text: 'Sayfa ' + l.sayfa + ' / ' + sonSayfa }),
    el('button', {
      class: 'btn ghost', type: 'button', text: 'Sonraki →',
      disabled: l.sayfa >= sonSayfa ? 'disabled' : null,
      onclick: function () { if (l.sayfa < sonSayfa) { P.sayfa = l.sayfa + 1; listeYukle(); } }
    })
  ]);

  var filtreli = filtreSayisi() > 0;
  var baslikKart = el('div', { class: 'card' }, [
    el('h1', { text: 'Havuz' }),
    el('p', { class: 'muted', text: filtreli
      ? l.toplam + ' aday eşleşti · havuzda toplam ' + l.havuzToplami
      : l.toplam + ' aday listeleniyor' }),
    el('p', { class: 'notice bilgi',
      text: 'Havuzda yalnızca havuz rızası vermiş, e-postası doğrulanmış ve geçerli bir ölçümü olan adaylar görünür. Satıra tıklayınca kurum raporu açılır.' })
  ]);
  if (filtreli && l.toplam === 0) {
    baslikKart.appendChild(el('p', { class: 'notice',
      text: 'Bu filtrelerle eşleşen aday yok. Bantları gevşetmeyi dene — dar bant, ölçüm gürültüsünü eleme ölçütüne çevirebilir.' }));
  }

  goster(el('div', {}, [
    sekmeler(),
    baslikKart,
    filtrePaneli(),
    el('div', { class: 'card' }, [adayTablosu(l.adaylar, false), sayfalama]),
    secimCubugu()
  ]));
}

function kisaListeEkrani() {
  var kutu = P.kisaListe.length
    ? el('div', { class: 'card' }, [adayTablosu(P.kisaListe, true)])
    : el('div', { class: 'card' }, [
        el('p', { class: 'muted', text: 'Kısa liste boş. Havuzdan aday ekleyerek başla.' })
      ]);

  goster(el('div', {}, [
    sekmeler(),
    el('div', { class: 'card' }, [
      el('h1', { text: 'Kısa liste' }),
      el('p', { class: 'muted', text: P.kisaListe.length + ' aday · kurumun tamamıyla paylaşılır' }),
      el('p', { class: 'notice bilgi',
        text: 'Kısa liste kuruma aittir, kişiye değil: aynı pozisyona bakan meslektaşın da görür. Rızasını geri çeken aday listeden görünmez olur.' })
    ]),
    kutu,
    secimCubugu()
  ]));
}

function raporEkrani() {
  var r = P.rapor;
  if (!r) return;

  var listede = kisaListedeMi(r.aday.id);
  var geri = el('div', { class: 'row' }, [
    el('button', {
      class: 'btn ghost', type: 'button',
      text: listede ? 'Kısa listeden çıkar' : 'Kısa listeye ekle',
      onclick: function () { kisaListeDegistir(r.aday.id, listede).then(raporEkrani); }
    }),
    el('button', {
      class: 'btn ghost', type: 'button', text: '← Geri',
      onclick: function () { P.rapor = null; cizim(); }
    })
  ]);

  /* --- kimlik --- */
  var etiketler = el('div', {});
  (r.aday.roller || []).forEach(function (x) { etiketler.appendChild(el('span', { class: 'tag', text: rolAd(x) })); });
  (r.aday.sektorler || []).forEach(function (x) { etiketler.appendChild(el('span', { class: 'tag gri', text: x })); });

  var baslik = el('div', { class: 'card' }, [
    el('div', { class: 'row spread' }, [
      el('div', {}, [
        el('h1', { text: r.aday.ad || 'Aday' }),
        el('p', { class: 'muted' }, [
          el('span', { text: [r.aday.sehir, EGITIM[r.aday.egitim], DURUM[r.aday.durum]].filter(Boolean).join(' · ') })
        ])
      ]),
      geri
    ]),
    etiketler,
    el('p', {
      class: 'small muted',
      text: 'Ölçüm tarihi ' + tarih(r.oturum.tarih) + ' · motor ' + r.oturum.motorSurumu +
            ' · doğrulama kodu ' + (r.oturum.dogrulamaKodu || '—') +
            (r.oturum.oturumSayisi > 1 ? ' · ' + r.oturum.oturumSayisi + ' oturum' : '')
    })
  ]);
  if (r.ornek) {
    baslik.appendChild(el('p', { class: 'notice', text: 'Bu kayıt ÖRNEK veridir. Gerçek bir kişiye ait değildir.' }));
  }

  /* --- ölçüm kalitesi: raporun başında, sonunda değil --- */
  var k = r.olcumKalitesi;
  var kalite = el('div', { class: 'card' }, [el('h2', { text: 'Ölçümün kalitesi' })]);
  if (k.dusukGuvenBoyutlari.length) {
    kalite.appendChild(el('p', {
      class: 'notice',
      text: 'Düşük güvenle ölçülen boyut(lar): ' + k.dusukGuvenBoyutlari.join(', ') +
            '. Beklenen ölçümlerin bir kısmı oluşmadı.'
    }));
  }
  if (k.dusukTutarlilikBoyutlari.length) {
    kalite.appendChild(el('p', {
      class: 'notice',
      text: 'Kaynakları ayrışan boyut(lar): ' + k.dusukTutarlilikBoyutlari.join(', ') +
            '. Bu boyutu ölçen farklı oyunlar birbirinden farklı şeyler söyledi; tek başına ağırlık verilmemeli.'
    }));
  }
  if (!k.dusukGuvenBoyutlari.length && !k.dusukTutarlilikBoyutlari.length) {
    kalite.appendChild(el('p', { class: 'small', text: 'Bu oturumda düşük güvenli ya da kaynakları ayrışan boyut yok.' }));
  }
  kalite.appendChild(el('p', {
    class: 'small muted',
    text: 'Ortalama güven ' + r.olcumKalitesi.ortalamaGuven +
          ' · oluşmayan ölçüm ' + k.olusmayanOlcumSayisi + '/' + k.toplamOlcum
  }));

  /* --- boyutlar --- */
  var grid = el('div', { class: 'grid iki' });
  r.boyutlar.forEach(function (b) {
    var kutu = el('div', { class: 'dim' }, [
      el('div', { class: 'ust' }, [
        el('h4', { text: b.ad }),
        el('div', { class: 'skor' }, [
          el('span', { class: 'bar' }, [el('i', { style: 'width:' + b.skor + '%' })]),
          el('b', { text: String(b.skor) })
        ])
      ]),
      el('p', { class: 'small muted', style: 'margin-top:8px', text: b.olcer }),
      el('p', { class: 'small', text: b.okuma }),
      el('p', { class: 'small muted', text: 'Bedeli: ' + b.bedel })
    ]);
    if (b.havuzKonumu) {
      kutu.appendChild(el('p', {
        class: 'small muted',
        text: 'Bu havuzdaki ' + b.havuzKonumu.n + ' adayın %' + b.havuzKonumu.pay + '’inden yüksek. (Genel nüfus yüzdeliği değildir.)'
      }));
    }
    kutu.appendChild(el('div', { class: 'kalite' }, [
      el('span', { text: 'güven ' + (b.guven === null ? '—' : b.guven.toFixed(2)) }),
      el('span', { text: 'tutarlılık ' + (b.tutarlilik === null ? 'ölçülemedi' : b.tutarlilik.toFixed(2)) }),
      el('span', { text: (b.kaynakSayisi || 0) + ' oyundan' })
    ]));
    b.uyarilar.forEach(function (u) {
      kutu.appendChild(el('p', { class: 'notice', style: 'margin-top:8px', text: u.metin }));
    });
    grid.appendChild(kutu);
  });

  var boyutKart = el('div', { class: 'card' }, [
    el('h2', { text: 'Ölçüm' }),
    el('p', { class: 'small muted', text: 'Sayılar 0–100 arası bir KONUMDUR, popülasyon yüzdeliği değildir.' }),
    grid
  ]);

  /* --- savunulabilirlik --- */
  var s = r.savunulabilirlik;
  var liste = function (baslik, dizi) {
    var d = el('div', {}, [el('h3', { text: baslik })]);
    dizi.forEach(function (x) { d.appendChild(el('p', { class: 'small', text: '· ' + x })); });
    return d;
  };
  var savun = el('div', { class: 'card' }, [
    el('h2', { text: 'Savunulabilirlik' }),
    el('p', { class: 'notice', text: 'Bu rapor bir karar değil, bir girdidir. Eşik koymak ve karar vermek kurumun işidir.' }),
    liste('Bu ne değildir', s.neDegil),
    liste('Nasıl ölçüldü', s.nasilOlculdu),
    liste('Bilinen sınırlar', s.bilinenSinirlar)
  ]);

  goster(el('div', {}, [baslik, kalite, boyutKart, savun]));
}

/* ---------- akış ---------- */

/* ── POZİSYON PROFİLİ VE ÖNERİ SIRALAMASI (görev 17) ─────────────────────────
   Panelin en riskli ekranı burasıdır: sıralı bir liste, ne yazarsak yazalım,
   bir tavsiye gibi okunmaya meyleder. Üç şey bu yüzden ekranda ZORUNLU:
   her adayın yanında gerekçe, kademe başlıkları (eşitleri eşit göstermek) ve
   listenin başında "bu bir karar değildir" cümlesi. */

var YON_AD = { yuksek: 'yüksek', dusuk: 'düşük' };

function bosTaslak() {
  return { id: null, ad: '', rol: '', filtre: {}, tercihler: [{ boyut: 'C', yon: 'yuksek', agirlik: 2 }] };
}

function tercihSatiri(t, i) {
  var boyutSec = el('select', {
    onchange: function () { t.boyut = this.value; pozisyonEkrani(); }
  }, DIMS.map(function (d) {
    return el('option', { value: d, text: DIM_AD[d], selected: t.boyut === d ? 'selected' : null });
  }));

  var yonSec = el('select', {
    onchange: function () { t.yon = this.value; pozisyonEkrani(); }
  }, ['yuksek', 'dusuk'].map(function (y) {
    return el('option', { value: y, text: YON_AD[y], selected: t.yon === y ? 'selected' : null });
  }));

  var agirlikSec = el('select', {
    onchange: function () { t.agirlik = Number(this.value); pozisyonEkrani(); }
  }, [1, 2, 3].map(function (a) {
    return el('option', { value: a, text: ['az', 'orta', 'çok'][a - 1] + ' önemli',
      selected: Number(t.agirlik) === a ? 'selected' : null });
  }));

  return el('div', { class: 'row', style: 'gap:8px;align-items:center;margin-bottom:8px' }, [
    boyutSec, yonSec, agirlikSec,
    el('button', {
      class: 'btn ghost', type: 'button', text: 'Kaldır',
      disabled: P.taslak.tercihler.length <= 1 ? 'disabled' : null,
      onclick: function () { P.taslak.tercihler.splice(i, 1); pozisyonEkrani(); }
    })
  ]);
}

function pozisyonFormu() {
  if (!P.taslak) P.taslak = bosTaslak();
  var t = P.taslak;

  var adGirdi = el('input', { type: 'text', value: t.ad, placeholder: 'ör. Kalite Mühendisi',
    oninput: function () { t.ad = this.value; } });

  var roller = (P.secenekler && P.secenekler.rol) || [];
  var rolSec = el('select', { onchange: function () { t.rol = this.value; } }, [
    el('option', { value: '', text: 'Rol ailesi farketmez' })
  ].concat(roller.map(function (r) {
    return el('option', { value: r.deger, text: rolAd(r.deger) + ' (' + r.adet + ')',
      selected: t.rol === r.deger ? 'selected' : null });
  })));

  var tercihKutu = el('div', {});
  t.tercihler.forEach(function (x, i) { tercihKutu.appendChild(tercihSatiri(x, i)); });

  return el('div', { class: 'card' }, [
    el('h2', { text: t.id ? 'Pozisyonu düzenle' : 'Yeni pozisyon' }),
    el('label', { text: 'Pozisyon adı' }), adGirdi,
    el('label', { text: 'Rol ailesi (filtre)' }), rolSec,
    el('p', { class: 'small muted',
      text: 'Rol bir filtredir, puan değildir: aranan rolü belirtmeyen aday listeye hiç girmez, ama rol eşleşmesi kimseye puan kazandırmaz.' }),

    el('label', { text: 'Bu rolde önemli olan davranışlar' }),
    tercihKutu,
    el('button', {
      class: 'btn ghost', type: 'button', text: '+ Boyut ekle',
      disabled: t.tercihler.length >= 4 ? 'disabled' : null,
      onclick: function () {
        var kullanilan = t.tercihler.map(function (x) { return x.boyut; });
        var bos = DIMS.filter(function (d) { return kullanilan.indexOf(d) < 0; })[0];
        if (bos) { t.tercihler.push({ boyut: bos, yon: 'yuksek', agirlik: 2 }); pozisyonEkrani(); }
      }
    }),
    el('p', { class: 'small muted',
      text: 'En fazla dört boyut. Altı boyutun hepsine ağırlık vermek bir toplam puan üretmek olurdu; bu ürün toplam puan üretmez. Dört sınırı "bu rolde gerçekten hangi üç şey önemli" sorusunu sormaya zorlar.' }),

    el('div', { class: 'row', style: 'margin-top:14px' }, [
      el('button', {
        class: 'btn', type: 'button', text: 'Sırala',
        onclick: function () { oneriAc({ ad: t.ad, rol: t.rol || null, filtre: t.filtre, tercihler: t.tercihler }); }
      }),
      el('button', {
        class: 'btn ghost', type: 'button', text: t.id ? 'Değişikliği kaydet' : 'Profili kaydet',
        onclick: function () { pozisyonKaydet(); }
      }),
      t.id ? el('button', {
        class: 'btn ghost', type: 'button', text: 'Yeni',
        onclick: function () { P.taslak = bosTaslak(); pozisyonEkrani(); }
      }) : null
    ]),
    P.not ? el('p', { class: 'notice', text: P.not }) : null
  ]);
}

function pozisyonEkrani() {
  var liste = P.pozisyonlar.length
    ? el('div', { class: 'card' }, [
        el('h2', { text: 'Kayıtlı pozisyonlar' }),
        el('p', { class: 'small muted', text: 'Profil kuruma aittir; aynı pozisyona bakan meslektaşın da aynı tanımı görür.' })
      ].concat(P.pozisyonlar.map(function (p) {
        return el('div', { class: 'row spread', style: 'padding:8px 0;border-top:1px solid var(--line)' }, [
          el('div', {}, [
            el('div', { text: p.ad }),
            el('div', { class: 'small muted', text:
              (p.rol ? rolAd(p.rol) + ' · ' : '') +
              p.tercihler.map(function (x) { return DIM_AD[x.boyut] + ' ' + YON_AD[x.yon]; }).join(', ') })
          ]),
          el('div', { class: 'row' }, [
            el('button', { class: 'btn', type: 'button', text: 'Sırala',
              onclick: function () { oneriAc({ pozisyonId: p.id }); } }),
            el('button', { class: 'btn ghost', type: 'button', text: 'Düzenle',
              onclick: function () {
                P.taslak = { id: p.id, ad: p.ad, rol: p.rol || '', filtre: p.filtre || {},
                             tercihler: p.tercihler.map(function (x) { return { boyut: x.boyut, yon: x.yon, agirlik: x.agirlik }; }) };
                P.not = ''; pozisyonEkrani();
              } }),
            el('button', { class: 'btn ghost', type: 'button', text: 'Sil',
              onclick: function () {
                istek('/api/kurum/pozisyon', { id: p.id, sil: true }).then(function (c) {
                  if (c.durum === 200) P.pozisyonlar = c.veri.pozisyonlar;
                  if (P.taslak && P.taslak.id === p.id) P.taslak = bosTaslak();
                  pozisyonEkrani();
                });
              } })
          ])
        ]);
      })))
    : null;

  goster(el('div', {}, [
    sekmeler(),
    el('div', { class: 'card' }, [
      el('h1', { text: 'Pozisyonlar' }),
      el('p', { class: 'muted', text: 'Bir rolde neyin önemli olduğunu tanımla; havuz o tanıma göre okunma sırasına dizilsin.' }),
      el('p', { class: 'notice bilgi',
        text: 'Sıralama bir karar değildir. Sistem "işe alınmalı" demez ve diyemez; yalnız senin yazdığın tercihe göre havuzu okuma sırasına koyar. Deneyim, teknik yeterlilik ve mülakat bu sıraya girmez.' })
    ]),
    liste,
    pozisyonFormu()
  ]));
}

function pozisyonKaydet() {
  var t = P.taslak;
  if (!t.ad || !t.ad.trim()) { P.not = 'Pozisyona bir ad ver.'; return pozisyonEkrani(); }
  istek('/api/kurum/pozisyon', {
    id: t.id || undefined, ad: t.ad, rol: t.rol || undefined,
    filtre: t.filtre, tercihler: t.tercihler
  }).then(function (c) {
    if (c.durum !== 200) {
      P.not = (c.veri && c.veri.error && c.veri.error.mesaj) || 'Pozisyon kaydedilemedi.';
      return pozisyonEkrani();
    }
    P.pozisyonlar = c.veri.pozisyonlar;
    P.taslak = { id: c.veri.pozisyon.id, ad: c.veri.pozisyon.ad, rol: c.veri.pozisyon.rol || '',
                 filtre: c.veri.pozisyon.filtre || {}, tercihler: c.veri.pozisyon.tercihler };
    P.not = 'Kaydedildi.';
    pozisyonEkrani();
  });
}

function oneriAc(govde) {
  istek('/api/kurum/oneri', govde).then(function (c) {
    if (c.durum !== 200) {
      P.not = (c.veri && c.veri.error && c.veri.error.mesaj) || 'Sıralama üretilemedi.';
      return pozisyonEkrani();
    }
    P.not = '';
    P.oneri = c.veri;
    oneriEkrani();
  });
}

/* Bir adayın gerekçe rozetleri. Sayının YANINDA durur, ayrı bir sekmede değil:
   gerekçeyi tıklama arkasına saklamak, sıralamayı gerekçesiz göstermektir. */
function gerekceRozetleri(a) {
  var kutu = el('div', { style: 'margin-top:4px' });
  (a.gerekce || []).forEach(function (g) {
    kutu.appendChild(el('span', {
      class: 'tag' + (g.zayif ? '' : ' gri'),
      title: g.metin,
      text: DIM_AD[g.boyut] + ' ' + YON_AD[g.yon] + ' · ' + g.skor + (g.zayif ? ' ⚠' : '')
    }));
  });
  return kutu;
}

function oneriEkrani() {
  var o = P.oneri;
  if (!o) return;

  var govde = el('tbody', {});
  var sonKademe = null;

  o.adaylar.forEach(function (a) {
    if (a.kademe !== sonKademe) {
      sonKademe = a.kademe;
      var k = o.kademeler[a.kademe - 1];
      var satir = el('tr', {}, [el('td', { colspan: 4 }, [
        el('div', { class: 'small', style: 'font-weight:600;padding-top:6px',
          text: a.kademe + '. kademe · ' + k.adaylar.length + ' aday · uyum ' +
                (k.enYuksek === k.enDusuk ? k.enYuksek : k.enDusuk + '–' + k.enYuksek) })
      ])]);
      govde.appendChild(satir);
    }

    govde.appendChild(el('tr', { class: 'tiklanir', onclick: function () { raporAc(a.adayId); } }, [
      el('td', {}, [
        el('div', { text: a.ad || '—' }),
        el('div', { class: 'small muted', text: [a.sehir, DURUM[a.durum]].filter(Boolean).join(' · ') })
      ]),
      el('td', {}, [
        el('div', { style: 'font-weight:600', text: String(a.uyum) }),
        a.guvenilir ? null : el('div', { class: 'small muted', text: 'ölçüm zayıf' })
      ]),
      el('td', {}, [gerekceRozetleri(a)]),
      el('td', {}, [(a.roller || []).length
        ? el('span', { class: 'tag gri', text: rolAd(a.roller[0]) }) : null])
    ]));
  });

  var tablo = el('table', { class: 'tablo' }, [
    el('thead', {}, [el('tr', {}, [
      el('th', { text: 'Aday' }), el('th', { text: 'Uyum' }),
      el('th', { text: 'Neden bu sırada' }), el('th', { text: 'Aradığı alan' })
    ])]),
    govde
  ]);

  var kutular = [
    sekmeler(),
    el('div', { class: 'card' }, [
      el('div', { class: 'row spread' }, [
        el('div', {}, [
          el('h1', { text: o.pozisyon.ad || 'Sıralama' }),
          el('p', { class: 'muted', text: o.toplam + ' aday sıralandı · havuzda toplam ' + o.havuzToplami +
            ' · ' + o.kademeSayisi + ' kademe' })
        ]),
        el('button', { class: 'btn ghost', type: 'button', text: '← Geri',
          onclick: function () { P.oneri = null; P.gorunum = 'pozisyon'; cizim(); } })
      ]),
      el('p', { class: 'notice', text: o.not }),
      el('p', { class: 'small muted', text: 'Tercihler: ' + o.pozisyon.tercihler.map(function (t) {
        return DIM_AD[t.boyut] + ' ' + YON_AD[t.yon] + ' (' + ['az', 'orta', 'çok'][t.agirlik - 1] + ')';
      }).join(' · ') })
    ]),
    el('div', { class: 'card' }, [tablo])
  ];

  if (o.olculemeyenler && o.olculemeyenler.length) {
    kutular.push(el('div', { class: 'card' }, [
      el('h2', { text: 'Sıralanamayan adaylar (' + o.olculemeyenler.length + ')' }),
      el('p', { class: 'small muted',
        text: 'Bu adaylarda aradığın boyutların hiçbiri ölçülemedi. Sıradan düşürülmediler, ayrı gösteriliyorlar: sessizce elemek, senin görmediğin bir eleme yapmak olurdu — üstelik bizim ölçemediğimiz için.' })
    ].concat(o.olculemeyenler.map(function (a) {
      return el('div', { class: 'row spread tiklanir', style: 'padding:6px 0',
        onclick: function () { raporAc(a.adayId); } }, [
        el('span', { text: a.ad || '—' }),
        el('span', { class: 'small muted', text: [a.sehir, DURUM[a.durum]].filter(Boolean).join(' · ') })
      ]);
    }))));
  }

  if (o.sinirDayandi) {
    kutular.push(el('div', { class: 'card' }, [
      el('p', { class: 'notice', text: 'Havuz sıralama sınırına dayandı: yalnız ilk grup değerlendirildi. Filtre ekleyerek daralt.' })
    ]));
  }

  goster(el('div', {}, kutular));
}

function cizim() {
  if (P.karsilastirma) return karsilastirmaEkrani();
  if (P.rapor) return raporEkrani();
  if (P.oneri) return oneriEkrani();
  if (P.gorunum === 'kisaliste') return kisaListeEkrani();
  if (P.gorunum === 'pozisyon') return pozisyonEkrani();
  return listeEkrani();
}

function listeYukle() {
  var sorgu = filtreSorgu();
  return istek('/api/kurum/adaylar?sayfa=' + P.sayfa + '&adet=' + P.adet + (sorgu ? '&' + sorgu : ''))
    .then(function (c2) {
      if (c2.durum === 401) { P.durum.kullanici = null; return girisEkrani(); }
      P.liste = c2.veri;
      cizim();
    });
}

function yardimciYukle() {
  return Promise.all([
    istek('/api/kurum/secenekler').then(function (c2) { if (c2.durum === 200) P.secenekler = c2.veri; }),
    istek('/api/kurum/kisa-liste').then(function (c2) { if (c2.durum === 200) P.kisaListe = c2.veri.adaylar; }),
    istek('/api/kurum/pozisyonlar').then(function (c2) { if (c2.durum === 200) P.pozisyonlar = c2.veri.pozisyonlar; })
  ]);
}

function karsilastirAc(idler) {
  istek('/api/kurum/karsilastir?ids=' + idler.join(',')).then(function (c2) {
    if (c2.durum !== 200) { P.not = 'Karşılaştırma açılamadı.'; return cizim(); }
    P.karsilastirma = c2.veri;
    karsilastirmaEkrani();
  });
}

function raporAc(adayId) {
  istek('/api/kurum/aday/' + adayId).then(function (c2) {
    if (c2.durum === 401) { P.durum.kullanici = null; return girisEkrani(); }
    if (c2.durum !== 200) { P.not = 'Rapor açılamadı.'; return cizim(); }
    P.rapor = c2.veri.rapor;
    raporEkrani();
  });
}

/* Adres çubuğundaki #giris=… anahtarını tüketir ve URL'de bırakmaz:
   tarayıcı geçmişinde ya da ekran görüntüsünde durmasın.
   Anahtar yoksa null döner. */
function anahtariTuket() {
  var m = /[#&]giris=([^&]+)/.exec(location.hash || '');
  if (!m) return null;
  var anahtar = decodeURIComponent(m[1]);
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
  return istek('/api/kurum/giris', { anahtar: anahtar }).then(function (c) {
    if (c.durum !== 200) { P.not = 'Bağlantı geçersiz ya da süresi dolmuş. Yenisini iste.'; return girisEkrani(); }
    P.not = '';
    P.bag = null;
    P.durum.kullanici = c.veri.kullanici;
    return yardimciYukle().then(listeYukle);
  });
}

/* AÇILIŞTA BAKMAK YETMEZ. Kullanıcı zaten panel.html'deyken giriş
   bağlantısına tıklarsa tarayıcı sayfayı YENİDEN YÜKLEMEZ — yalnız adresin
   # kısmını değiştirir. Açılış kodu bir daha çalışmadığı için ekranda hiçbir
   şey olmaz ve kullanıcı haklı olarak "bozuk" der. Lokal demoda bağlantı
   ekranda gösterildiği için bu yol istisna değil, OLAĞAN yol. */
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('hashchange', function () { anahtariTuket(); });
}

function baslat() {
  var bag = anahtariTuket();
  if (bag) return bag;

  istek('/api/kurum/ben').then(function (c) {
    if (c.veri && c.veri.girisli) {
      P.durum.kullanici = c.veri.kullanici;
      P.durum.havuzSayisi = c.veri.havuzSayisi;
      yardimciYukle().then(listeYukle);
    } else girisEkrani();
  }).catch(girisEkrani);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', baslat);
else baslat();
