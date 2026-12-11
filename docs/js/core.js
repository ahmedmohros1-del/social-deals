/* ============================================================
   Social Deals — core: helpers, storage (IndexedDB), crypto
   ============================================================ */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2));
const num = (v) => { const n = parseFloat(String(v == null ? '' : v).replace(/[^\d.-]/g, '')); return isFinite(n) ? n : 0; };
const money = (n) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(num(n)) + ' ج.م';
const ltr = (v) => '\u2066' + String(v == null ? '' : v) + '\u2069';
const clampInt = (v, min, max) => Math.min(max, Math.max(min, Math.round(num(v))));

/* ---------- dates (all stored as YYYY-MM-DD, local) ---------- */
function todayISO(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
/* an ISO timestamp (UTC) turned into the local calendar date, so a late-night
   order in Cairo never lands on the previous day */
function isoLocalDate(v) {
  if (!v) return '';
  const s = String(v);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = new Date(s);
  return isNaN(d.getTime()) ? s.slice(0, 10) : todayISO(d);
}
function parseISO(s) { const [y, m, d] = String(s || '').split('-').map(Number); return new Date(y || 1970, (m || 1) - 1, d || 1); }
function addDays(iso, days) { const d = parseISO(iso); d.setDate(d.getDate() + days); return todayISO(d); }
function fmtDate(iso) {
  if (!iso) return '—';
  const d = parseISO(iso);
  return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
}
function daysBetween(aISO, bISO) { return Math.round((parseISO(bISO) - parseISO(aISO)) / 86400000); }
function daysLeft(endISO) { return daysBetween(todayISO(), endISO); }

/* ---------- base64 / bytes ---------- */
const B64 = {
  enc(buf) { const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); },
  dec(str) { const s = atob(str); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; },
};

/* ============================================================
   Storage: IndexedDB only (never localStorage for business data)
   ============================================================ */
const DB_NAME = 'subscription_pro';
const DB_VERSION = 2;
const STORE_DEFS = {
  meta: 'key', platforms: 'id', categories: 'id', products: 'id', suppliers: 'id',
  purchases: 'id', accounts: 'id', seats: 'id', customers: 'id', orders: 'id',
  subscriptions: 'id', renewals: 'id', expenses: 'id',
};
let db = null;
function openDB() {
  return new Promise((res, rej) => {
    if (!window.indexedDB) { rej(new Error('IndexedDB غير متاح في هذا المتصفح')); return; }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const d = req.result;
      Object.keys(STORE_DEFS).forEach((name) => {
        if (!d.objectStoreNames.contains(name)) d.createObjectStore(name, { keyPath: STORE_DEFS[name] });
      });
    };
    req.onsuccess = () => { db = req.result; res(db); };
    req.onerror = () => rej(req.error || new Error('فشل فتح قاعدة البيانات'));
    req.onblocked = () => rej(new Error('قاعدة البيانات مفتوحة في تبويب آخر'));
  });
}
function _req(store, mode, fn) {
  return new Promise((res, rej) => {
    const t = db.transaction(store, mode);
    const r = fn(t.objectStore(store));
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
    t.onabort = () => rej(t.error || new Error('transaction aborted'));
  });
}
const dbGetAll = (s) => _req(s, 'readonly', (o) => o.getAll());
const dbGet = (s, k) => _req(s, 'readonly', (o) => o.get(k));
const dbPut = (s, v) => _req(s, 'readwrite', (o) => o.put(v));
const dbDel = (s, k) => _req(s, 'readwrite', (o) => o.delete(k));
const dbClear = (s) => _req(s, 'readwrite', (o) => o.clear());
async function dbPutMany(store, rows) {
  return new Promise((res, rej) => {
    const t = db.transaction(store, 'readwrite');
    const o = t.objectStore(store);
    rows.forEach((r) => o.put(r));
    t.oncomplete = () => res(true);
    t.onerror = () => rej(t.error);
  });
}
/* one transaction across several stores, so a sale is all-or-nothing */
function dbTx(storeNames, mode, work) {
  return new Promise((res, rej) => {
    const t = db.transaction(storeNames, mode);
    let out;
    try { out = work(t); } catch (e) { try { t.abort(); } catch (_) {} rej(e); return; }
    t.oncomplete = () => res(out);
    t.onerror = () => rej(t.error || new Error('فشل الحفظ'));
    t.onabort = () => rej(t.error || new Error('تم إلغاء الحفظ'));
  });
}

/* ============================================================
   Crypto: PBKDF2 (password -> key), AES-GCM (data)
   ============================================================ */
const PBKDF2_ITERATIONS = 210000;
const enc = new TextEncoder();
const dec = new TextDecoder();
async function pbkdf2Key(password, saltBytes, iterations) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: saltBytes, iterations: iterations || PBKDF2_ITERATIONS, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  );
}
async function aesEncrypt(key, plaintext) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(String(plaintext)));
  return { iv: B64.enc(iv), ct: B64.enc(ct) };
}
async function aesDecrypt(key, box) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: B64.dec(box.iv) }, key, B64.dec(box.ct));
  return dec.decode(pt);
}
async function aesEncryptBytes(key, bytes) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes);
  return { iv: B64.enc(iv), ct: B64.enc(ct) };
}
async function aesDecryptBytes(key, box) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: B64.dec(box.iv) }, key, B64.dec(box.ct));
  return new Uint8Array(pt);
}
async function importDataKey(rawBytes) {
  return crypto.subtle.importKey('raw', rawBytes, { name: 'AES-GCM' }, true, ['encrypt', 'decrypt']);
}
async function exportDataKey(key) { return new Uint8Array(await crypto.subtle.exportKey('raw', key)); }

/* ============================================================
   In-memory app state
   ============================================================ */
const S = {
  dataKey: null,          // CryptoKey (AES-GCM) — never leaves memory
  locked: true,
  route: '#/home',
  data: {
    platforms: [], categories: [], products: [], suppliers: [], purchases: [],
    accounts: [], seats: [], customers: [], orders: [], subscriptions: [], renewals: [], expenses: [],
  },
  meta: {},
  ui: { orderSeat: null, orderProduct: null, orderCustomer: null, productLogo: null, filter: 'all', custQuery: '', followFilter: 'd3' },
};
const STORES = Object.keys(STORE_DEFS).filter((s) => s !== 'meta');
async function loadAll() {
  for (const s of STORES) S.data[s] = await dbGetAll(s);
  const metas = await dbGetAll('meta');
  S.meta = {};
  metas.forEach((m) => { S.meta[m.key] = m.value; });
}
async function setMeta(key, value) { S.meta[key] = value; await dbPut('meta', { key, value }); }
