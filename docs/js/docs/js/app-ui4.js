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
