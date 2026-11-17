/* 95-app.js — ekran akışı.
   Akış: karşılama (yalnızca e-posta) -> rıza -> harita -> altı oyun
         -> kısa form (isim, şehir, eğitim, rol, sektör, durum, telefon, yaş)
         -> rapor.
   İki aşamalı kayıt: D2 kararı. */

GH.CFG.aydinlatmaSurumu = '2026-11-beta-1';
GH.CFG.rizaSurumu = '2026-11-beta-1';

GH.App = {
  profile: { email: '', pool: false, research: false, name: '', city: '', edu: '', roles: [], sectors: [], status: '', phone: '', age: '' },
  report: null,
  dikkat: null,
  girisNotu: '',

  EDU: [['hs', 'edu.hs'], ['assoc', 'edu.assoc'], ['ba', 'edu.ba'], ['ma', 'edu.ma'], ['phd', 'edu.phd']],
  STATUS: [['active', 'status.active'], ['open', 'status.open'], ['no', 'status.no']],
  AGE: [['u25', 'age.u25'], ['2534', 'age.2534'], ['3544', 'age.3544'], ['4554', 'age.4554'], ['55p', 'age.55p']],
  SECTORS: [
    ['bank', 'Bankacılık & Finans', 'Banking & Finance'],
    ['tech', 'Bilişim & Teknoloji', 'IT & Technology'],
    ['retail', 'Perakende & E-ticaret', 'Retail & E-commerce'],
    ['mfg', 'Üretim & Sanayi', 'Manufacturing & Industry'],
    ['health', 'Sağlık', 'Healthcare'],
    ['edu', 'Eğitim', 'Education'],
    ['logi', 'Lojistik & Ulaştırma', 'Logistics & Transport'],
    ['constr', 'İnşaat & Gayrimenkul', 'Construction & Real Estate'],
    ['tour', 'Turizm & Hizmet', 'Tourism & Services'],
    ['media', 'Medya & Eğlence', 'Media & Entertainment'],
    ['energy', 'Enerji', 'Energy'],
    ['public', 'Kamu & STK', 'Public & NGO'],
    ['consult', 'Danışmanlık', 'Consulting'],
    ['other', 'Diğer', 'Other']
  ],

  emailOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim()); },
  normEmail(v) { return String(v || '').trim().toLowerCase(); },
  normPhone(v) {
    let d = String(v || '').replace(/[^\d]/g, '');
    if (!d) return '';
    if (d.slice(0, 2) === '90') d = d.slice(2);
    if (d[0] === '0') d = d.slice(1);
    return d ? '+90' + d : '';
  },

  topbar() {
    const self = this;
    return GH.el('div', { class: 'topbar' }, [
      GH.el('div', { class: 'brand', html: GH.hexSvg(20) + '<span>' + GH.t('brand') + '</span>' }),
      GH.el('button', {
        class: 'btn ghost', type: 'button', text: GH.t('lang.toggle'),
        onclick() {
          GH.I18N.set(GH.I18N.lang === 'tr' ? 'en' : 'tr');
          GH.Screens.go(GH.Screens.current);
        }
      }),
      GH.el('button', {
        class: 'btn ghost', type: 'button', text: GH.t('privacy.manage'),
        onclick() { GH.Screens.go('tercihler'); }
      })
    ]);
  },

  start() {
    const self = this;
    const saved = GH.Store.get('lang', null);
    if (saved) GH.I18N.set(saved);
    GH.Session.reset();
    this.define();

    /* Kuyruk her durumda ayağa kalkar: önceki oturumdan kalan gönderilmemiş
       kayıtlar varsa sunucu geldiğinde kendiliğinden gider. */
    GH.API.baslat();
    GH.API.dinle(function () {
      /* Kod ya da giriş durumu değiştiyse açık ekranı tazele. */
      if (GH.Screens.current === 'report' || GH.Screens.current === 'giris') {
        GH.Screens.go(GH.Screens.current);
      }
    });

    /* Adresteki #giris=… anahtarı varsa tüketilir ve geçmiş rapora geçilir. */
    this.baglantiDene();

    /* AÇILIŞTA BAKMAK YETMEZ. Kullanıcı zaten bu sayfadayken bağlantıya
       tıklarsa tarayıcı sayfayı YENİDEN YÜKLEMEZ, yalnız adresin # kısmını
       değiştirir — açılış kodu bir daha çalışmaz ve "tıkladım, hiçbir şey
       olmuyor" olur. Lokal demoda bağlantı ekranda gösterildiği için bu
       istisna değil, olağan yol. */
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('hashchange', function () { self.baglantiDene(); });
    }
    GH.Screens.go('welcome');
  },

  /* Adresteki giriş anahtarını tüketir. Hem açılışta hem `hashchange`te
     çağrılır; anahtar yoksa sessizce hiçbir şey yapmaz. */
  baglantiDene() {
    const self = this;
    const bag = GH.API.baglantiyiIsle();
    if (bag && bag.then) {
      bag.then(function (c) {
        if (c && c.durum === 200) { self.girisNotu = GH.t('giris.basarili'); GH.Screens.go('giris'); }
        else if (c) { self.girisNotu = GH.t('giris.hata'); GH.Screens.go('giris'); }
      }).catch(function () {});
    }
  },

  /* Kuyruk durumunu tek satırda gösterir. Aday, verisinin nerede olduğunu
     bilmeli — sessizce kaybolduğunu sanmamalı. */
  syncSatiri() {
    const A = GH.API;
    let metin = null;
    if (A.sonHata) metin = GH.t('sync.hata');
    else if (!A.cevrimici() && A.bekleyen()) metin = GH.t('sync.cevrimdisi');
    else if (A.bekleyen()) metin = GH.t('sync.kuyruk', { n: A.bekleyen() });
    if (!metin) return null;
    return GH.el('p', { class: 'field-note', text: metin });
  },

  define() {
    const self = this;

    GH.Screens.define('welcome', function () {
      const wrap = GH.el('div', {}, [self.topbar()]);
      const err = GH.el('p', { class: 'field-note', text: '', style: 'color:var(--warn)' });
      const input = GH.el('input', { type: 'email', id: 'email', autocomplete: 'email', value: self.profile.email });
      wrap.appendChild(GH.el('div', { class: 'card' }, [
        GH.el('h1', { text: GH.t('welcome.title') }),
        GH.el('p', { class: 'muted', text: GH.t('welcome.body') }),
        GH.el('p', {}, [GH.el('a', {
          href: '/pilot/pilot.html',
          text: GH.t('welcome.pilot')
        })]),
        GH.el('p', { class: 'field-note', text: GH.t('welcome.pilotNote') }),
        GH.el('p', { class: 'small muted', text: GH.t('privacy.noticeSummary') }),
        GH.el('p', {}, [GH.el('a', {
          href: 'gizlilik.html', target: '_blank', rel: 'noopener noreferrer',
          text: GH.t('privacy.noticeLink')
        })]),
        GH.el('label', { for: 'email', text: GH.t('welcome.emailLabel') }),
        input,
        GH.el('p', { class: 'field-note', text: GH.t('welcome.emailNote') }),
        err,
        GH.el('button', {
          class: 'btn wide', type: 'button', text: GH.t('welcome.start'),
          onclick() {
            const v = self.normEmail(input.value);
            if (!self.emailOk(v)) { err.textContent = GH.t('welcome.emailErr'); return; }
            self.profile.email = v;
            /* E-posta gizlilik bilgisi ve iki bagimsiz tercih
               sunulmadan ASLA sunucuya gonderilmez. */
            GH.Screens.go('consent');
          }
        })
      ]));
      return wrap;
    });

    GH.Screens.define('consent', function () {
      const wrap = GH.el('div', {}, [self.topbar()]);
      const cb = GH.el('input', { type: 'checkbox', id: 'pool', style: 'width:auto;min-height:auto' });
      cb.checked = !!self.profile.pool;
      const researchCb = GH.el('input', { type: 'checkbox', id: 'research', style: 'width:auto;min-height:auto' });
      researchCb.checked = !!self.profile.research;
      wrap.appendChild(GH.el('div', { class: 'card' }, [
        GH.el('h2', { text: GH.t('consent.title') }),
        GH.el('p', { class: 'muted', text: GH.t('consent.body') }),
        GH.el('label', { class: 'row', style: 'margin-top:14px' }, [
          cb, GH.el('span', { text: GH.t('consent.pool') })
        ]),
        GH.el('p', { class: 'field-note', text: GH.t('consent.poolNote') }),
        GH.el('label', { class: 'row', style: 'margin-top:14px' }, [
          researchCb, GH.el('span', { text: GH.t('consent.research') })
        ]),
        GH.el('p', { class: 'field-note', text: GH.t('consent.researchNote') }),
        GH.el('p', { class: 'muted small', text: GH.t('consent.optional') }),
        GH.el('button', {
          class: 'btn wide', type: 'button', text: GH.t('consent.accept'),
          onclick() {
            self.profile.pool = !!cb.checked;
            self.profile.research = !!researchCb.checked;
            GH.Store.set('consent', {
              pool: self.profile.pool, research: self.profile.research,
              at: Date.now(), textVersion: GH.CFG.rizaSurumu
            });
            GH.API.ekle('kayit', {
              eposta: self.profile.email,
              aydinlatmaSurumu: GH.CFG.aydinlatmaSurumu
            });
            /* Ikisi tek atomik tercih istegi: hicbiri zorunlu degil. */
            GH.API.ekle('tercihler', {
              adayId: '@adayId', havuz: self.profile.pool,
              arastirma: self.profile.research,
              metinSurumu: GH.CFG.rizaSurumu
            });
            if (GH.API.durum.girisGerekli) { GH.Screens.go('giris'); return; }
            GH.Screens.go('map');
          }
        })
      ]));
      return wrap;
    });

    GH.Screens.define('tercihler', function () {
      const wrap = GH.el('div', {}, [self.topbar()]);
      const status = GH.el('p', { class: 'field-note', text: GH.t('sync.bekliyor') });
      const pool = GH.el('input', { type: 'checkbox', id: 'pref-pool', style: 'width:auto;min-height:auto' });
      const research = GH.el('input', { type: 'checkbox', id: 'pref-research', style: 'width:auto;min-height:auto' });
      const save = GH.el('button', { class: 'btn wide', type: 'button', text: GH.t('privacy.save'),
        onclick: async function () {
          if (!GH.API.durum.adayId) return;
          save.disabled = true;
          try {
            const response = await GH.API.istek('/api/tercihlerim', {
              havuz: !!pool.checked, arastirma: !!research.checked,
              metinSurumu: GH.CFG.rizaSurumu
            });
            if (response.durum !== 200) throw new Error('kayit hatasi');
            self.profile.pool = !!response.veri.havuz;
            self.profile.research = !!response.veri.arastirma;
            status.textContent = GH.t('privacy.saved');
          } catch (e) {
            status.textContent = GH.t('privacy.error');
          } finally { save.disabled = false; }
        }
      });
      save.disabled = true;
      wrap.appendChild(GH.el('div', { class: 'card' }, [
        GH.el('h2', { text: GH.t('privacy.manageTitle') }),
        GH.el('p', { class: 'muted', text: GH.t('privacy.manageIntro') }),
        GH.el('p', {}, [GH.el('a', { href: 'gizlilik.html', target: '_blank',
          rel: 'noopener noreferrer', text: GH.t('privacy.noticeLink') })]),
        GH.el('label', { class: 'row' }, [pool,
          GH.el('span', { text: GH.t('consent.pool') })]),
        GH.el('label', { class: 'row' }, [research,
          GH.el('span', { text: GH.t('consent.research') })]),
        status, save,
        GH.el('button', { class: 'btn ghost', type: 'button', text: GH.t('privacy.back'),
          onclick() { GH.Screens.go(GH.API.durum.adayId ? 'map' : 'welcome'); } })
      ]));
      const data = GH.el('div', { class: 'card' }, [
        GH.el('h3', { text: GH.t('privacy.dataTitle') }),
        GH.el('p', { class: 'small muted', text: GH.t('privacy.dataNote') }),
        GH.el('button', { class: 'btn ghost', type: 'button', text: GH.t('privacy.export'),
          onclick: async function () {
            try {
              const r = await GH.API.istek('/api/verilerim');
              if (r.durum !== 200) throw new Error('giris');
              const blob = new Blob([JSON.stringify(r.veri.veri, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url; a.download = 'geniushire-verilerim.json'; a.click();
              URL.revokeObjectURL(url);
            } catch (e) { status.textContent = GH.t('privacy.exportError'); }
          }
        }),
        GH.el('button', { class: 'btn ghost', type: 'button', text: GH.t('privacy.delete'),
          onclick: async function () {
            if (window.prompt(GH.t('privacy.deleteConfirm')) !== 'HESABIMI SIL') return;
            try {
              const r = await GH.API.istek('/api/hesabimi-sil', { onay: 'HESABIMI SIL' });
              if (r.durum !== 200 || !r.veri.silindi) throw new Error('silme');
              GH.Store.clear();
              GH.API.kuyruk = []; GH.API.durum = {};
              GH.Session.reset();
              self.profile.email = '';
              self.profile.pool = false; self.profile.research = false;
              GH.Screens.go('welcome');
            } catch (e) { status.textContent = GH.t('privacy.deleteError'); }
          }
        })
      ]);
      wrap.appendChild(data);
      if (!GH.API.durum.adayId) {
        status.textContent = GH.t('privacy.manageUnauthorized');
      } else {
        GH.API.istek('/api/tercihlerim').then(r => {
          if (GH.Screens.current !== 'tercihler') return;
          if (r.durum !== 200) throw new Error('giris');
          pool.checked = !!r.veri.havuz;
          research.checked = !!r.veri.arastirma;
          status.textContent = '';
          save.disabled = false;
        }).catch(() => { status.textContent = GH.t('privacy.error'); });
      }
      return wrap;
    });

    GH.Screens.define('map', function () {
      const wrap = GH.el('div', {}, [self.topbar()]);
      const done = GH.Session.games;
      const left = GH.GAMES_ORDER.filter(g => !done[g]).length;

      const hexes = GH.GAMES_ORDER.map(g =>
        GH.el('span', { class: 'hexdot ' + (done[g] ? 'done' : ''), html: GH.hexSvg(16) }));

      wrap.appendChild(GH.el('div', { class: 'card' }, [
        GH.el('h2', { text: GH.t('map.title') }),
        GH.el('p', { class: 'muted', text: GH.t('map.body') }),
        GH.el('div', { class: 'hexrow', style: 'margin-top:10px' }, hexes)
      ]));

      for (const name of GH.GAMES_ORDER) {
        const isDone = !!done[name];
        wrap.appendChild(GH.el('div', { class: 'card' }, [
          GH.el('div', { class: 'spread' }, [
            GH.el('h3', { text: GH.t(name + '.title') }),
            isDone ? GH.el('span', { class: 'badge', text: GH.t('map.done') })
                   : GH.el('button', {
                       class: 'btn', type: 'button', text: GH.t('map.play'),
                       onclick() { self.play(name); }
                     })
          ]),
          GH.el('p', { class: 'muted small', text: GH.t(name + '.brief') })
        ]));
      }

      if (left === 0) {
        wrap.appendChild(GH.el('button', {
          class: 'btn wide', type: 'button', text: GH.t('map.finish'),
          onclick() { GH.Screens.go('form'); }
        }));
      } else {
        wrap.appendChild(GH.el('p', { class: 'muted small', text: left + ' ' + GH.t('map.left') }));
      }
      return wrap;
    });

    GH.Screens.define('form', function () {
      const wrap = GH.el('div', {}, [self.topbar()]);
      const err = GH.el('p', { class: 'field-note', text: '', style: 'color:var(--warn)' });

      const name = GH.el('input', { type: 'text', id: 'f-name', value: self.profile.name });
      const city = GH.el('input', { type: 'text', id: 'f-city', value: self.profile.city });
      const phone = GH.el('input', { type: 'tel', id: 'f-phone', placeholder: '+90 5__ ___ __ __', value: self.profile.phone });

      const sel = (id, opts, cur, labelFn) => {
        const s = GH.el('select', { id: id });
        s.appendChild(GH.el('option', { value: '', text: GH.t('form.pick') }));
        for (const o of opts) {
          const op = GH.el('option', { value: o[0], text: labelFn(o) });
          if (cur === o[0]) op.selected = true;
          s.appendChild(op);
        }
        return s;
      };
      const edu = sel('f-edu', self.EDU, self.profile.edu, o => GH.t(o[1]));
      const status = sel('f-status', self.STATUS, self.profile.status, o => GH.t(o[1]));
      const age = sel('f-age', self.AGE, self.profile.age, o => GH.t(o[1]));

      const roleBox = GH.el('div', { class: 'chips' });
      const L = GH.I18N.lang === 'en' ? 'en' : 'tr';
      for (const r of GH.Report.ROLES) {
        const b = GH.el('button', {
          class: 'chip', type: 'button', text: r[L],
          'aria-pressed': self.profile.roles.indexOf(r.id) >= 0 ? 'true' : 'false'
        });
        b.addEventListener('click', function () {
          const i = self.profile.roles.indexOf(r.id);
          if (i >= 0) self.profile.roles.splice(i, 1);
          else { if (self.profile.roles.length >= 3) return; self.profile.roles.push(r.id); }
          b.setAttribute('aria-pressed', self.profile.roles.indexOf(r.id) >= 0 ? 'true' : 'false');
        });
        roleBox.appendChild(b);
      }

      const secBox = GH.el('div', { class: 'chips' });
      for (const s of self.SECTORS) {
        const b = GH.el('button', {
          class: 'chip', type: 'button', text: (L === 'en' ? s[2] : s[1]),
          'aria-pressed': self.profile.sectors.indexOf(s[0]) >= 0 ? 'true' : 'false'
        });
        b.addEventListener('click', function () {
          const i = self.profile.sectors.indexOf(s[0]);
          if (i >= 0) self.profile.sectors.splice(i, 1);
          else { if (self.profile.sectors.length >= 3) return; self.profile.sectors.push(s[0]); }
          b.setAttribute('aria-pressed', self.profile.sectors.indexOf(s[0]) >= 0 ? 'true' : 'false');
        });
        secBox.appendChild(b);
      }

      wrap.appendChild(GH.el('div', { class: 'card' }, [
        GH.el('h2', { text: GH.t('form.title') }),
        GH.el('p', { class: 'muted', text: GH.t('form.body') }),
        GH.el('label', { for: 'f-name', text: GH.t('form.name') }), name,
        GH.el('label', { for: 'f-city', text: GH.t('form.city') }), city,
        GH.el('label', { for: 'f-edu', text: GH.t('form.edu') }), edu,
        GH.el('label', { text: GH.t('form.roles') }), roleBox,
        GH.el('p', { class: 'field-note', text: GH.t('form.rolesNote') }),
        GH.el('label', { text: GH.t('form.sector') }), secBox,
        GH.el('label', { for: 'f-status', text: GH.t('form.status') }), status,
        GH.el('label', { for: 'f-phone', text: GH.t('form.phone') }), phone,
        GH.el('p', { class: 'field-note', text: GH.t('form.phoneNote') }),
        GH.el('label', { for: 'f-age', text: GH.t('form.age') }), age,
        GH.el('p', { class: 'field-note', text: GH.t('form.ageNote') }),
        err,
        GH.el('button', {
          class: 'btn wide', type: 'button', text: GH.t('form.submit'),
          onclick() {
            const p = self.profile;
            p.name = name.value.trim();
            p.city = city.value.trim();
            p.edu = edu.value;
            p.status = status.value;
            p.age = age.value;
            p.phone = self.normPhone(phone.value);
            if (!p.name || !p.city || !p.edu || !p.status || !p.age || !p.roles.length) {
              err.textContent = GH.t('form.err'); return;
            }
            /* M9: rapor üretmeden önce oturum güvenilir mi diye bakılır.
               Değilse rapor GÖSTERİLMEZ — yerine tekrar oynama önerilir.
               Veri yine gönderilir: ham metrik saklanır, yalnız işaretlenir. */
            const oyunSureleri = {};
            for (const oyun in GH.Session.games) {
              const bilgi = GH.Session.games[oyun];
              oyunSureleri[oyun] = (bilgi && bilgi.ms) || 0;
            }
            self.dikkat = GH.Dikkat.degerlendir(GH.Session.metrics, oyunSureleri);
            self.report = GH.Report.build(GH.Session.metrics, p);
            self.gonder(p);
            GH.Screens.go(self.dikkat.gecersiz ? 'dikkatsiz' : 'report');
          }
        })
      ]));
      return wrap;
    });

    /* Giriş ekranı: şifresiz akışın görünen yüzü. Kayıtlı e-postayla gelen
       aday buraya düşer; bağlantıya tıklayınca geçmiş raporuna ulaşır. */
    GH.Screens.define('giris', function () {
      const wrap = GH.el('div', {}, [self.topbar()]);
      const not = GH.el('p', { class: 'field-note', text: self.girisNotu || '' });
      const kutu = GH.el('div', { class: 'card' }, [
        GH.el('h2', { text: GH.t('giris.title') }),
        GH.el('p', { class: 'muted', text: GH.t('giris.body') }),
        not
      ]);

      /* Lokal demoda e-posta gönderilmediği için bağlantı ekranda gösterilir.
         Gerçek ortamda sunucu bunu döndürmez (CFG.girisBagiCevaptaDonsun). */
      if (GH.API.durum.girisBagi) {
        kutu.appendChild(GH.el('p', { class: 'field-note', text: GH.t('giris.yerel') }));
        kutu.appendChild(GH.el('p', { class: 'muted small mono', text: GH.API.durum.girisBagi }));
      }

      kutu.appendChild(GH.el('button', {
        class: 'btn wide', type: 'button', text: GH.t('giris.tekrar'),
        onclick() {
          GH.API.girisIste(self.profile.email).then(function (c) {
            if (c && c.veri && c.veri.bag) GH.API.durum.girisBagi = c.veri.bag;
            self.girisNotu = GH.t('giris.gonderildi');
            GH.Screens.go('giris');
          }).catch(function () { self.girisNotu = GH.t('sync.hata'); GH.Screens.go('giris'); });
        }
      }));

      wrap.appendChild(kutu);

      if (GH.API.durum.dogrulanmis) {
        wrap.appendChild(GH.el('div', { class: 'card' }, [
          GH.el('p', { text: GH.t('giris.basarili') }),
          GH.el('button', {
            class: 'btn wide', type: 'button', text: GH.t('map.title'),
            onclick() { GH.Screens.go('map'); }
          })
        ]));
      }
      return wrap;
    });

    /* M9: güvenilir ölçüm oluşmadığında gösterilen ekran.
       Bir suçlama değil, bir öneri. Ölçtüğü boyutun adı burada da geçmez. */
    GH.Screens.define('dikkatsiz', function () {
      const wrap = GH.el('div', {}, [self.topbar()]);
      const d = self.dikkat || { isaretler: [] };
      const kutu = GH.el('div', { class: 'card' }, [
        GH.el('h2', { text: GH.t('dikkat.baslik') }),
        GH.el('p', { class: 'muted', text: GH.t('dikkat.body') })
      ]);
      if (d.isaretler.length) {
        kutu.appendChild(GH.el('p', { class: 'field-note', text: GH.t('dikkat.why') }));
        for (const i of d.isaretler) {
          kutu.appendChild(GH.el('p', { class: 'field-note', text: '· ' + GH.t(GH.Dikkat.sebepAnahtari(i)) }));
        }
      }
      kutu.appendChild(GH.el('button', {
        class: 'btn wide', type: 'button', text: GH.t('dikkat.again'),
        onclick() {
          GH.Session.reset();
          self.report = null; self.dikkat = null;
          GH.Screens.go('map');
        }
      }));
      wrap.appendChild(kutu);
      const sync = self.syncSatiri();
      if (sync) wrap.appendChild(sync);
      return wrap;
    });

    GH.Screens.define('report', function () {
      const r = self.report || GH.Report.build(GH.Session.metrics, self.profile);
      const L = GH.I18N.lang === 'en' ? 'en' : 'tr';
      const wrap = GH.el('div', {}, [self.topbar()]);

      /* Kodun tek gerçek sahibi sunucudur. Sunucuya ulaşılamadıysa yerel kod
         gösterilir ama "kesinleşmedi" diye işaretlenir — aday paylaştığı kodun
         sonradan değişebileceğini bilmeli. */
      const onayli = GH.API.durum.dogrulamaKodu;
      const kod = onayli || r.code;
      wrap.appendChild(GH.el('div', { class: 'card' }, [
        GH.el('p', { class: 'muted small', text: GH.t('report.title') }),
        GH.el('h1', { text: r.archetype }),
        GH.el('p', { class: 'muted small mono', text: GH.t('report.code') + ': ' + kod }),
        GH.el('p', { class: 'field-note',
          text: onayli ? GH.t('report.kodOnayli') : GH.t('report.kodBekliyor') }),
        self.syncSatiri()
      ].filter(Boolean)));

      wrap.appendChild(GH.el('div', { class: 'card' }, [
        GH.el('h2', { text: GH.t('report.strengths') })
      ].concat(r.strengths.map(s => GH.el('p', { text: s })))));

      const roles = GH.el('div', { class: 'rolelist' });
      for (const n of r.near) {
        roles.appendChild(GH.el('div', { class: 'role' }, [
          GH.el('span', { text: n[L] }),
          GH.el('span', { class: 'badge', text: '●'.repeat(Math.max(1, Math.round(n.score * 3))) })
        ]));
      }
      wrap.appendChild(GH.el('div', { class: 'card' }, [
        GH.el('h2', { text: GH.t('report.roles') }), roles
      ]));

      if (r.also && r.also.length) {
        wrap.appendChild(GH.el('div', { class: 'card' }, [
          GH.el('h2', { text: GH.t('report.also') }),
          GH.el('p', { text: r.also[0][L] }),
          GH.el('p', { class: 'muted small', text: GH.t('report.alsoNote') })
        ]));
      }

      /* M10: kaynakları uyuşmayan boyut varsa rapor bunu AÇIKÇA söyler.
         Boyutun adı verilmez (M11) — söylenen şey ölçümün sınırıdır,
         kişi hakkında bir yargı değil. */
      if (r.tutarsizSayisi > 0) {
        wrap.appendChild(GH.el('div', { class: 'card' }, [
          GH.el('p', {
            class: 'notice',
            text: r.tutarsizSayisi === 1
              ? GH.t('report.tutarsiz.bir')
              : GH.t('report.tutarsiz.cok', { n: r.tutarsizSayisi })
          })
        ]));
      }

      if (r.low && !r.tutarsizSayisi) {
        wrap.appendChild(GH.el('div', { class: 'card' }, [
          GH.el('p', { class: 'notice', text: GH.t('report.confLow') })
        ]));
      }

      wrap.appendChild(GH.el('button', {
        class: 'btn wide', type: 'button', text: GH.t('report.again'),
        onclick() { GH.Session.reset(); self.report = null; GH.Screens.go('map'); }
      }));
      return wrap;
    });
  },

  /* Oyun sonuçlarını, kısa formu ve raporu kuyruğa alır.
     Üçü de tek tek gönderilir; biri takılırsa arkası bekler, hiçbiri kaybolmaz. */
  gonder(p) {
    const oturum = GH.Session.payload();
    GH.API.ekle('oturum', {
      adayId: '@adayId',
      istemciAnahtari: oturum.istemciAnahtari,
      metrikler: oturum.metrics,
      oyunlar: oturum.games,
      cihaz: oturum.env,
      tohum: oturum.seed,
      basladiAt: oturum.startedAt,
      bittiAt: oturum.finishedAt
    }, oturum.istemciAnahtari);

    /* Form alanları skorlamaya girmez; yalnız filtreleme ve M8 denetimi için. */
    GH.API.ekle('profil', {
      adayId: '@adayId',
      ad: p.name, sehir: p.city, egitim: p.edu, durum: p.status,
      yasAraligi: p.age, telefon: p.phone,
      roller: p.roles.slice(0, 3), sektorler: p.sectors.slice(0, 3)
    }, oturum.istemciAnahtari);

    GH.API.ekle('rapor', {
      oturumId: '@oturumId',
      arketip: (this.report && this.report.archetypeKey) || '',
      dogrulamaKodu: (this.report && this.report.code) || null,
      dusukGuven: !!(this.report && this.report.low)
    }, oturum.istemciAnahtari);
  },

  play(name) {
    const self = this;
    const ok = GH.Host.start(name, function () { GH.Screens.go('map'); });
    if (!ok) GH.Screens.go('map');
  }
};

if (typeof document !== 'undefined' && document.getElementById) {
  const boot = function () { if (document.getElementById('app')) GH.App.start(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}
