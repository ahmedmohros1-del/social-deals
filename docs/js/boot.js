/* ============================================================
   Boot: lock screen, setup, unlock, event wiring
   ============================================================ */
function lockApp() {
  S.locked = true;
  S.dataKey = null;
  S.data = { platforms: [], categories: [], products: [], suppliers: [], purchases: [], accounts: [], seats: [], customers: [], orders: [], subscriptions: [], renewals: [] };
  closeAllSheets();
  render();
}

async function vaultExists() {
  const rec = await dbGet('meta', 'vault');
  return !!rec;
}

function renderLock(mode, errText) {
  const app = $('#app'); if (app) app.classList.add('hidden');
  const fab = $('#fab'); if (fab) fab.classList.add('hidden');
  const lock = $('#lock');
  lock.classList.remove('hidden');
  const isSetup = mode === 'setup';
  lock.innerHTML =
    '<div class="brand"><div class="logo">SD</div><h1>' + (isSetup ? 'إنشاء كلمة المرور' : 'Social Deals') + '</h1>' +
    '<p>' + (isSetup ? 'كلمة المرور دي بتحمي كل بياناتك' : 'اكتب كلمة المرور لفتح التطبيق') + '</p></div>' +
    '<div class="box">' +
    (errText ? '<div class="warn red" style="margin-bottom:12px">' + esc(errText) + '</div>' : '') +
    '<form data-form="' + (isSetup ? 'setup' : 'unlock') + '">' +
    '<div class="field"><label>كلمة المرور</label><input name="pw" type="password" inputmode="text" autocomplete="current-password" required></div>' +
    (isSetup ? '<div class="field"><label>تأكيد كلمة المرور</label><input name="pw2" type="password" required></div>' : '') +
    '<button class="btn block" type="submit">' + (isSetup ? 'إنشاء وفتح' : 'فتح') + '</button>' +
    '</form>' +
    '</div>';
}

async function initApp() {
  try {
    await openDB();
  } catch (e) {
    $('#lock').innerHTML = '<div class="box"><div class="warn red">' + esc(e.message) + '</div></div>';
    return;
  }
  const has = await vaultExists();
  renderLock(has ? 'unlock' : 'setup');
}

FORMS['setup'] = async function (form) {
  const pw = form.pw.value;
  if (pw.length < 4) { renderLock('setup', 'كلمة المرور 4 حروف على الأقل'); return; }
  if (pw !== form.pw2.value) { renderLock('setup', 'كلمتا المرور مش متطابقتين'); return; }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const kek = await pbkdf2Key(pw, salt, PBKDF2_ITERATIONS);
  const raw = crypto.getRandomValues(new Uint8Array(32));       // the data key
  const wrapped = await aesEncryptBytes(kek, raw);
  await dbPut('meta', { key: 'vault', value: { salt: B64.enc(salt), iterations: PBKDF2_ITERATIONS, wrapped } });
  S.dataKey = await importDataKey(raw);
  await loadAll();
  S.locked = false;
  location.hash = '#/home';
  render();
};

FORMS['unlock'] = async function (form) {
  const rec = await dbGet('meta', 'vault');
  if (!rec) { renderLock('setup'); return; }
  try {
    const kek = await pbkdf2Key(form.pw.value, B64.dec(rec.value.salt), rec.value.iterations);
    const raw = await aesDecryptBytes(kek, rec.value.wrapped);
    S.dataKey = await importDataKey(raw);
    await loadAll();
    S.locked = false;
    render();
  } catch (e) {
    renderLock('unlock', 'كلمة المرور غلط');
  }
};

/* ---------- global wiring ---------- */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act;
  const fn = ACTIONS[act];
  if (!fn) return;
  e.preventDefault();
  try { fn(b.dataset, b, e); } catch (err) { showError(err); }
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  const fn = FORMS[f.dataset.form];
  if (!fn) return;
  Promise.resolve(fn(f)).catch(showError);
});
document.addEventListener('input', (e) => {
  const t = e.target;
  if (!t || !t.id) return;
  if (t.id === 'f_product' || t.id === 'f_qty' || t.id === 'f_discount' || t.id === 'f_paid') {
    if (t.id === 'f_product') orderRefresh(); else orderCalc();
  }
  if (t.id === 'custSearch') {
    const q = t.value.trim();
    S.ui.custQuery = q;
    $$('#view .item').forEach((row) => {
      row.classList.toggle('hidden', !!q && !row.textContent.includes(q));
    });
  }
});
document.addEventListener('change', (e) => {
  if (!e.target) return;
  if (e.target.id === 'f_product') orderRefresh();
  if (e.target.id === 'f_customer') updatePickerViews();
});
window.addEventListener('hashchange', () => {
  if (S.locked) return;
  render();
});

/* auto-lock after 5 minutes in the background */
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (!S.locked && hiddenAt && Date.now() - hiddenAt > 5 * 60 * 1000) lockApp();
  hiddenAt = 0;
});

/* ---------- visible error screen (never shows vault contents) ---------- */
function showError(err) {
  const msg = (err && (err.message || String(err))) || 'خطأ غير معروف';
  const stack = (err && err.stack) ? String(err.stack).split('\n').slice(0, 6).join('\n') : '';
  openSheet('<h2>حصل خطأ</h2><p class="sheet-sub">مش بياناتك. ابعتلنا النص ده لو تكرر.</p>' +
    '<div class="card tight" style="background:var(--bg2)"><div class="small b">' + esc(msg) + '</div>' +
    '<div class="tiny muted" style="white-space:pre-wrap;margin-top:6px">' + esc(stack) + '</div></div>' +
    '<div class="sheet-actions"><button class="btn ghost" data-act="sheet-close">إغلاق</button>' +
    '<button class="btn" data-act="copy-error">' + svg('copy') + ' نسخ</button></div>');
  S.ui.lastError = msg + '\n' + stack;
}
ACTIONS['copy-error'] = async () => {
  try { await navigator.clipboard.writeText(S.ui.lastError || ''); toast('تم النسخ'); }
  catch (e) { toast('النسخ مش متاح، صوّر الشاشة'); }
};
window.addEventListener('error', (e) => { if (!S.locked) showError(e.error || new Error(e.message)); });

/* ---------- service worker (only on a real https origin) ---------- */
/* ---------- "new version" prompt ---------- */
function showUpdateBar() {
  if (document.getElementById('updateBar')) return;
  const el = document.createElement('div');
  el.id = 'updateBar';
  el.className = 'updatebar';
  el.innerHTML = '<span>فيه نسخة جديدة من التطبيق</span><button type="button" id="updateNow">حدّث دلوقتي</button>';
  document.body.appendChild(el);
  el.querySelector('#updateNow').addEventListener('click', () => { location.reload(); });
}
let hadController = !!navigator.serviceWorker.controller;
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then((reg) => {
      setTimeout(() => { reg.update().catch(() => {}); }, 4000);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        if (!w) return;
        w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdateBar(); });
      });
    }).catch(() => { /* offline install is optional */ });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController) showUpdateBar();
      hadController = true;
    });
  });
}

/* ---------- start ---------- */
window.__SP__ = { S, ACTIONS, FORMS, go, render, loadAll, dbGetAll, orderRefresh, invoiceBlobs, drawInvoice, waNumber, nextOrderNumber };
initApp();
