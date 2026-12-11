/* Social Deals — interface shell */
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
