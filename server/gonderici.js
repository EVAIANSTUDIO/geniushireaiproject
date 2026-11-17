/* server/gonderici.js — iki modlu islem e-postasi tasiyicisi.
   Yerel demo: bellek kutusu + konsol (gercek posta GONDERILMEZ).
   Canli: Resend REST API (Node fetch, ek paket yok). Sirlar yalnizca env'de.

   Gonderim onaylandiginda resolve olur; servis hata verirse 503 firlatir.
   E-posta metninde tek kullanimlik baglanti bulunur; API'ye veya loga
   asla yazilmaz. 'Accepted' e-postanin gelen kutusuna dustugu anlami tasimaz. */

'use strict';

const crypto = require('node:crypto');
const CFG = require('./config.js');
const kutu = [];

function postaHatasi() {
  const e = new Error('E-posta baglantisi su anda gonderilemedi. Lutfen tekrar deneyin.');
  e.ghDurum = 503;
  e.ghKod = 'posta_gecici_hata';
  return e;
}

function createGonderici(opts) {
  const o = opts || {};
  const cfg = o.config || CFG;
  const fetchImpl = o.fetchImpl || globalThis.fetch;
  const logger = o.logger || console;
  const tur = cfg.postaSaglayici || 'sahte';
  const gercekPosta = tur === 'resend' &&
    !!(cfg.resendApiKey && cfg.postaGonderen);
  const timeoutMs = Number.isFinite(cfg.postaTimeoutMs) && cfg.postaTimeoutMs > 0
    ? Math.min(cfg.postaTimeoutMs, 30000) : 8000;

  async function gonder(mesaj) {
    if (tur === 'sahte') {
      const kayit = { ...mesaj, at: Date.now() };
      kutu.push(kayit);
      if (kutu.length > cfg.sahteKutuSiniri) kutu.shift();
      if (!cfg.gondericiSessiz) {
        console.log('\n┌─ [sahte e-posta] ────────────────────────────────');
        console.log('│ kime : ' + kayit.kime);
        console.log('│ konu : ' + kayit.konu);
        if (kayit.bag) console.log('│ bağ  : ' + kayit.bag);
        if (kayit.metin) console.log('│ ' + String(kayit.metin).split('\n').join('\n│ '));
        console.log('└──────────────────────────────────────────────────\n');
      }
      return kayit;
    }

    if (!gercekPosta || typeof fetchImpl !== 'function') throw postaHatasi();

    const text = String(mesaj.metin || '') +
      (mesaj.bag ? '\n\n' + String(mesaj.bag) : '');
    // Tek kullanımlık bağlantının hash'i bir transport tekrarında aynı kalır.
    // URL/anahtar headers/loglarda asla yalın görünmez.
    const key = 'gh-email/' + crypto.createHash('sha256')
      .update(String(mesaj.bag || crypto.randomUUID())).digest('hex');

    let response;
    try {
      response = await fetchImpl('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + cfg.resendApiKey,
          'Content-Type': 'application/json',
          'User-Agent': 'GeniusHire/0.1',
          'Idempotency-Key': key
        },
        body: JSON.stringify({
          from: cfg.postaGonderen, to: [mesaj.kime],
          subject: mesaj.konu, text
        }),
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch {
      logger.error('[gh] posta servisine ulasilamadi (baglanti/zaman asimi)');
      throw postaHatasi();
    }

    if (!response.ok) {
      // Saglayicinin response body/fault metni PII veya gizli baglanti
      // icerebilir: yazma, sadece HTTP durumunu raporla.
      logger.error('[gh] posta servisi istegi reddetti: HTTP ' + response.status);
      throw postaHatasi();
    }

    let result;
    try { result = await response.json(); }
    catch {
      logger.error('[gh] posta servisinden bozuk yanit');
      throw postaHatasi();
    }
    if (!result || typeof result.id !== 'string' || !result.id) {
      logger.error('[gh] posta servisinden gonderim kimligi alinmadi');
      throw postaHatasi();
    }
    return { at: Date.now(), saglayici: 'resend', kabulId: result.id };
  }

  return { gonder, gercekPosta };
}

const varsayilan = createGonderici();

const sonuncu = (kime) => {
  for (let i = kutu.length - 1; i >= 0; i--) if (!kime || kutu[i].kime === kime) return kutu[i];
  return null;
};

module.exports = {
  ...varsayilan, createGonderici, sonuncu, kutu,
  temizle: () => { kutu.length = 0; }
};
