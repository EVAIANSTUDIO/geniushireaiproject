/* server/respond.js — cevap yardımcıları. Tek sorumluluk: gövde + başlık yazmak. */

'use strict';

const CFG = require('./config.js');

function send(res, status, headers, body) {
  if (res.writableEnded) return;
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(body || '', 'utf8');
  res.writeHead(status, Object.assign({
    'Content-Length': buf.length,
    'Cache-Control': res.getHeader('Cache-Control') || CFG.cacheControl,
    'X-Content-Type-Options': 'nosniff'
  }, headers));
  res.end(buf);
}

function json(res, status, obj) {
  send(res, status, { 'Content-Type': 'application/json; charset=utf-8' },
    JSON.stringify(obj));
}

/* Hata gövdesi tek biçimdir: { error: { code, message } }.
   Ön yüzün hata işlemesi tek yerden yazılabilsin diye. */
function fail(res, status, code, message) {
  json(res, status, { error: { code, message: message || code } });
}

const notFound     = (res, what) => fail(res, 404, 'not_found', what || 'bulunamadi');
const notAllowed   = (res, allow) => {
  if (res.writableEnded) return;
  res.setHeader('Allow', allow.join(', '));
  fail(res, 405, 'method_not_allowed', 'yontem desteklenmiyor');
};
const serverError  = (res) => fail(res, 500, 'server_error', 'sunucu hatasi');

module.exports = { send, json, fail, notFound, notAllowed, serverError };
