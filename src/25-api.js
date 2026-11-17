/* 25-api.js — sunucuyla konuşma ve YEREL KUYRUK.

   ── NEDEN KUYRUK ────────────────────────────────────────────────────────────
   Aday 20 dakika oynuyor. O 20 dakikanın sonunda ağ koparsa, sunucu kapalıysa
   ya da tarayıcı kapanırsa emek çöpe gitmemeli. Bu yüzden hiçbir yazma
   doğrudan yapılmaz: her iş önce yerel depoya yazılır, sonra gönderilmeye
   çalışılır. Gönderilemezse kuyrukta kalır ve tarayıcı bir dahaki açılışta
   yeniden dener.

   ── SIRA ÖNEMLİ ─────────────────────────────────────────────────────────────
   Kuyruk sıralıdır ve tek yönlüdür. `oturum` işi `adayId`'yi `kayit` işinin
   cevabından alır; bu yüzden gövdedeki '@adayId' gibi yer tutucular gönderim
   anında çözülür. Baştaki iş takılırsa arkası bekler — atlanmaz. Veriyi
   kaybetmek, geç göndermekten kötüdür.

   Ön yüz sunucuya BAĞIMLI DEĞİLDİR: sunucu hiç yoksa oyun yine oynanır,
   rapor yine görünür. Sunucu bir kalıcılık katmanıdır, bir şart değil. */

GH.CFG.api = {
  taban: '',                       // aynı köken
  denemeAralik: [1000, 3000, 8000, 20000, 60000],   // üstel geri çekilme
  denemeSiniri: 6,                 // sayfa açıkken bu kadar denenir, sonra beklenir
  zamanAsimiMs: 10000
};

GH.API = {
  durum: { adayId: null, oturumId: null, dogrulamaKodu: null, dogrulanmis: false },
  kuyruk: [],
  gonderiyor: false,
  sonHata: null,
  agYok: false,                    // bu ortamda fetch yok (test koşucusu, eski tarayıcı)
  pesEtti: false,                  // sayfa açıkken deneme sınırı doldu
  _dinleyiciler: [],
  _zaman: null,
  _deneme: 0,

  /* ---------- kalıcılık ---------- */

  yukle() {
    this.durum = Object.assign(this.durum, GH.Store.get('apiDurum', {}));
    this.kuyruk = GH.Store.get('apiKuyruk', []) || [];
    return this;
  },
  kaydet() {
    GH.Store.set('apiDurum', this.durum);
    GH.Store.set('apiKuyruk', this.kuyruk);
  },

  dinle(fn) { this._dinleyiciler.push(fn); return this; },
  _duyur() { for (const f of this._dinleyiciler) { try { f(this); } catch (e) {} } },

  /* ---------- kuyruk ---------- */

  /* Aynı ad + aynı anahtar ile ikinci kez eklenen iş yerine yazılır:
     aday formu iki kez gönderirse kuyrukta iki profil işi birikmesin. */
  ekle(ad, govde, anahtar) {
    const is = { ad, govde, anahtar: anahtar || ad, eklendi: Date.now() };
    const i = this.kuyruk.findIndex(x => x.ad === ad && x.anahtar === is.anahtar);
    if (i >= 0) this.kuyruk[i] = is; else this.kuyruk.push(is);
    this.kaydet();
    this.bosalt();
    return this;
  },

  bekleyen() { return this.kuyruk.length; },

  /* '@adayId' ve '@oturumId' yer tutucularını gönderim anında çözer. */
  _coz(govde) {
    const out = {};
    for (const k in govde) {
      const v = govde[k];
      if (v === '@adayId') out[k] = this.durum.adayId;
      else if (v === '@oturumId') out[k] = this.durum.oturumId;
      else out[k] = v;
    }
    return out;
  },

  /* ---------- ağ ---------- */

  cevrimici() {
    try { return (typeof navigator === 'undefined') || navigator.onLine !== false; }
    catch (e) { return true; }
  },

  async istek(yol, govde, yontem) {
    if (typeof fetch !== 'function') { this.agYok = true; throw new Error('fetch yok'); }
    const kes = (typeof AbortController === 'function') ? new AbortController() : null;
    const saat = kes ? setTimeout(() => kes.abort(), GH.CFG.api.zamanAsimiMs) : null;
    try {
      const cevap = await fetch(GH.CFG.api.taban + yol, {
        method: yontem || (govde ? 'POST' : 'GET'),
        headers: govde ? { 'content-type': 'application/json' } : {},
        body: govde ? JSON.stringify(govde) : undefined,
        credentials: 'same-origin',       // jeton çerezi gitsin
        signal: kes ? kes.signal : undefined
      });
      let veri = null;
      try { veri = await cevap.json(); } catch (e) {}
      return { durum: cevap.status, veri };
    } finally {
      if (saat) clearTimeout(saat);
    }
  },

  /* ---------- gönderim ---------- */

  async bosalt() {
    if (this.gonderiyor || !this.kuyruk.length) return;
    if (this.agYok) return;              // gönderecek kanal yok, zamanlayıcı kurma
    if (!this.cevrimici()) return this._sonraDene();
    this.gonderiyor = true;

    try {
      while (this.kuyruk.length) {
        const is = this.kuyruk[0];
        let cevap;
        try {
          cevap = await this.istek(YOLLAR[is.ad], this._coz(is.govde));
        } catch (e) {
          /* Ağ yok / zaman aşımı: iş kuyrukta KALIR, sonra denenir. */
          this.sonHata = { tur: 'ag', mesaj: String(e && e.message || e), is: is.ad };
          this._sonraDene();
          return;
        }

        if (cevap.durum >= 500) {
          this.sonHata = { tur: 'sunucu', durum: cevap.durum, is: is.ad };
          this._sonraDene();
          return;
        }

        if (cevap.durum >= 400) {
          /* İstemci hatası: tekrar denemek sonucu değiştirmez.
             İş kuyruktan ATILMAZ ve kuyruk DURUR — veri kaybetmektense
             beklemeyi seçiyoruz. Hata görünür kalır. */
          if (!this._ozelHata(is, cevap)) {
            this.sonHata = { tur: 'istek', durum: cevap.durum, is: is.ad,
                             kod: cevap.veri && cevap.veri.error && cevap.veri.error.code };
            this._duyur();
            return;
          }
          continue;   // özel hata işlendi, aynı işi tekrar dene
        }

        this._basarili(is, cevap.veri || {});
        this.kuyruk.shift();
        this.sonHata = null;
        this._deneme = 0;
        this.kaydet();
        this._duyur();
      }
    } finally {
      this.gonderiyor = false;
    }
  },

  /* Bazı 4xx'ler kurtarılabilir: kod çakışmasında yeni kod üretip devam. */
  _ozelHata(is, cevap) {
    const kod = cevap.veri && cevap.veri.error && cevap.veri.error.code;
    if (is.ad === 'rapor' && kod === 'kod_cakismasi') {
      is.govde.dogrulamaKodu = GH.Report.code(Date.now() & 0xffffffff);
      this.kaydet();
      return true;
    }
    return false;
  },

  _basarili(is, veri) {
    if (is.ad === 'kayit') {
      /* Kayıtlı e-posta + jeton yok: sunucu kimlik vermez, giriş bağlantısı
         gönderir. Bu bir hata değil, tasarım. */
      if (veri.girisGerekli) {
        this.durum.girisGerekli = true;
        this.durum.girisBagi = veri.bag || null;
        /* Kayıtlı adresin sahibi doğrulanmadan tercihleri YAZMA.
           Yeni seçimler girişten sonra gizlilik ekranında yapılabilir. */
        this.kuyruk = this.kuyruk.filter(x => x.ad !== 'tercihler');
      } else {
        this.durum.adayId = veri.adayId;
        this.durum.dogrulanmis = !!veri.dogrulanmis;
        this.durum.girisGerekli = false;
      }
    } else if (is.ad === 'oturum') {
      this.durum.oturumId = veri.oturumId;
    } else if (is.ad === 'rapor') {
      this.durum.dogrulamaKodu = veri.rapor && veri.rapor.dogrulamaKodu;
    }
    this.kaydet();
  },

  /* Sınırsız tekrar denemek iki şeyi bozar: arka plandaki sekme boşuna çalışır
     ve sayfayı barındıran süreç (test koşucusu, gömülü tarayıcı) hiç bitmez.
     Sınıra gelince zamanlayıcı kurulmaz; kuyruk yerinde durur ve 'online'
     olayında ya da sayfanın bir sonraki açılışında devam eder.
     Veri kaybı yok — yalnız bekleme var. */
  _sonraDene() {
    if (this._zaman || this.agYok) return;
    if (this._deneme >= GH.CFG.api.denemeSiniri) { this.pesEtti = true; this._duyur(); return; }
    const a = GH.CFG.api.denemeAralik;
    const gecikme = a[Math.min(this._deneme, a.length - 1)];
    this._deneme++;
    this._duyur();
    if (typeof setTimeout !== 'function') return;
    this._zaman = setTimeout(() => { this._zaman = null; this.bosalt(); }, gecikme);
    if (this._zaman && this._zaman.unref) this._zaman.unref();
  },

  /* Beklemeyi kesip yeniden dener: 'online' olayı, elle "tekrar dene" düğmesi
     ya da sayfanın yeniden açılması. */
  tekrarDene() {
    this._deneme = 0; this.pesEtti = false; this.agYok = false; this.sonHata = null;
    return this.bosalt();
  },

  /* ---------- giriş ---------- */

  async benKimim() {
    try {
      const c = await this.istek('/api/ben', null, 'GET');
      if (c.durum === 200 && c.veri && c.veri.girisli) {
        this.durum.adayId = c.veri.adayId;
        this.durum.dogrulanmis = !!c.veri.dogrulanmis;
        this.kaydet();
        return c.veri;
      }
    } catch (e) {}
    return null;
  },

  async girisIste(eposta) {
    return this.istek('/api/giris-iste', { eposta });
  },

  async girisYap(anahtar) {
    const c = await this.istek('/api/giris', { anahtar });
    if (c.durum === 200 && c.veri) {
      this.durum.adayId = c.veri.adayId;
      this.durum.dogrulanmis = true;
      this.durum.girisGerekli = false;
      this.kaydet();
      this._duyur();
      this.bosalt();
    }
    return c;
  },

  /* Adres çubuğundaki #giris=… anahtarını tüketir. Anahtar URL'de kalmaz:
     tarayıcı geçmişinde, ekran görüntüsünde, kopyalanan bağlantıda durmasın. */
  async baglantiyiIsle() {
    if (typeof location === 'undefined') return null;
    const m = /[#&]giris=([^&]+)/.exec(location.hash || '');
    if (!m) return null;
    const anahtar = decodeURIComponent(m[1]);
    try {
      if (typeof history !== 'undefined' && history.replaceState) {
        history.replaceState(null, '', location.pathname + location.search);
      } else { location.hash = ''; }
    } catch (e) {}
    return this.girisYap(anahtar);
  },

  baslat() {
    this.yukle();
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('online', () => this.tekrarDene());
    }
    this.bosalt();
    return this;
  }
};

const YOLLAR = {
  kayit:  '/api/kayit',
  tercihler: '/api/tercihlerim',
  riza:   '/api/riza',
  oturum: '/api/oturum',
  profil: '/api/profil',
  rapor:  '/api/rapor'
};
GH.API.YOLLAR = YOLLAR;
