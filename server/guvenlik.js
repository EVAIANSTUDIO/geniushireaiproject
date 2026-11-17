/* server/guvenlik.js — minimal production edge defense, no dependencies.
   Rate counters are process-local defense-in-depth; public enforcement also
   requires Nginx per-IP limit_req. Never trust forwarded headers from clients
   unless connected ONLY through a loopback reverse proxy. */

'use strict';

const net = require('node:net');
const respond = require('./respond.js');

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const AUTH_PATHS = new Set([
  '/api/kayit', '/api/giris-iste', '/api/giris',
  '/api/kurum/giris-iste', '/api/kurum/giris',
  '/api/hesabimi-sil'
]);

function createGuvenlik(cfg, opts) {
  const o = opts || {};
  const now = o.now || Date.now;
  const slots = new Map();
  const maxKeys = cfg.rateMaxKeys || 4096;
  const windowMs = cfg.rateWindowMs || 60000;
  const limitAuth = cfg.rateAuthMax || 30;
  const limitApi = cfg.rateApiMax || 400;

  function client(req) {
    const socket = String(req.socket.remoteAddress || 'unknown');
    if (cfg.trustLocalProxy === true && LOOPBACK.has(socket)) {
      const forwarded = req.headers['x-real-ip'];
      if (typeof forwarded === 'string' && net.isIP(forwarded) !== 0) return forwarded;
    }
    return socket;
  }

  function securityHeaders(res) {
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy',
      "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; " +
      "script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; " +
      "connect-src 'self'; font-src 'self' data:; media-src 'self' data:");
  }

  function counted(scope, ip, max) {
    const key = scope + '\u0000' + ip;
    const t = now();
    let state = slots.get(key);
    if (!state || state.until <= t) {
      state = { n: 0, until: t + windowMs };
      slots.delete(key);
      if (slots.size >= maxKeys) slots.delete(slots.keys().next().value);
      slots.set(key, state);
    }
    state.n += 1;
    return state.n > max ? Math.ceil((state.until - t) / 1000) : 0;
  }

  function check(req, res, pathname) {
    securityHeaders(res);
    const method = req.method || '';
    const production = cfg.production === true;
    const ip = client(req);

    if (production) {
      const expected = new URL(cfg.tabanAdres);
      if (!LOOPBACK.has(String(req.socket.remoteAddress)) ||
          req.headers['x-forwarded-proto'] !== 'https' ||
          req.headers.host !== expected.host) {
        respond.fail(res, 400, 'guvensiz_erisim', 'gecersiz baglanti');
        return false;
      }
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) &&
          req.headers.origin !== expected.origin) {
        respond.fail(res, 403, 'guvensiz_kaynak', 'istek kaynagi dogrulanamadi');
        return false;
      }
    }

    if (pathname.startsWith('/api/')) {
      const isAuth = AUTH_PATHS.has(pathname);
      const scope = isAuth ? pathname : 'api:other';
      const wait = counted(scope, ip, isAuth ? limitAuth : limitApi);
      if (wait) {
        res.setHeader('Retry-After', String(Math.max(wait, 1)));
        respond.fail(res, 429, 'cok_fazla_istek', 'biraz sonra tekrar dene');
        return false;
      }
    }
    return true;
  }

  function stateSize() { return slots.size; }
  return { check, client, stateSize };
}

function safeLogPath(pathname) {
  if (pathname.startsWith('/api/dogrula/')) return '/api/dogrula/:kod';
  if (pathname.startsWith('/api/')) return pathname.replace(/\/[0-9A-Z]{26}(?=\/|$)/g, '/:id');
  return pathname.includes('/#') ? '/[redacted]' : pathname;
}

module.exports = { createGuvenlik, safeLogPath };
