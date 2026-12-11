/* ============================================================
   UI shell: icons, router, topbar, bottom nav, sheets, toast
   ============================================================ */
const ICON = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  orders: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 8.2a3 3 0 0 1 0 5.6M18 20c0-2.6-.9-4.4-2.4-5.4"/>',
  subs: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v4h-4"/><path d="M12 8v4l2.5 2"/>',
  more: '<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  back: '<path d="M9 5l7 7-7 7"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  share: '<path d="M12 16V4"/><path d="M8 8l4-4 4 4"/><path d="M5 14v6h14v-6"/>',
  download: '<path d="M12 4v12"/><path d="M8 12l4 4 4-4"/><path d="M5 20h14"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>',
  edit: '<path d="M4 20h4l10-10-4-4L4 16z"/><path d="M14 6l4 4"/>',
  whatsapp: '<path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.6-4A8 8 0 1 1 20 11.5z"/><path d="M8.6 9.2c.2-.6.5-.6.8-.6h.6c.2 0 .4 0 .6.5l.7 1.6c.1.2 0 .4-.1.6l-.4.5c-.1.2-.2.3 0 .6.4.7 1.4 1.7 2.3 2 .3.1.4.1.6-.1l.5-.6c.2-.2.4-.2.6-.1l1.6.8c.3.1.4.3.4.5 0 .9-.6 1.7-1.6 1.8-.9.1-2-.2-3.5-1-1.4-.8-2.6-2.2-3.1-3.4-.4-1-.3-2.1-.1-2.6z"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  box: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
  tag: '<path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8" cy="8" r="1.4"/>',
  truck: '<rect x="3" y="7" width="11" height="9" rx="1.5"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.8"/><circle cx="17.5" cy="18" r="1.8"/>',
  key: '<circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M17 17l2-2M14 14l2-2"/>',
  db: '<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6"/><path d="M4.5 12v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6"/>',
  chart: '<path d="M4 20V6M4 20h16"/><path d="M8 20v-6M12.5 20V9M17 20v-9"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
  camera: '<rect x="3" y="7" width="18" height="13" rx="3"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8.5 7l1.2-2h4.6L15.5 7"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v4h-4"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5h10"/>',
};
const svg = (name, cls) => '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + (ICON[name] || '') + '</svg>';

/* ---------- toast ---------- */
let toastTimer = null;
function toast(msg, ms) {
  const root = $('#toast');
  root.innerHTML = '<div>' + esc(msg) + '</div>';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { root.innerHTML = ''; }, ms || 2400);
}

/* ---------- bottom sheets (dialogs) ---------- */
let sheetStack = [];
function openSheet(html, opts) {
  opts = opts || {};
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = '<div class="sheet" role="dialog" aria-modal="true">' + html + '</div>';
  wrap.addEventListener('click', (e) => { if (e.target === wrap && !opts.sticky) closeSheet(); });
  $('#modal-root').appendChild(wrap);
  sheetStack.push(wrap);
  const first = wrap.querySelector('input,textarea,select');
  if (first && opts.focus !== false) setTimeout(() => first.focus(), 60);
  return wrap;
}
function closeSheet() {
  const w = sheetStack.pop();
  if (w) w.remove();
}
function closeAllSheets() { while (sheetStack.length) closeSheet(); }

/* confirm / prompt helpers */
function askConfirm(title, text, okLabel, onOk, danger) {
  const w = openSheet(
    '<h2>' + esc(title) + '</h2><p class="sheet-sub">' + esc(text) + '</p>' +
    '<div class="sheet-actions"><button class="btn ghost" data-act="sheet-close">إلغاء</button>' +
    '<button class="btn ' + (danger ? 'danger' : '') + '" data-act="sheet-ok">' + esc(okLabel || 'تأكيد') + '</button></div>'
  );
  w.querySelector('[data-act="sheet-ok"]').addEventListener('click', async () => { closeSheet(); await onOk(); });
  w.querySelector('[data-act="sheet-close"]').addEventListener('click', () => closeSheet());
  return w;
}
function askText(title, sub, label, value, okLabel, onOk, opts) {
  opts = opts || {};
  const w = openSheet(
    '<h2>' + esc(title) + '</h2>' + (sub ? '<p class="sheet-sub">' + esc(sub) + '</p>' : '') +
    '<form data-form="sheet-text"><div class="field"><label>' + esc(label) + '</label>' +
    (opts.multiline
      ? '<textarea name="value" placeholder="' + esc(opts.placeholder || '') + '">' + esc(value || '') + '</textarea>'
      : '<input name="value" type="' + (opts.type || 'text') + '" value="' + esc(value || '') + '" placeholder="' + esc(opts.placeholder || '') + '" ' + (opts.inputmode ? 'inputmode="' + opts.inputmode + '"' : '') + '>') +
    '</div><div class="sheet-actions"><button type="button" class="btn ghost" data-act="sheet-close">إلغاء</button>' +
    '<button type="submit" class="btn">' + esc(okLabel || 'حفظ') + '</button></div></form>'
  );
  w.querySelector('[data-act="sheet-close"]').addEventListener('click', () => closeSheet());
  w.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = e.target.value.value;
    if (opts.required !== false && !String(v).trim()) { toast('اكتب قيمة أولاً'); return; }
    closeSheet();
    await onOk(v);
  });
  return w;
}

/* ---------- router ---------- */
const TABS = [
  { id: 'home', route: '#/home', label: 'الرئيسية', icon: 'home' },
  { id: 'orders', route: '#/orders', label: 'الطلبات', icon: 'orders' },
  { id: 'customers', route: '#/customers', label: 'العملاء', icon: 'users' },
  { id: 'subs', route: '#/subs', label: 'الاشتراكات', icon: 'subs' },
  { id: 'more', route: '#/more', label: 'المزيد', icon: 'more' },
];
function parseHash() {
  const h = (location.hash || '#/home').replace(/^#\/?/, '');
  const parts = h.split('/').filter(Boolean);
  const full = parts.join('/');
  return { name: VIEWS[full] ? full : (parts[0] || 'home'), arg: parts[1] || null };
}
function go(route) {
  if (location.hash === route) { render(); window.scrollTo(0, 0); }
  else location.hash = route;
}
function render() {
  if (S.locked) { renderLock(); return; }
  closeAllSheets();
  const { name, arg } = parseHash();
  const view = VIEWS[name] || VIEWS.home;
  const out = view(arg) || {};
  const app = $('#app');
  app.classList.remove('hidden');
  $('#lock').classList.add('hidden');
  $('#topbar').innerHTML = topbarHTML(out);
  $('#view').innerHTML = out.body || '';
  $('#tabbar').innerHTML = tabbarHTML(out.tab || String(name).split('/')[0]);
  const fab = $('#fab');
  if (out.fab) { fab.className = 'fab'; fab.innerHTML = svg(out.fab.icon || 'plus'); fab.dataset.act = out.fab.act; fab.dataset.id = out.fab.id || ''; fab.setAttribute('aria-label', out.fab.label || 'إضافة'); }
  else fab.className = 'fab hidden';
  if (out.after) setTimeout(out.after, 0);
  window.scrollTo(0, 0);
}
function topbarHTML(out) {
  if (!out || out.bare) return '';
  const back = out.back ? '<button class="back" data-act="go" data-route="' + esc(out.back) + '" aria-label="رجوع">' + svg('back') + '</button>' : '';
  return back + '<h1>' + esc(out.title || '') + (out.sub ? '<span class="sub">' + esc(out.sub) + '</span>' : '') + '</h1>' + (out.actions || '');
}
function tabbarHTML(active) {
  return TABS.map((t) =>
    '<button data-act="go" data-route="' + t.route + '" class="' + (active === t.id ? 'active' : '') + '">' + svg(t.icon) + '<span>' + t.label + '</span></button>'
  ).join('');
}

/* ---------- shared bits ---------- */
function emptyBox(text, icon) {
  return '<div class="empty">' + svg(icon || 'box') + '<div>' + esc(text) + '</div></div>';
}
function statusChip(status) {
  const map = { 'جديد': 'chip', 'قيد التنفيذ': 'chip gold', 'مكتمل': 'chip ok', 'ملغي': 'chip red' };
  return '<span class="' + (map[status] || 'chip gray') + '">' + esc(status) + '</span>';
}
function subChip(sub) {
  if (sub.cancelled) return '<span class="chip red">ملغي</span>';
  const d = daysLeft(sub.endAt);
  if (d < 0) return '<span class="chip gray">منتهي</span>';
  if (d <= 2) return '<span class="chip gold">ينتهي بعد ' + (d === 0 ? 'اليوم' : d === 1 ? 'يوم' : d + ' أيام') + '</span>';
  return '<span class="chip ok">نشط · ' + d + ' يوم</span>';
}
const byId = (store, id) => (S.data[store] || []).find((x) => x.id === id);
const productName = (id) => { const p = byId('products', id); return p ? p.name : 'منتج محذوف'; };
const customerName = (id) => { const c = byId('customers', id); return c ? c.name : 'عميل محذوف'; };
const platformOf = (productId) => { const p = byId('products', productId); const pl = p && byId('platforms', p.platformId); return pl ? pl.name : ''; };
const catOf = (productId) => { const p = byId('products', productId); const c = p && byId('categories', p.categoryId); return c ? c.name : ''; };

/* seats */
const seatsOf = (accountId) => S.data.seats.filter((s) => s.accountId === accountId && !s.releasedAt);
const freeSeatsOfAccount = (accountId) => {
  const acc = byId('accounts', accountId);
  if (!acc) return [];
  const taken = new Set(seatsOf(accountId).map((s) => s.index));
  const out = [];
  for (let i = 1; i <= acc.seatsTotal; i++) if (!taken.has(i)) out.push(i);
  return out;
};
const accountsOfProduct = (productId) => S.data.accounts.filter((a) => a.productId === productId);
const freeSeatsOfProduct = (productId) => accountsOfProduct(productId).reduce((n, a) => n + freeSeatsOfAccount(a.id).length, 0);
const productHasSeats = (productId) => accountsOfProduct(productId).length > 0;

/* money rollups */
function orderTotalPaid() { return S.data.orders.filter((o) => o.status !== 'ملغي').reduce((n, o) => n + num(o.total), 0); }
function customerPaid(customerId) { return S.data.orders.filter((o) => o.customerId === customerId && o.status !== 'ملغي').reduce((n, o) => n + num(o.total), 0); }
function activeSubs() { return S.data.subscriptions.filter((s) => !s.cancelled && daysLeft(s.endAt) >= 0); }
function expiringSubs(days) { return S.data.subscriptions.filter((s) => !s.cancelled && daysLeft(s.endAt) >= 0 && daysLeft(s.endAt) <= (days == null ? 2 : days)).sort((a, b) => a.endAt.localeCompare(b.endAt)); }
function needsBackup() {
  const last = S.meta.lastBackupAt;
  if (!last) return true;
  return daysBetween(String(last).slice(0, 10), todayISO()) >= 7;
}
