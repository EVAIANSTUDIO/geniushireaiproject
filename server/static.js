/* server/static.js — dist/ altındaki dosyaları sunar.
   Tek sorumluluk: yolu güvenli biçimde dosyaya çevirip akıtmak.
   Kök dizinin dışına çıkan hiçbir istek karşılanmaz. */

'use strict';

const fs = require('fs');
const path = require('path');
const CFG = require('./config.js');
const respond = require('./respond.js');

/* URL yolunu kök içinde mutlak bir dosya yoluna çevirir.
   Dışarı taşan, boş bayt içeren ya da çözülemeyen yollarda null döner. */
function resolvePath(urlPath) {
  let decoded;
  try { decoded = decodeURIComponent(urlPath); }
  catch { return null; }                       // bozuk yüzde kodlaması
  if (decoded.indexOf('\0') >= 0) return null;

  if (decoded.endsWith('/')) decoded += CFG.index;
  if (decoded === '') decoded = '/' + CFG.index;

  const root = path.resolve(CFG.root);
  const full = path.resolve(root, '.' + path.posix.normalize(decoded));

  // Dizin dışına çıkma koruması: sonuç kökün altında olmalı.
  if (full !== root && !full.startsWith(root + path.sep)) return null;
  return full;
}

/* İsteği karşıladıysa true döner; bu dosya bende yok diyorsa false. */
function serve(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;

  const full = resolvePath(req.gh.path);
  if (!full) { respond.notFound(res, 'gecersiz yol'); return true; }

  let st;
  try { st = fs.statSync(full); } catch { return false; }
  if (st.isDirectory()) return false;

  const type = CFG.mime[path.extname(full).toLowerCase()];
  if (!type) { respond.notFound(res, 'desteklenmeyen dosya turu'); return true; }

  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': st.size,
    'Cache-Control': CFG.cacheControl,
    'X-Content-Type-Options': 'nosniff'
  });

  if (req.method === 'HEAD') { res.end(); return true; }

  const stream = fs.createReadStream(full);
  stream.on('error', () => res.destroy());
  stream.pipe(res);
  return true;
}

module.exports = { serve, resolvePath };
