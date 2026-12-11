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
