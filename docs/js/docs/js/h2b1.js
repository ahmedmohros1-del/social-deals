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
