/* server/dogrulama.js — girdi doğrulama yardımcıları.
   Kural: API'ye gelen hiçbir değere güvenilmez. Doğrulama burada, iş mantığı
   repo dosyalarında, şema kısıtı veritabanında — üç katman da ayrı durur. */

'use strict';

/* Yönlendiricinin 400 olarak çevireceği hata. */
function girdiHatasi(mesaj, durum, kod) {
  const e = new Error(mesaj);
  e.ghDurum = durum || 400;
  e.ghKod = kod || 'gecersiz_girdi';
  return e;
}

const EPOSTA = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function metin(v, alan, opts) {
  const o = opts || {};
  if (v == null) {
    if (o.zorunlu) throw girdiHatasi(alan + ' zorunlu');
    return null;
  }
  if (typeof v !== 'string') throw girdiHatasi(alan + ' metin olmalı');
  const s = v.trim();
  if (!s) {
    if (o.zorunlu) throw girdiHatasi(alan + ' boş olamaz');
    return null;
  }
  if (o.enFazla && s.length > o.enFazla) {
    throw girdiHatasi(alan + ' en fazla ' + o.enFazla + ' karakter');
  }
  return s;
}

function eposta(v) {
  const s = metin(v, 'eposta', { zorunlu: true, enFazla: 254 });
  if (!EPOSTA.test(s)) throw girdiHatasi('e-posta biçimi geçersiz');
  return s.toLowerCase();
}

function id(v, alan) {
  const s = metin(v, alan, { zorunlu: true, enFazla: 40 });
  if (!/^[0-9A-Z]{26}$/.test(s)) throw girdiHatasi(alan + ' biçimi geçersiz');
  return s;
}

function mantiksal(v, alan, varsayilan) {
  if (v == null) return varsayilan;
  if (typeof v !== 'boolean') throw girdiHatasi(alan + ' true/false olmalı');
  return v;
}

function tamsayi(v, alan, opts) {
  const o = opts || {};
  if (v == null) return o.varsayilan == null ? null : o.varsayilan;
  if (typeof v !== 'number' || !isFinite(v)) throw girdiHatasi(alan + ' sayı olmalı');
  const n = Math.trunc(v);
  if (o.en != null && n < o.en) throw girdiHatasi(alan + ' en az ' + o.en + ' olmalı');
  if (o.enFazla != null && n > o.enFazla) throw girdiHatasi(alan + ' en fazla ' + o.enFazla + ' olmalı');
  return n;
}

/* Metrik değeri: sayı ya da null. null GEÇERLİDİR ("gözlenmedi"), atılmaz. */
function metrikDegeri(v, ad) {
  if (v === null || v === undefined) return null;
  if (typeof v !== 'number' || !isFinite(v)) throw girdiHatasi('metrik ' + ad + ' sayı ya da null olmalı');
  if (v < 0 || v > 1) throw girdiHatasi('metrik ' + ad + ' 0-1 aralığında olmalı');
  return v;
}

function dizi(v, alan, opts) {
  const o = opts || {};
  if (v == null) return null;
  if (!Array.isArray(v)) throw girdiHatasi(alan + ' dizi olmalı');
  if (o.enFazla && v.length > o.enFazla) throw girdiHatasi(alan + ' en fazla ' + o.enFazla + ' öğe');
  return v.map((x, i) => metin(x, alan + '[' + i + ']', { zorunlu: true, enFazla: 40 }));
}

function nesne(v, alan) {
  if (v == null) return {};
  if (typeof v !== 'object' || Array.isArray(v)) throw girdiHatasi(alan + ' nesne olmalı');
  return v;
}

module.exports = { girdiHatasi, metin, eposta, id, mantiksal, tamsayi,
                   metrikDegeri, dizi, nesne, EPOSTA };
