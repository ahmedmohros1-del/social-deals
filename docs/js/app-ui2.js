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
  if (out.fab) { fab.className = 'fab'; fab.innerHTML = svg(out.fab.icon || 'plus'); fab.dataset.act = out.fab.act; fab.dataset.id = out.fab.id || ''; fab.dataset.route = out.fab.route || ''; fab.setAttribute('aria-label', out.fab.label || 'إضافة'); }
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
