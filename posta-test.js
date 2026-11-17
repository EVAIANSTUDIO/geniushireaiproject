#!/usr/bin/env node
/* posta-test.js — hicbir dis servis aranmadan gercek e-posta kontrati. */

'use strict';

process.env.GH_GONDERICI_SESSIZ = '1';
const { createGonderici } = require('./server/gonderici.js');

let checks = 0, failures = 0;
function ok(cond, why) {
  checks++;
  if (!cond) { failures++; console.error('  x ' + why); }
}
const cfg = {
  postaSaglayici: 'resend',
  resendApiKey: 'test-key-must-not-log',
  postaGonderen: 'GeniusHire <login@example.org>',
  postaTimeoutMs: 2500,
  gondericiSessiz: true,
  sahteKutuSiniri: 10
};
const bag = 'https://example.org/#giris=super-secret-login-token';
const mesaj = {
  kime: 'aday@example.org',
  konu: 'GeniusHire giris baglantin',
  metin: 'Bu baglanti 15 dakika gecerli.',
  bag
};

(async function run() {
  const istekler = [];
  const loglar = [];
  const sender = createGonderici({
    config: cfg,
    logger: { error: s => loglar.push(String(s)) },
    fetchImpl: async (url, opts) => {
      istekler.push({ url, opts });
      return { ok: true, status: 200, json: async () => ({ id: 'mail-test-1' }) };
    }
  });

  const sonuc = await sender.gonder(mesaj);
  ok(sender.gercekPosta === true, 'Resend hazir servis gercekPosta degil');
  ok(sonuc.kabulId === 'mail-test-1', 'servis kabul kimligi alinmadi');
  ok(!('bag' in sonuc), 'gercek posta donusunde ozel baglanti var');
  ok(istekler.length === 1 && istekler[0].url === 'https://api.resend.com/emails',
     'Resend harici endpoint cagrildi');
  const req = istekler[0].opts;
  const payload = JSON.parse(req.body);
  ok(req.method === 'POST', 'HTTP yontemi yanlis');
  ok(req.headers.Authorization === 'Bearer test-key-must-not-log',
     'HTTP kimlik dogrulama basligi yanlis');
  ok(req.headers['Content-Type'] === 'application/json', 'JSON turu yok');
  ok(req.headers['Idempotency-Key'].startsWith('gh-email/'), 'idempotency key yok');
  ok(!req.headers['Idempotency-Key'].includes('super-secret-login-token'),
     'giris anahtari HTTP basligina siziyor');
  ok(payload.from === cfg.postaGonderen && payload.to[0] === mesaj.kime,
     'gonderen veya alici yanlis');
  ok(payload.subject === mesaj.konu &&
     payload.text.includes(mesaj.metin) && payload.text.includes(bag),
     'tek kullanimlik link gercek e-posta metninde eksik');

  await sender.gonder(mesaj);
  ok(req.headers['Idempotency-Key'] === istekler[1].opts.headers['Idempotency-Key'],
     'ayni baglanti icin idempotency anahtari degisti');
  ok(loglar.length === 0, 'basarili istek log hatasi olusturdu');

  const sessiz = [];
  for (const status of [403, 429, 500]) {
    const bad = createGonderici({
      config: cfg, logger: { error: s => sessiz.push(String(s)) },
      fetchImpl: async () => ({ ok: false, status })
    });
    let error = null;
    try { await bad.gonder(mesaj); } catch (e) { error = e; }
    ok(error?.ghDurum === 503 && error.ghKod === 'posta_gecici_hata',
       'HTTP ' + status + ' basarisizlik 503 donmedi');
  }

  const networkBad = createGonderici({
    config: cfg, logger: { error: s => sessiz.push(String(s)) },
    fetchImpl: async () => { throw new Error('secret-connection-error ' + bag); }
  });
  let networkError = null;
  try { await networkBad.gonder(mesaj); } catch (e) { networkError = e; }
  ok(networkError?.ghDurum === 503, 'ag hatasi 503 olmadi');
  ok(!JSON.stringify(sessiz).includes(bag) &&
     !JSON.stringify(sessiz).includes(cfg.resendApiKey) &&
     !String(networkError).includes(bag),
     'giris tokeni veya API anahtari hata kaydina sizdi');

  const badJson = createGonderici({
    config: cfg, logger: { error: s => sessiz.push(String(s)) },
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({}) })
  });
  let jsonError = null;
  try { await badJson.gonder(mesaj); } catch (e) { jsonError = e; }
  ok(jsonError?.ghDurum === 503, 'ID siz basarili yanit gonderildi sayildi');

  const eksik = createGonderici({
    config: { ...cfg, resendApiKey: '' },
    fetchImpl: async () => { throw new Error('fetch should never be called'); }
  });
  ok(exikMi(eksik), 'eksik API anahtari ile gercekPosta acik');
  let noKeyError = null;
  try { await eksik.gonder(mesaj); } catch (e) { noKeyError = e; }
  ok(noKeyError?.ghDurum === 503, 'eksik API anahtari e-posta kabul etti');

  const mock = createGonderici({
    config: { ...cfg, postaSaglayici: 'sahte' },
    fetchImpl: async () => { throw new Error('sahte mod ag cagirmamali'); }
  });
  const mockMail = await mock.gonder(mesaj);
  ok(mock.gercekPosta === false && mockMail.bag === bag,
     'yerel demo mock baglanti birakmadi');

  console.log(failures ? 'x ' + failures + '/' + checks + ' posta testi hatali'
                       : 'ok ' + checks + ' posta kontrolu gecti');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

function exikMi(s) { return s.gercekPosta === false; }
