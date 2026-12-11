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
const productName = (id) => { const p = byId('products', id); return p ? p.name : 'خدمة محذوفة'; };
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
