/* ============================================================
   Actions: every button in the app lands here
   ============================================================ */
const ACTIONS = {};
const FORMS = {};

/* ---------- navigation ---------- */
ACTIONS['go'] = (d) => go(d.route);
ACTIONS['sheet-close'] = () => closeSheet();
ACTIONS['lock'] = () => lockApp();
ACTIONS['order-filter'] = (d) => { S.ui.filter = d.k; render(); };
ACTIONS['sub-filter'] = (d) => { S.ui.subFilter = d.k; render(); };
ACTIONS['follow-filter'] = (d) => { S.ui.followFilter = d.k; render(); };
ACTIONS['sub-snooze'] = (d) => {
  const sub = byId('subscriptions', d.id); if (!sub) return;
  const next = new Date(); next.setDate(next.getDate() + 3);
  dbPut('subscriptions', Object.assign({}, sub, { snoozedUntil: todayISO(next) }))
    .then(() => loadAll()).then(() => { render(); toast('هيتأجل 3 أيام'); });
};
ACTIONS['order-pay'] = (d) => {
  const o = byId('orders', d.id); if (!o) return;
  const left = owesOf(o);
  openSheet('<h2>تسجيل دفع</h2><p class="sheet-sub">' + esc(customerName(o.customerId)) + ' · متبقي ' + money(left) + '</p>' +
    '<form data-form="order-pay" data-id="' + o.id + '">' +
    '<div class="field"><label>المبلغ المدفوع</label><input name="amount" type="number" inputmode="decimal" min="0" step="0.5" value="' + num(left) + '"></div>' +
    '<div class="sheet-actions"><button type="button" class="btn ghost" data-act="sheet-close">إلغاء</button>' +
    '<button type="submit" class="btn">حفظ</button></div></form>');
};
FORMS['order-pay'] = async function (form) {
  const o = byId('orders', form.dataset.id); if (!o) return;
  const amount = Math.min(num(form.amount.value), owesOf(o));
  if (amount <= 0) { toast('اكتب مبلغ صحيح'); return; }
  const paid = orderPaidOf(o) + amount;
  const payments = (o.payments || []).concat([{ at: new Date().toISOString(), amount }]);
  const status = paid >= num(o.total) ? 'مكتمل' : o.status;
  await dbPut('orders', Object.assign({}, o, { paid, payments, status }));
  await loadAll(); closeSheet(); render(); toast('تم تسجيل ' + money(amount));
};
ACTIONS['wa-order'] = (d) => {
  const o = byId('orders', d.id); if (!o) return;
  const c = byId('customers', o.customerId);
  if (!c || !c.phone) { toast('مفيش رقم للعميل'); return; }
  const msg = 'أهلاً ' + c.name + '، فاضل ' + money(owesOf(o)) + ' على طلب ' + o.number + '.';
  askText('رسالة واتساب', c.name + ' · ' + o.number, 'عدّل الرسالة قبل الإرسال', msg, 'فتح واتساب', (v) => openWhatsApp(c.phone, v), { multiline: true });
};
ACTIONS['expense-new'] = () => expenseSheet(null);
ACTIONS['expense-edit'] = (d) => expenseSheet(byId('expenses', d.id));
function expenseSheet(existing) {
  const e = existing || { date: todayISO(), amount: '', note: '' };
  openSheet('<h2>' + (existing ? 'تعديل مصروف' : 'مصروف جديد') + '</h2>' +
    '<form data-form="expense-save" data-id="' + (existing ? existing.id : '') + '">' +
    '<div class="field"><label>المبلغ</label><input name="amount" type="number" inputmode="decimal" min="0" step="0.5" value="' + num(e.amount) + '" required></div>' +
    '<div class="field"><label>البيان</label><input name="note" type="text" value="' + esc(e.note || '') + '" placeholder="مثال: تجديد حسابات"></div>' +
    '<div class="field"><label>التاريخ</label><input name="date" type="date" value="' + esc(e.date) + '"></div>' +
    '<div class="sheet-actions"><button type="button" class="btn ghost" data-act="sheet-close">إلغاء</button>' +
    '<button type="submit" class="btn">حفظ</button></div></form>' +
    (existing ? '<div class="spacer"></div><button class="btn danger block" data-act="expense-delete" data-id="' + existing.id + '">حذف المصروف</button>' : ''));
}
FORMS['expense-save'] = async function (form) {
  const id = form.dataset.id;
  const row = Object.assign({}, id ? byId('expenses', id) : { id: uid(), createdAt: new Date().toISOString() }, {
    amount: num(form.amount.value), note: form.note.value.trim(), date: form.date.value || todayISO(),
  });
  await dbPut('expenses', row); await loadAll(); closeSheet(); render(); toast('تم الحفظ');
};
ACTIONS['expense-delete'] = (d) => {
  const e = byId('expenses', d.id); if (!e) return;
  askConfirm('حذف المصروف؟', money(e.amount), 'حذف', async () => {
    await dbDel('expenses', e.id); await loadAll(); closeSheet(); render(); toast('تم الحذف');
  }, true);
};
ACTIONS['pick-seat'] = (d) => {
  S.ui.orderSeat = { accountId: d.acc, index: Number(d.i) };
  orderRefresh();
};

/* ---------- order numbers ---------- */
async function nextOrderNumber() {
  const seq = num(S.meta.orderSeq || 0) + 1;
  await setMeta('orderSeq', seq);
  return 'SP-' + String(seq).padStart(4, '0');
}

/* ---------- orders ---------- */
FORMS['order-save'] = async function (form) {
  const customerId = form.customerId.value;
  const productId = form.productId.value;
  const p = byId('products', productId);
  if (!customerId) { toast('اختار عميل الأول'); return; }
  if (!p) { toast('اختار خدمة'); return; }
  let qty = Math.max(1, clampInt(form.qty.value, 1, 9999));
  const disc = Math.max(0, num(form.discount.value));
  const hasSeats = productHasSeats(productId);
  let seatData = null;
  if (hasSeats) {
    if (!S.ui.orderSeat) { toast('اختار مكان فاضي في حساب'); return; }
    const acc = byId('accounts', S.ui.orderSeat.accountId);
    if (!acc || acc.productId !== productId) { toast('المكان مش تابع للخدمة'); return; }
    if (seatsOf(acc.id).some((s) => s.index === S.ui.orderSeat.index)) { toast('المكان ده اتباع خلاص'); return; }
    qty = 1;
    seatData = { accountId: acc.id, index: S.ui.orderSeat.index };
  } else if (num(p.qty) < qty) {
    toast('عدد الحسابات المتاحة ' + num(p.qty) + ' بس'); return;
  }
  const unit = num(p.salePrice);
  const subtotal = unit * qty;
  const total = Math.max(0, subtotal - disc);
  const number = await nextOrderNumber();
  const now = new Date().toISOString();
  const paidNow = (form.paid && form.paid.value !== '') ? Math.min(total, Math.max(0, num(form.paid.value))) : total;
  const order = {
    id: uid(), number, customerId,
    items: [{ productId, name: p.name, qty, unitPrice: unit, unitCost: num(p.purchasePrice), lineTotal: subtotal }],
    subtotal, discount: disc, total,
    paymentMethod: form.paymentMethod.value,
    dueAt: addDays(todayISO(), num(p.durationDays) || 7),
    status: form.status.value,
    paid: paidNow,
    payments: paidNow > 0 ? [{ at: now, amount: paidNow }] : [],
    notes: (form.notes.value || '').trim(),
    createdAt: now,
  };
  const seat = seatData ? { id: uid(), accountId: seatData.accountId, productId, index: seatData.index, orderId: order.id, customerId, soldAt: now } : null;
  if (seat) order.seatId = seat.id;

  const sub = (p.durationDays > 0) ? {
    id: uid(), orderId: order.id, customerId, productId,
    seatId: seat ? seat.id : null,
    startAt: todayISO(), endAt: addDays(todayISO(), num(p.durationDays) || 30),
    createdAt: now, cancelled: false,
  } : null;

  const cust = byId('customers', customerId);
  const updatedCust = cust ? Object.assign({}, cust, { firstPurchaseAt: cust.firstPurchaseAt || todayISO() }) : null;
  const updatedProduct = Object.assign({}, p, { qty: hasSeats ? num(p.qty) : Math.max(0, num(p.qty) - qty) });

  await dbTx(['orders', 'seats', 'subscriptions', 'customers', 'products'], 'readwrite', (t) => {
    t.objectStore('orders').put(order);
    if (seat) t.objectStore('seats').put(seat);
    if (sub) t.objectStore('subscriptions').put(sub);
    if (updatedCust) t.objectStore('customers').put(updatedCust);
    t.objectStore('products').put(updatedProduct);
  });
  await loadAll();
  S.ui.orderSeat = null;
  toast('تم حفظ الطلب ' + number);
  go('#/order/' + order.id);
};

ACTIONS['order-edit-status'] = (d) => {
  const o = byId('orders', d.id);
  if (!o) return;
  const opts = ['جديد', 'قيد التنفيذ', 'مكتمل', 'ملغي'].map((st) =>
    '<option' + (o.status === st ? ' selected' : '') + '>' + st + '</option>').join('');
  openSheet('<h2>تعديل الطلب</h2><p class="sheet-sub">' + esc(o.number) + ' · ' + esc(customerName(o.customerId)) + '</p>' +
    '<form data-form="order-edit" data-id="' + o.id + '">' +
    '<div class="field"><label>الحالة</label><select name="status">' + opts + '</select></div>' +
    '<div class="field"><label>ملاحظات</label><textarea name="notes" placeholder="اختياري">' + esc(o.notes || '') + '</textarea></div>' +
    '<div class="sheet-actions"><button type="button" class="btn ghost" data-act="sheet-close">إلغاء</button>' +
    '<button type="submit" class="btn">حفظ</button></div></form>' +
    '<div class="spacer"></div><button class="btn danger block" data-act="order-delete" data-id="' + o.id + '">' + svg('trash') + ' حذف الطلب</button>');
};
FORMS['order-edit'] = async function (form) {
  const o = byId('orders', form.dataset.id);
  if (!o) return;
  await applyOrderStatus(o, form.status.value);
  const fresh = byId('orders', o.id);
  if (fresh) await dbPut('orders', Object.assign({}, fresh, { notes: form.notes.value.trim() }));
  await loadAll(); closeSheet(); render(); toast('تم الحفظ');
};
async function applyOrderStatus(o, nextStatus) {
  const wasCancelled = o.status === 'ملغي';
  const nowCancelled = nextStatus === 'ملغي';
  await dbPut('orders', Object.assign({}, o, { status: nextStatus }));
  const sub = S.data.subscriptions.find((s) => s.orderId === o.id);
  if (sub) await dbPut('subscriptions', Object.assign({}, sub, { cancelled: nowCancelled }));
  if (nowCancelled && !wasCancelled && o.seatId) {
    const seat = byId('seats', o.seatId);
    if (seat) await dbPut('seats', Object.assign({}, seat, { releasedAt: new Date().toISOString() }));
  }
  if (!nowCancelled && wasCancelled && o.seatId) {
    const seat = byId('seats', o.seatId);
    if (seat && seat.releasedAt) await dbPut('seats', Object.assign({}, seat, { releasedAt: null }));
  }
  await loadAll();
}
ACTIONS['order-set-status'] = async (d) => {
  const o = byId('orders', d.id);
  if (!o) return;
  await applyOrderStatus(o, d.s);
  closeSheet(); render(); toast('تم التحديث');
};
ACTIONS['order-delete'] = (d) => {
  const o = byId('orders', d.id);
  if (!o) return;
  askConfirm('حذف الطلب ' + o.number + '؟', 'هيتحذف الطلب والاشتراك المرتبط بيه. العملية ملهاش رجوع.', 'حذف', async () => {
    await dbDel('orders', o.id);
    const sub = S.data.subscriptions.find((s) => s.orderId === o.id);
    if (sub) { await dbDel('subscriptions', sub.id); }
    const seats = S.data.seats.filter((s) => s.orderId === o.id);
    for (const s of seats) await dbDel('seats', s.id);
    await loadAll(); go('#/orders'); toast('تم الحذف');
  }, true);
};
ACTIONS['order-for-customer'] = (d) => { go('#/order/new'); setTimeout(() => { const f = $('#f_customer'); if (f) { f.value = d.id; } }, 60); };

/* ---------- customers ---------- */
function customerFormSheet(existing) {
  const c = existing || { name: '', phone: '', notes: '' };
  const w = openSheet('<h2>' + (existing ? 'تعديل عميل' : 'عميل جديد') + '</h2>' +
    '<form data-form="customer-save" data-id="' + (existing ? existing.id : '') + '">' +
    '<div class="field"><label>الاسم</label><input name="name" type="text" value="' + esc(c.name) + '" required></div>' +
    '<div class="field"><label>الهاتف</label><input name="phone" type="tel" inputmode="tel" value="' + esc(c.phone || '') + '" placeholder="01xxxxxxxxx"></div>' +
    '<div class="field"><label>ملاحظات</label><textarea name="notes" placeholder="اختياري">' + esc(c.notes || '') + '</textarea></div>' +
    '<div class="sheet-actions"><button type="button" class="btn ghost" data-act="sheet-close">إلغاء</button>' +
    '<button type="submit" class="btn">حفظ</button></div></form>');
  return w;
}
ACTIONS['customer-new'] = () => customerFormSheet(null);
ACTIONS['customer-edit'] = (d) => customerFormSheet(byId('customers', d.id));
ACTIONS['customer-quick'] = () => customerFormSheet(null);
FORMS['customer-save'] = async function (form) {
  const id = form.dataset.id;
  const name = form.name.value.trim();
  if (!name) { toast('اكتب الاسم'); return; }
  const row = id ? Object.assign({}, byId('customers', id), { name, phone: form.phone.value.trim(), notes: form.notes.value.trim() })
    : { id: uid(), name, phone: form.phone.value.trim(), notes: form.notes.value.trim(), firstPurchaseAt: null, createdAt: new Date().toISOString() };
  await dbPut('customers', row);
  await loadAll();
  closeSheet();
  toast('تم الحفظ');
  if (!id) {
    if (location.hash.startsWith('#/order/new')) { render(); setTimeout(() => { const f = $('#f_customer'); if (f) f.value = row.id; }, 50); }
    else go('#/customer/' + row.id);
  } else render();
};
ACTIONS['customer-delete'] = (d) => {
  const c = byId('customers', d.id); if (!c) return;
  const n = S.data.orders.filter((o) => o.customerId === c.id).length;
  const subs = S.data.subscriptions.filter((x) => x.customerId === c.id).length;
  if (n || subs) {
    askConfirm('مش هينفع يتحذف', 'عليه ' + n + ' طلب و' + subs + ' اشتراك. حذف العميل هيسيب طلبات من غير اسم. احذف الطلبات الأول لو لازم.', 'تمام', () => {});
    return;
  }
  askConfirm('حذف ' + c.name + '؟', 'مفيش طلبات مرتبطة بيه.', 'حذف', async () => {
    await dbDel('customers', c.id); await loadAll(); go('#/customers'); toast('تم الحذف');
  }, true);
};
ACTIONS['customer-note'] = (d) => {
  const c = byId('customers', d.id); if (!c) return;
  askText('ملاحظات العميل', c.name, 'الملاحظات', c.notes || '', 'حفظ', async (v) => {
    await dbPut('customers', Object.assign({}, c, { notes: v })); await loadAll(); render(); toast('تم الحفظ');
  }, { multiline: true, required: false });
};

/* ---------- phone / whatsapp ---------- */
function waNumber(phone) {
  let d = String(phone || '').replace(/[^\d]/g, '');
  if (!d) return '';
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('0')) d = '20' + d.slice(1);
  else if (d.startsWith('1') && d.length === 10) d = '20' + d;
  return d;
}
function openWhatsApp(phone, text) {
  const n = waNumber(phone);
  if (!n) { toast('مفيش رقم صحيح للعميل'); return; }
  const url = 'https://wa.me/' + n + '?text=' + encodeURIComponent(text);
  window.open(url, '_blank', 'noopener');
}
ACTIONS['wa-customer'] = (d) => {
  const c = byId('customers', d.id); if (!c) return;
  askText('رسالة واتساب', c.name, 'نص الرسالة', 'مرحباً ' + c.name + ' 👋', 'فتح واتساب', (v) => openWhatsApp(c.phone, v), { multiline: true });
};

/* ---------- subscriptions ---------- */
ACTIONS['sub-edit'] = (d) => {
  const sub = byId('subscriptions', d.id); if (!sub) return;
  const o = byId('orders', sub.orderId);
  const item = o && (o.items || []).find((it) => it.productId === sub.productId);
  openSheet('<h2>تعديل الاشتراك</h2><p class="sheet-sub">' + esc(customerName(sub.customerId)) + ' · ' + esc(productName(sub.productId)) + '</p>' +
    '<form data-form="sub-save" data-id="' + sub.id + '">' +
    '<div class="grid2"><div class="field"><label>البداية</label><input name="startAt" type="date" value="' + esc(sub.startAt) + '"></div>' +
    '<div class="field"><label>النهاية</label><input name="endAt" type="date" value="' + esc(sub.endAt) + '"></div></div>' +
    (item ? '<div class="field"><label>السعر (ج.م)</label><input name="price" type="number" inputmode="decimal" min="0" step="0.5" value="' + num(item.unitPrice) + '">' +
      '<div class="hint">السعر جزء من الطلب ' + esc(o.number) + '، والتعديل هنا بيحدّث الطلب كمان.</div></div>' : '') +
    '<div class="sheet-actions"><button type="button" class="btn ghost" data-act="sheet-close">إلغاء</button>' +
    '<button type="submit" class="btn">حفظ</button></div></form>' +
    '<div class="spacer"></div><button class="btn danger block" data-act="sub-delete" data-id="' + sub.id + '">' + svg('trash') + ' حذف الاشتراك</button>');
};
FORMS['sub-save'] = async function (form) {
  const sub = byId('subscriptions', form.dataset.id); if (!sub) return;
  const startAt = form.startAt.value || sub.startAt;
  const endAt = form.endAt.value || sub.endAt;
  if (endAt < startAt) { toast('النهاية قبل البداية'); return; }
  await dbPut('subscriptions', Object.assign({}, sub, { startAt, endAt }));
  const o = byId('orders', sub.orderId);
  if (o && form.price) {
    const price = num(form.price.value);
    const items = (o.items || []).map((it) => it.productId === sub.productId
      ? Object.assign({}, it, { unitPrice: price, lineTotal: price * num(it.qty || 1) }) : it);
    const subtotal = items.reduce((n, it) => n + num(it.lineTotal), 0);
    const discount = Math.min(num(o.discount), subtotal);
    await dbPut('orders', Object.assign({}, o, { items, subtotal, discount, total: subtotal - discount }));
  }
  await loadAll(); closeSheet(); render(); toast('تم الحفظ');
};
ACTIONS['sub-renew'] = (d) => {
  const s = byId('subscriptions', d.id); if (!s) return;
  const p = byId('products', s.productId);
  const days = num(p && p.durationDays) || 30;
  const base = daysLeft(s.endAt) > 0 ? s.endAt : todayISO();
  const newEnd = addDays(base, days);
  openSheet('<h2>تجديد الاشتراك</h2><p class="sheet-sub">' + esc(customerName(s.customerId)) + ' · ' + esc(productName(s.productId)) + '</p>' +
    '<form data-form="sub-renew" data-id="' + s.id + '">' +
    '<div class="dl" style="margin-bottom:12px"><dt>ينتهي حالياً</dt><dd>' + fmtDate(s.endAt) + '</dd>' +
    '<dt>بعد التجديد</dt><dd>' + fmtDate(newEnd) + '</dd></div>' +
    '<div class="field"><label>سعر التجديد</label><input name="price" type="number" inputmode="decimal" min="0" step="0.5" value="' + num(p ? p.salePrice : 0) + '"></div>' +
    '<div class="field"><label>ملاحظة</label><input name="note" type="text" placeholder="اختياري"></div>' +
    '<div class="sheet-actions"><button type="button" class="btn ghost" data-act="sheet-close">إلغاء</button>' +
    '<button type="submit" class="btn">تجديد</button></div></form>');
};
FORMS['sub-renew'] = async function (form) {
  const s = byId('subscriptions', form.dataset.id); if (!s) return;
  const p = byId('products', s.productId);
  const days = num(p && p.durationDays) || 30;
  const base = daysLeft(s.endAt) > 0 ? s.endAt : todayISO();
  const startAt = s.endAt;
  const endAt = addDays(base, days);
  const price = num(form.price.value);
  const now = new Date().toISOString();
  const number = await nextOrderNumber();
  const order = {
    id: uid(), number, customerId: s.customerId,
    items: [{ productId: s.productId, name: productName(s.productId), qty: 1, unitPrice: price, unitCost: num(p ? p.purchasePrice : 0), lineTotal: price }],
    subtotal: price, discount: 0, total: price,
    paid: price, payments: [{ at: now, amount: price }],
    dueAt: addDays(todayISO(), days),
    paymentMethod: 'كاش', status: 'مكتمل', notes: 'تجديد',
    createdAt: now, renewalOf: s.id,
  };
  const renewal = { id: uid(), subscriptionId: s.id, customerId: s.customerId, productId: s.productId, startAt, endAt, price, orderId: order.id, note: form.note.value.trim(), createdAt: now };
  await dbTx(['subscriptions', 'renewals', 'orders'], 'readwrite', (t) => {
    t.objectStore('subscriptions').put(Object.assign({}, s, { endAt, cancelled: false }));
    t.objectStore('renewals').put(renewal);
    t.objectStore('orders').put(order);
  });
  await loadAll(); closeSheet(); render(); toast('تم التجديد حتى ' + fmtDate(endAt));
};
ACTIONS['sub-wa'] = (d) => {
  const s = byId('subscriptions', d.id); if (!s) return;
  const c = byId('customers', s.customerId); if (!c) return;
  const msg = 'مرحباً ' + c.name + ' 👋\nاشتراكك في ' + productName(s.productId) + ' بينتهي يوم ' + fmtDate(s.endAt) + '.\nلو تحب تجدد كلمني وأنا أجهزه لك.';
  askText('رسالة تجديد واتساب', c.name + ' · ' + fmtDate(s.endAt), 'عدّل الرسالة قبل الإرسال', msg, 'فتح واتساب', (v) => openWhatsApp(c.phone, v), { multiline: true });
};
ACTIONS['sub-end'] = (d) => {
  const s = byId('subscriptions', d.id); if (!s) return;
  askConfirm('إنهاء الاشتراك الآن؟', 'هيتحول لمنتهي، والمكان يرجع فاضي تاني.', 'إنهاء', async () => {
    await dbPut('subscriptions', Object.assign({}, s, { endAt: addDays(todayISO(), -1) }));
    if (s.seatId) { const seat = byId('seats', s.seatId); if (seat) await dbPut('seats', Object.assign({}, seat, { releasedAt: new Date().toISOString() })); }
    await loadAll(); render(); toast('تم الإنهاء');
  });
};
ACTIONS['sub-delete'] = (d) => {
  const s = byId('subscriptions', d.id); if (!s) return;
  askConfirm('حذف الاشتراك؟', 'هيتحذف من السجلات. الطلب نفسه هيفضل.', 'حذف', async () => {
    await dbDel('subscriptions', s.id);
    if (s.seatId) { const seat = byId('seats', s.seatId); if (seat) await dbDel('seats', seat.id); }
    await loadAll(); go('#/subs'); toast('تم الحذف');
  }, true);
};

/* ---------- products ---------- */
FORMS['product-save'] = async function (form) {
  const id = form.dataset.id;
  const name = form.name.value.trim();
  if (!name) { toast('اكتب اسم الخدمة'); return; }
  const base = id ? byId('products', id) : { id: uid(), createdAt: new Date().toISOString() };
  const row = Object.assign({}, base, {
    name,
    platformId: form.platformId.value || '',
    categoryId: form.categoryId.value || '',
    purchasePrice: num(form.purchasePrice.value),
    salePrice: num(form.salePrice.value),
    durationDays: Math.max(1, clampInt(form.durationDays.value, 1, 3650)),
    qty: Math.max(0, clampInt(form.qty.value, 0, 100000)),
    active: !!form.active.checked,
    logo: S.ui.productLogo !== null ? S.ui.productLogo : (base.logo || null),
  });
  await dbPut('products', row);
  S.ui.productLogo = null;
  const back = S.ui.returnTo || '#/products';
  S.ui.returnTo = null;
  await loadAll(); go(back); toast('تم حفظ الخدمة');
};
ACTIONS['product-edit'] = (d) => go('#/product/' + d.id);
ACTIONS['order-add-service'] = () => { S.ui.returnTo = '#/order/new'; go('#/product/new'); };
ACTIONS['product-delete'] = (d) => {
  const p = byId('products', d.id); if (!p) return;
  const orders = S.data.orders.filter((o) => (o.items || []).some((it) => it.productId === p.id)).length;
  const subs = S.data.subscriptions.filter((x) => x.productId === p.id).length;
  const accs = S.data.accounts.filter((a) => a.productId === p.id).length;
  const buys = S.data.purchases.filter((b) => b.productId === p.id).length;
  if (orders || subs || accs || buys) {
    const bits = [];
    if (orders) bits.push(orders + ' طلب');
    if (subs) bits.push(subs + ' اشتراك');
    if (accs) bits.push(accs + ' حساب مشترك');
    if (buys) bits.push(buys + ' عملية شراء');
    askConfirm('مش هينفع تتحذف', 'الخدمة مستخدمة في ' + bits.join(' · ') + '. تقدر تقفلها من «متاح للبيع» بدل الحذف، أو تحذف المرتبط بيها الأول.', 'تمام', () => {});
    return;
  }
  askConfirm('حذف ' + p.name + '؟', 'الخدمة هتتشال من القائمة نهائي.', 'حذف', async () => {
    await dbDel('products', p.id); await loadAll(); go('#/products'); toast('تم الحذف');
  }, true);
};
ACTIONS['pick-logo'] = () => { const i = $('#logoInput'); if (i) i.click(); };
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t && t.id === 'logoInput' && t.files && t.files[0]) {
    const f = t.files[0];
    if (!/^image\//.test(f.type)) { toast('اختار صورة'); return; }
    const r = new FileReader();
    r.onload = () => {
      S.ui.productLogo = String(r.result);
      const prev = $('#logoPreview');
      if (prev) {
        if (prev.tagName === 'IMG') prev.src = S.ui.productLogo;
        else prev.outerHTML = '<img id="logoPreview" src="' + S.ui.productLogo + '" alt="">';
      }
      toast('تم اختيار الشعار، اضغط حفظ');
    };
    r.readAsDataURL(f);
  }
  if (t && t.id === 'importFile' && t.files && t.files[0]) importBackupFile(t.files[0]);
});

/* ---------- platforms & categories ---------- */
ACTIONS['platform-new'] = () => platformSheet(null);
ACTIONS['platform-edit'] = (d) => platformSheet(byId('platforms', d.id));
ACTIONS['platform-quick'] = () => platformSheet(null, true);
function platformSheet(existing, quick) {
  const p = existing || { name: '', logo: null };
  const w = openSheet('<h2>' + (existing ? 'تعديل منصة' : 'منصة جديدة') + '</h2>' +
    '<form data-form="platform-save" data-id="' + (existing ? existing.id : '') + '" data-quick="' + (quick ? '1' : '') + '">' +
    '<div class="field"><label>اسم المنصة</label><input name="name" type="text" value="' + esc(p.name) + '" placeholder="Netflix, Shahid, Spotify..." required></div>' +
    '<div class="sheet-actions"><button type="button" class="btn ghost" data-act="sheet-close">إلغاء</button>' +
    '<button type="submit" class="btn">حفظ</button></div></form>');
  if (existing) {
    w.querySelector('.sheet').insertAdjacentHTML('beforeend',
      '<button class="btn danger block" style="margin-top:10px" data-act="platform-delete" data-id="' + existing.id + '">حذف المنصة</button>');
  }
  return w;
}
FORMS['platform-save'] = async function (form) {
  const id = form.dataset.id;
  const name = form.name.value.trim();
  if (!name) { toast('اكتب اسم المنصة'); return; }
  const row = id ? Object.assign({}, byId('platforms', id), { name }) : { id: uid(), name, logo: null, createdAt: new Date().toISOString() };
  await dbPut('platforms', row); await loadAll(); closeSheet(); render();
  if (form.dataset.quick === '1') { const sel = $('#f_platform'); if (sel) sel.value = row.id; }
  toast('تم الحفظ');
};
ACTIONS['platform-delete'] = (d) => {
  const p = byId('platforms', d.id); if (!p) return;
  const n = S.data.products.filter((x) => x.platformId === p.id).length;
  if (n) {
    askConfirm('مش هينفع تتحذف', n + ' خدمة مربوطة بالمنصة دي. غيّر منصتهم الأول أو سيبها.', 'تمام', () => {});
    return;
  }
  askConfirm('حذف منصة ' + p.name + '؟', 'مفيش خدمات مربوطة بيها.', 'حذف', async () => {
    await dbDel('platforms', p.id); await loadAll(); closeSheet(); render(); toast('تم الحذف');
  }, true);
};
ACTIONS['category-new'] = () => categorySheet(null);
ACTIONS['category-edit'] = (d) => categorySheet(byId('categories', d.id));
ACTIONS['category-quick'] = () => categorySheet(null, true);
function categorySheet(existing, quick) {
  return openSheet('<h2>' + (existing ? 'تعديل تصنيف' : 'تصنيف جديد') + '</h2>' +
    '<form data-form="category-save" data-id="' + (existing ? existing.id : '') + '" data-quick="' + (quick ? '1' : '') + '">' +
    '<div class="field"><label>اسم التصنيف</label><input name="name" type="text" value="' + esc(existing ? existing.name : '') + '" placeholder="أفلام، موسيقى، تعليم..." required></div>' +
    '<div class="sheet-actions"><button type="button" class="btn ghost" data-act="sheet-close">إلغاء</button>' +
    '<button type="submit" class="btn">حفظ</button></div></form>');
}
FORMS['category-save'] = async function (form) {
  const id = form.dataset.id;
  const name = form.name.value.trim();
  if (!name) { toast('اكتب اسم التصنيف'); return; }
  const row = id ? Object.assign({}, byId('categories', id), { name }) : { id: uid(), name, createdAt: new Date().toISOString() };
  await dbPut('categories', row); await loadAll(); closeSheet(); render();
  if (form.dataset.quick === '1') { const sel = $('#f_category'); if (sel) sel.value = row.id; }
  toast('تم الحفظ');
};
ACTIONS['category-delete'] = (d) => {
  const c = byId('categories', d.id); if (!c) return;
  const n = S.data.products.filter((x) => x.categoryId === c.id).length;
  if (n) {
    askConfirm('مش هينفع يتحذف', n + ' خدمة في التصنيف ده. غيّر تصنيفهم الأول أو سيبهم.', 'تمام', () => {});
    return;
  }
  askConfirm('حذف تصنيف ' + c.name + '؟', 'مفيش خدمات في التصنيف ده.', 'حذف', async () => {
    await dbDel('categories', c.id); await loadAll(); render(); toast('تم الحذف');
  }, true);
};

/* ---------- suppliers & purchases ---------- */
ACTIONS['supplier-new'] = () => supplierSheet(null);
ACTIONS['supplier-edit'] = (d) => supplierSheet(byId('suppliers', d.id));
function supplierSheet(existing) {
  const s = existing || { name: '', phone: '', note: '' };
  return openSheet('<h2>' + (existing ? 'تعديل مورد' : 'مورد جديد') + '</h2>' +
    '<form data-form="supplier-save" data-id="' + (existing ? existing.id : '') + '">' +
    '<div class="field"><label>اسم المورد</label><input name="name" type="text" value="' + esc(s.name) + '" required></div>' +
    '<div class="field"><label>الهاتف</label><input name="phone" type="tel" inputmode="tel" value="' + esc(s.phone || '') + '"></div>' +
    '<div class="field"><label>ملاحظات</label><input name="note" type="text" value="' + esc(s.note || '') + '"></div>' +
    '<div class="sheet-actions"><button type="button" class="btn ghost" data-act="sheet-close">إلغاء</button>' +
    '<button type="submit" class="btn">حفظ</button></div></form>');
}
FORMS['supplier-save'] = async function (form) {
  const id = form.dataset.id;
  const name = form.name.value.trim();
  if (!name) { toast('اكتب اسم المورد'); return; }
  const row = id ? Object.assign({}, byId('suppliers', id), { name, phone: form.phone.value.trim(), note: form.note.value.trim() })
    : { id: uid(), name, phone: form.phone.value.trim(), note: form.note.value.trim(), createdAt: new Date().toISOString() };
  await dbPut('suppliers', row); await loadAll(); closeSheet(); render(); toast('تم الحفظ');
};
ACTIONS['supplier-delete'] = (d) => {
  const s = byId('suppliers', d.id); if (!s) return;
  const n = S.data.purchases.filter((x) => x.supplierId === s.id).length;
  askConfirm('حذف المورد ' + s.name + '؟', n ? 'هيتحذف معاه ' + n + ' عملية شراء مسجلة. الإجماليات هتتغير.' : 'مفيش مشتريات مرتبطة بيه.', 'حذف', async () => {
    await dbDel('suppliers', s.id);
    for (const b of S.data.purchases.filter((x) => x.supplierId === s.id)) await dbDel('purchases', b.id);
    await loadAll(); go('#/suppliers'); toast('تم الحذف');
  }, true);
};
ACTIONS['purchase-new'] = (d) => purchaseSheet(d.id, null);
ACTIONS['purchase-edit'] = (d) => { const b = byId('purchases', d.id); if (b) purchaseSheet(b.supplierId, b); };
ACTIONS['purchase-delete'] = (d) => {
  const b = byId('purchases', d.id); if (!b) return;
  const p = byId('products', b.productId);
  askConfirm('حذف عملية الشراء؟', esc(productName(b.productId)) + ' · ' + b.qty + ' اشتراك · ' + money(b.total) +
    '. هيتشالوا من المتاح في الخدمة كمان.', 'حذف', async () => {
    await dbDel('purchases', b.id);
    if (p) await dbPut('products', Object.assign({}, p, { qty: Math.max(0, num(p.qty) - num(b.qty)) }));
    await loadAll(); render(); toast('تم الحذف');
  }, true);
};
function purchaseSheet(supplierId, existing) {
  const b = existing || { productId: '', qty: 1, unitCost: 0, date: todayISO(), note: '' };
  const prods = S.data.products.map((p) => '<option value="' + p.id + '"' + (p.id === b.productId ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('');
  return openSheet('<h2>' + (existing ? 'تعديل شراء' : 'تسجيل شراء') + '</h2>' +
    '<form data-form="purchase-save" data-id="' + (existing ? existing.id : '') + '" data-sup="' + supplierId + '">' +
    '<div class="field"><label>الخدمة</label><select name="productId">' + (prods || '<option value="">— مفيش خدمات —</option>') + '</select></div>' +
    '<div class="grid2"><div class="field"><label>عدد الاشتراكات</label><input name="qty" type="number" inputmode="numeric" min="1" step="1" value="' + (b.qty || 1) + '"></div>' +
    '<div class="field"><label>سعر الوحدة (شراء)</label><input name="unitCost" type="number" inputmode="decimal" min="0" step="0.5" value="' + num(b.unitCost) + '"></div></div>' +
    '<div class="field"><label>التاريخ</label><input name="date" type="date" value="' + esc(b.date) + '"></div>' +
    '<div class="field"><label>ملاحظة</label><input name="note" type="text" value="' + esc(b.note || '') + '"></div>' +
    '<div class="sheet-actions"><button type="button" class="btn ghost" data-act="sheet-close">إلغاء</button>' +
    '<button type="submit" class="btn">حفظ</button></div></form>');
}
FORMS['purchase-save'] = async function (form) {
  const id = form.dataset.id;
  const productId = form.productId.value;
  if (!productId) { toast('اختار خدمة'); return; }
  const qty = Math.max(1, clampInt(form.qty.value, 1, 100000));
  const unitCost = num(form.unitCost.value);
  const row = Object.assign({}, id ? byId('purchases', id) : { id: uid(), createdAt: new Date().toISOString() }, {
    supplierId: form.dataset.sup, productId, qty, unitCost, total: qty * unitCost,
    date: form.date.value || todayISO(), note: form.note.value.trim(),
  });
  const before = id ? byId('purchases', id) : null;
  await dbPut('purchases', row);
  if (before && before.productId !== productId) {
    const oldP = byId('products', before.productId);
    if (oldP) await dbPut('products', Object.assign({}, oldP, { qty: Math.max(0, num(oldP.qty) - num(before.qty)) }));
    const newP = byId('products', productId);
    if (newP) await dbPut('products', Object.assign({}, newP, { qty: num(newP.qty) + qty }));
  } else {
    const p = byId('products', productId);
    if (p) {
      const delta = id ? qty - num(before.qty) : qty;
      if (delta) await dbPut('products', Object.assign({}, p, { qty: Math.max(0, num(p.qty) + delta) }));
    }
  }
  await loadAll(); closeSheet(); render(); toast('تم تسجيل الشراء');
};

/* ---------- shared accounts ---------- */
ACTIONS['account-new'] = () => accountSheet(null);
ACTIONS['account-edit'] = (d) => accountSheet(byId('accounts', d.id));
function accountSheet(existing) {
  const prods = S.data.products.map((p) => '<option value="' + p.id + '"' + (existing && existing.productId === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('');
  if (!prods) { toast('ضيف خدمة الأول'); return; }
  const sold = existing ? seatsOf(existing.id).length : 0;
  return openSheet('<h2>' + (existing ? 'تعديل الحساب' : 'حساب مشترك جديد') + '</h2>' +
    '<p class="sheet-sub">' + (existing ? 'الحساب فيه ' + sold + ' مكان مبيع من ' + existing.seatsTotal : 'حساب واحد فيه كذا مكان (Seat) تبيعه لأكتر من عميل') + '</p>' +
    '<form data-form="account-save" data-id="' + (existing ? existing.id : '') + '">' +
    '<div class="field"><label>الخدمة</label><select name="productId">' + prods + '</select></div>' +
    '<div class="field"><label>الإيميل / اسم المستخدم</label><input name="email" type="text" value="' + esc(existing ? existing.email : '') + '" required></div>' +
    '<div class="field"><label>كلمة المرور</label><input name="password" type="text" placeholder="' + (existing ? 'سيبها فاضية لو مش هتتغير' : 'بتتخزن مشفرة AES-GCM') + '"><div class="hint">بتتخزن مشفرة بمفتاح من كلمة مرور التطبيق. متظهرش غير لما تدوس «إظهار».</div></div>' +
    '<div class="field"><label>عدد الأماكن (Seats)</label><input name="seatsTotal" type="number" inputmode="numeric" min="1" step="1" value="' + (existing ? existing.seatsTotal : 1) + '"></div>' +
    '<div class="grid2"><div class="field"><label>تاريخ انتهاء الحساب</label><input name="expiryAt" type="date" value="' + esc(existing ? (existing.expiryAt || '') : '') + '"></div>' +
    '<div class="field"><label>تكلفة التجديد</label><input name="renewalCost" type="number" inputmode="decimal" min="0" step="0.5" value="' + num(existing ? existing.renewalCost : 0) + '"></div></div>' +
    '<div class="field"><label>ملاحظات</label><input name="note" type="text" value="' + esc(existing ? (existing.note || '') : '') + '"></div>' +
    '<div class="sheet-actions"><button type="button" class="btn ghost" data-act="sheet-close">إلغاء</button>' +
    '<button type="submit" class="btn">حفظ</button></div></form>' +
    (existing ? '<div class="spacer"></div><button class="btn danger block" data-act="account-delete" data-id="' + existing.id + '">' + svg('trash') + ' حذف الحساب</button>' : ''));
}
FORMS['account-save'] = async function (form) {
  const id = form.dataset.id;
  const existing = id ? byId('accounts', id) : null;
  const password = form.password.value;
  const box = password ? await aesEncrypt(S.dataKey, password) : (existing ? existing.pass : null);
  const row = Object.assign({}, existing || { id: uid(), createdAt: new Date().toISOString() }, {
    productId: form.productId.value, email: form.email.value.trim(),
    pass: box, seatsTotal: Math.max(1, clampInt(form.seatsTotal.value, 1, 200)),
    note: form.note.value.trim(),
    expiryAt: (form.expiryAt.value || ''),
    renewalCost: num(form.renewalCost.value),
  });
  await dbPut('accounts', row); await loadAll(); closeSheet(); render(); toast('تم حفظ الحساب');
};
ACTIONS['account-open'] = (d) => {
  const a = byId('accounts', d.id); if (!a) return;
  const sold = seatsOf(a.id);
  const free = freeSeatsOfAccount(a.id);
  const soldList = sold.length ? sold.map((s) => '<div class="line-item"><div class="grow"><div class="small">مكان ' + s.index + ' — ' + esc(customerName(s.customerId)) + '</div>' +
    '<div class="tiny muted">' + fmtDate(isoLocalDate(s.soldAt)) + '</div></div>' +
    '<button class="btn icon" data-act="seat-release" data-id="' + s.id + '">' + svg('x') + '</button></div>').join('')
    : '<div class="small muted">مفيش أماكن مبيعة</div>';
  openSheet('<h2>' + esc(a.email) + '</h2><p class="sheet-sub">' + esc(productName(a.productId)) + ' · ' + sold.length + ' مبيع من ' + a.seatsTotal + '</p>' +
    '<div class="field"><label>كلمة المرور</label><div class="row"><input id="accPass" type="text" value="••••••••" readonly class="grow">' +
    '<button class="btn icon" data-act="account-reveal" data-id="' + a.id + '">' + svg('key') + '</button>' +
    '<button class="btn icon" data-act="account-copy" data-id="' + a.id + '">' + svg('copy') + '</button></div>' +
    (a.pass ? '' : '<div class="hint">مفيش كلمة مرور محفوظة للحساب ده</div>') + '</div>' +
    '<div class="b small" style="margin:12px 0 4px">الأماكن الفاضية: ' + free.length + '</div>' +
    '<div class="row wrap" style="margin-bottom:12px">' + free.map((i) => '<span class="chip ok">مكان ' + i + '</span>').join('') + '</div>' +
    '<div class="b small" style="margin-bottom:6px">المبيعة</div>' + soldList +
    '<div class="sheet-actions"><button class="btn ghost" data-act="sheet-close">إغلاق</button>' +
    '<button class="btn danger" data-act="account-delete" data-id="' + a.id + '">حذف الحساب</button></div>');
};
ACTIONS['account-reveal'] = async (d) => {
  const a = byId('accounts', d.id); if (!a || !a.pass) { toast('مفيش كلمة مرور محفوظة'); return; }
  const input = $('#accPass');
  if (input.dataset.shown === '1') { input.value = '••••••••'; input.dataset.shown = '0'; return; }
  try { input.value = await aesDecrypt(S.dataKey, a.pass); input.dataset.shown = '1'; }
  catch (e) { toast('تعذر فك التشفير'); }
};
ACTIONS['account-copy'] = async (d) => {
  const a = byId('accounts', d.id); if (!a || !a.pass) return;
  try {
    const pw = await aesDecrypt(S.dataKey, a.pass);
    if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(pw); toast('تم النسخ'); }
    else { toast('النسخ مش متاح، استخدم «إظهار»'); }
  } catch (e) { toast('تعذر فك التشفير'); }
};
ACTIONS['seat-release'] = (d) => {
  const s = byId('seats', d.id); if (!s) return;
  askConfirm('تحرير المكان؟', 'المكان هيرجع فاضي ويقدر يتباع لعميل تاني.', 'تحرير', async () => {
    await dbPut('seats', Object.assign({}, s, { releasedAt: new Date().toISOString() }));
    await loadAll(); closeSheet(); render(); toast('تم تحرير المكان');
  });
};
ACTIONS['account-delete'] = (d) => {
  const a = byId('accounts', d.id); if (!a) return;
  const sold = seatsOf(a.id).length;
  if (sold) {
    askConfirm('مش هينفع يتحذف', 'فيه ' + sold + ' مكان مبيع على الحساب ده. حرر الأماكن الأول.', 'تمام', () => {});
    return;
  }
  askConfirm('حذف الحساب؟', a.email + ' — الأماكن الفاضية هتتشال معاه.', 'حذف', async () => {
    for (const seat of S.data.seats.filter((x) => x.accountId === a.id)) await dbDel('seats', seat.id);
    await dbDel('accounts', a.id); await loadAll(); closeSheet(); render(); toast('تم الحذف');
  }, true);
};

/* ---------- backup ---------- */
async function collectAll() {
  const out = {};
  for (const s of STORES) out[s] = await dbGetAll(s);
  out.meta = { orderSeq: S.meta.orderSeq || 0 };
  return out;
}
ACTIONS['backup-export'] = () => {
  openSheet('<h2>تصدير نسخة احتياطية</h2><p class="sheet-sub">اختار كلمة مرور للملف. من غيرها الملف مش هيتفتح.</p>' +
    '<form data-form="backup-export">' +
    '<div class="field"><label>كلمة مرور النسخة</label><input name="pw" type="password" minlength="6" required></div>' +
    '<div class="field"><label>تأكيد كلمة المرور</label><input name="pw2" type="password" minlength="6" required></div>' +
    '<div class="sheet-actions"><button type="button" class="btn ghost" data-act="sheet-close">إلغاء</button>' +
    '<button type="submit" class="btn">تصدير</button></div></form>');
};
FORMS['backup-export'] = async function (form) {
  const pw = form.pw.value;
  if (pw.length < 6) { toast('كلمة المرور 6 حروف على الأقل'); return; }
  if (pw !== form.pw2.value) { toast('كلمتا المرور مش متطابقتين'); return; }
  const data = await collectAll();
  const payload = JSON.stringify({ app: 'subscription-pro', version: 1, exportedAt: new Date().toISOString(), data });
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await pbkdf2Key(pw, salt, PBKDF2_ITERATIONS);
  const box = await aesEncrypt(key, payload);
  const file = {
    format: 'subscription-pro-backup', version: 1,
    kdf: { name: 'PBKDF2-SHA256', iterations: PBKDF2_ITERATIONS, salt: B64.enc(salt) },
    cipher: 'AES-GCM-256', iv: box.iv, ct: box.ct,
  };
  const blob = new Blob([JSON.stringify(file)], { type: 'application/json' });
  const name = 'social-deals-' + todayISO() + '.spbackup.json';
  S.ui.backupBlob = blob;
  S.ui.backupName = name;
  await setMeta('lastBackupAt', new Date().toISOString());
  closeSheet(); render();
  openSheet('<h2>النسخة جاهزة</h2><p class="sheet-sub">' + esc(name) + ' · ' + (blob.size / 1024).toFixed(1) + ' كيلوبايت</p>' +
    '<div class="warn">احفظ الملف بره التطبيق (Google Drive أو واتساب لنفسك). من غير كلمة المرور اللي كتبتها الملف مش هيتفتح.</div>' +
    '<div class="sheet-actions"><button class="btn" data-act="backup-share">' + svg('share') + ' مشاركة</button>' +
    '<button class="btn ghost" data-act="backup-download">' + svg('download') + ' تنزيل</button></div>' +
    '<div class="sheet-actions"><button class="btn ghost" data-act="sheet-close">إغلاق</button></div>');
};
ACTIONS['backup-share'] = async () => {
  if (!S.ui.backupBlob) { toast('اعمل تصدير الأول'); return; }
  const r = await shareOrSave(S.ui.backupBlob, S.ui.backupName, 'نسخة احتياطية');
  if (r === 'saved') toast('تم تنزيل الملف');
};
ACTIONS['backup-download'] = async () => {
  if (!S.ui.backupBlob) { toast('اعمل تصدير الأول'); return; }
  downloadBlob(S.ui.backupBlob, S.ui.backupName);
  toast('تم تنزيل الملف');
};

ACTIONS['backup-import'] = () => { const i = $('#importFile'); if (i) i.click(); };
async function importBackupFile(file) {
  const text = await file.text();
  let parsed;
  try { parsed = JSON.parse(text); } catch (e) { toast('الملف مش صالح'); return; }
  if (parsed.format !== 'subscription-pro-backup') { toast('ده مش ملف نسخة من التطبيق'); return; }
  openSheet('<h2>استعادة نسخة</h2><p class="sheet-sub">اكتب كلمة مرور الملف</p>' +
    '<form data-form="backup-import">' +
    '<div class="field"><label>كلمة مرور النسخة</label><input name="pw" type="password" required></div>' +
    '<div class="warn red">الاستعادة هتحل محل كل البيانات الحالية بعد تأكيدك.</div>' +
    '<div class="sheet-actions"><button type="button" class="btn ghost" data-act="sheet-close">إلغاء</button>' +
    '<button type="submit" class="btn">فتح النسخة</button></div></form>');
  S.ui.pendingImport = parsed;
}
FORMS['backup-import'] = async function (form) {
  const parsed = S.ui.pendingImport;
  if (!parsed) { toast('اختار ملف أول'); return; }
  let data;
  try {
    const salt = B64.dec(parsed.kdf.salt);
    const key = await pbkdf2Key(form.pw.value, salt, parsed.kdf.iterations || PBKDF2_ITERATIONS);
    const json = await aesDecrypt(key, { iv: parsed.iv, ct: parsed.ct });
    data = JSON.parse(json);
  } catch (e) { toast('كلمة المرور غلط أو الملف تالف'); return; }
  if (!data || data.app !== 'subscription-pro') { toast('محتوى النسخة مش مفهوم'); return; }
  closeSheet();
  askConfirm('استعادة النسخة؟', 'هيتم استبدال كل البيانات الحالية ببيانات النسخة (' + (data.exportedAt || '').slice(0, 10) + ').', 'استعادة', async () => {
    for (const s of STORES) {
      await dbClear(s);
      const rows = (data.data && data.data[s]) || [];
      if (rows.length) await dbPutMany(s, rows);
    }
    if (data.data && data.data.meta && data.data.meta.orderSeq) await setMeta('orderSeq', data.data.meta.orderSeq);
    await loadAll(); go('#/home'); toast('تمت الاستعادة');
  }, true);
};

/* ---------- password ---------- */
ACTIONS['password-change'] = () => {
  openSheet('<h2>تغيير كلمة المرور</h2><p class="sheet-sub">لازم تتذكرها. مفيش استرجاع.</p>' +
    '<form data-form="password-change">' +
    '<div class="field"><label>كلمة المرور الحالية</label><input name="cur" type="password" required></div>' +
    '<div class="field"><label>كلمة المرور الجديدة</label><input name="nw" type="password" minlength="4" required></div>' +
    '<div class="field"><label>تأكيد الجديدة</label><input name="nw2" type="password" minlength="4" required></div>' +
    '<div class="sheet-actions"><button type="button" class="btn ghost" data-act="sheet-close">إلغاء</button>' +
    '<button type="submit" class="btn">تغيير</button></div></form>');
};
FORMS['password-change'] = async function (form) {
  const rec = await dbGet('meta', 'vault');
  if (!rec) { toast('مفيش خزنة'); return; }
  if (form.nw.value.length < 4) { toast('كلمة المرور 4 حروف على الأقل'); return; }
  if (form.nw.value !== form.nw2.value) { toast('كلمتا المرور مش متطابقتين'); return; }
  let raw;
  try {
    const oldKey = await pbkdf2Key(form.cur.value, B64.dec(rec.value.salt), rec.value.iterations);
    raw = await aesDecryptBytes(oldKey, rec.value.wrapped);
  } catch (e) { toast('كلمة المرور الحالية غلط'); return; }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const newKey = await pbkdf2Key(form.nw.value, salt, PBKDF2_ITERATIONS);
  const wrapped = await aesEncryptBytes(newKey, raw);
  await dbPut('meta', { key: 'vault', value: { salt: B64.enc(salt), iterations: PBKDF2_ITERATIONS, wrapped } });
  S.dataKey = await importDataKey(raw);
  closeSheet(); toast('تم تغيير كلمة المرور');
};
