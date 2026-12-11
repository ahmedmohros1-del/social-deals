/* ============================================================
   Views part A: dashboard, orders, order form, customers
   ============================================================ */
const VIEWS = {};

/* ---------------- dashboard ---------------- */
VIEWS.home = function () {
  const orders = S.data.orders.length;
  const customers = S.data.customers.length;
  const active = activeSubs().length;
  const exp = expiringSubs(2);
  const recent = S.data.orders.slice().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 2);
  let body = '';

  if (needsBackup()) {
    body += '<div class="card tight" style="background:var(--gold-soft);border-color:transparent">' +
      '<div class="row between"><div class="grow b small" style="color:var(--gold)">اعمل نسخة احتياطية</div>' +
      '<button class="btn sm" data-act="go" data-route="#/backup">نسخ</button></div></div>';
  } else {
    body += '<div class="tiny muted" style="margin:0 2px 8px">آخر نسخة احتياطية ' + fmtDate(isoLocalDate(S.meta.lastBackupAt)) + '</div>';
  }

  body += '<div class="grid3">' +
    '<div class="stat"><div class="k">الطلبات</div><div class="v">' + orders + '</div></div>' +
    '<div class="stat"><div class="k">العملاء</div><div class="v">' + customers + '</div></div>' +
    '<div class="stat"><div class="k">نشطة</div><div class="v">' + active + '</div></div>' +
    '</div>';

  if (exp.length) {
    body += '<div class="card" style="margin-top:8px">' +
      '<div class="row between" style="margin-bottom:6px"><div class="b small">تنتهي خلال يومين</div>' +
      '<span class="chip gold">' + exp.length + '</span></div>';
    body += exp.map((s) => {
      const c = byId('customers', s.customerId);
      return '<div class="item" style="margin-top:6px" data-act="go" data-route="#/sub/' + s.id + '">' +
        '<div class="avatar">' + esc((c ? c.name : '؟').slice(0, 1)) + '</div>' +
        '<div class="grow"><div class="b small wrapname">' + esc(c ? c.name : 'عميل محذوف') + '</div>' +
        '<div class="tiny muted clamp2">' + esc(productName(s.productId)) + '</div></div>' +
        subChip(s) + '</div>';
    }).join('');
    body += '</div>';
  }

  body += '<div class="card tight" style="margin-top:8px" data-act="go" data-route="#/assistant">' +
    '<div class="row between"><div class="grow"><div class="b small">المساعد</div>' +
    '<div class="tiny muted">اسألني عن عملاءك واشتراكاتك وأرباحك</div></div>' + svg('back', 'muted') + '</div></div>';

  body += '<div class="b small" style="margin:12px 2px 6px">آخر الطلبات</div>';
  body += recent.length ? '<div class="list">' + recent.map(orderRow).join('') + '</div>'
    : emptyBox('لسه مفيش طلبات. ابدأ من زر + تحت.', 'orders');

  return { title: 'Social Deals', body, tab: 'home' };
};

function orderRow(o) {
  return '<div class="item" data-act="go" data-route="#/order/' + o.id + '">' +
    '<div class="thumb" style="font-size:14px">' + esc(String(o.number || '').slice(-3)) + '</div>' +
    '<div class="grow"><div class="b wrapname">' + esc(customerName(o.customerId)) + '</div>' +
    '<div class="tiny muted clamp2">' + esc(o.number) + ' · ' + fmtDate(isoLocalDate(o.createdAt)) + ' · ' + esc(o.paymentMethod || '') + '</div></div>' +
    '<div style="text-align:end;flex:0 0 auto"><div class="b small" style="white-space:nowrap">' + money(o.total) + '</div>' + statusChip(o.status) + '</div>' +
    '<button class="btn icon" style="flex:0 0 auto" data-act="order-edit-status" data-id="' + o.id + '" aria-label="تعديل الطلب">' + svg('edit') + '</button></div>';
}

/* ---------------- orders list ---------------- */
VIEWS.orders = function () {
  const f = S.ui.filter || 'all';
  const all = S.data.orders.slice().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const rows = f === 'all' ? all : all.filter((o) => o.status === f);
  const seg = [['all', 'الكل'], ['جديد', 'جديد'], ['قيد التنفيذ', 'قيد التنفيذ'], ['مكتمل', 'مكتمل'], ['ملغي', 'ملغي']]
    .map(([k, l]) => '<button data-act="order-filter" data-k="' + k + '" class="' + (f === k ? 'active' : '') + '">' + l + '</button>').join('');
  const body = '<div class="seg">' + seg + '</div>' +
    (rows.length ? '<div class="list">' + rows.map(orderRow).join('') + '</div>' : emptyBox('مفيش طلبات في القسم ده', 'orders'));
  return { title: 'الطلبات', sub: rows.length + ' طلب', body, tab: 'orders', fab: { act: 'go', route: '#/order/new', icon: 'plus', label: 'طلب جديد' } };
};

/* ---------------- new order ---------------- */
VIEWS['order/new'] = function () {
  const custs = S.data.customers.slice().sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  const prods = S.data.products.filter((p) => p.active !== false);
  if (!prods.length) {
    return {
      title: 'طلب جديد', back: '#/orders', tab: 'orders', body:
        '<div class="card"><div class="b" style="margin-bottom:6px">محتاج خدمة الأول</div>' +
        '<div class="small muted" style="margin-bottom:12px">ضيف خدمة بسعر البيع ومدة الاشتراك (Spotify، YouTube Premium، Gemini...)، وبعدها تقدر تعمل طلبات.</div>' +
        '<button class="btn block" data-act="order-add-service">إضافة خدمة</button></div>',
    };
  }
  const custOpts = custs.map((c) => '<option value="' + c.id + '">' + esc(c.name) + (c.phone ? ' — ' + ltr(c.phone) : '') + '</option>').join('');
  const prodOpts = prods.map((p) => '<option value="' + p.id + '">' + esc(p.name) + ' — ' + money(p.salePrice) + '</option>').join('');
  const body =
    '<form data-form="order-save" id="orderForm">' +
    '<div class="card">' +
    '<div class="field"><label>العميل</label>' +
    '<div class="row"><div class="picker grow">' +
    '<div class="picker-view" id="pv_customer"><div class="pv1"></div><div class="pv2"></div></div>' +
    '<select name="customerId" id="f_customer">' +
    (custs.length ? custOpts : '<option value="">— مفيش عملاء —</option>') + '</select></div>' +
    '<button type="button" class="btn icon" data-act="customer-quick" aria-label="عميل جديد">' + svg('plus') + '</button></div>' +
    (custs.length ? '' : '<div class="hint">محتاج تضيف عميل الأول (زر +)</div>') + '</div>' +
    '<div class="field"><label>الخدمة</label><div class="picker">' +
    '<div class="picker-view" id="pv_product"><div class="pv1"></div><div class="pv2"></div></div>' +
    '<select name="productId" id="f_product">' + prodOpts + '</select></div>' +
    '<div class="hint" id="f_stock"></div></div>' +
    '<div class="field" id="seatBox"></div>' +
    '<div class="grid2">' +
    '<div class="field"><label>عدد الاشتراكات</label><input name="qty" id="f_qty" type="number" inputmode="numeric" min="1" step="1" value="1"></div>' +
    '<div class="field"><label>الخصم (ج.م)</label><input name="discount" id="f_discount" type="number" inputmode="decimal" min="0" step="0.5" value="0"></div>' +
    '</div>' +
    '<div class="field"><label>مدفوع</label><input name="paid" id="f_paid" type="number" inputmode="decimal" min="0" step="0.5" placeholder="المبلغ اللي اتدفع فعلاً"><div class="hint">سيبها فاضية لو اتدفع كله.</div></div>' +
    '<div class="field"><label>طريقة الدفع</label><select name="paymentMethod">' +
    ['كاش', 'فودافون كاش', 'إنستاباي', 'تحويل بنكي', 'أخرى'].map((m) => '<option>' + m + '</option>').join('') + '</select></div>' +
    '<div class="field"><label>الحالة</label><select name="status">' +
    ['مكتمل', 'جديد', 'قيد التنفيذ'].map((m) => '<option>' + m + '</option>').join('') + '</select></div>' +
    '<div class="field"><label>ملاحظات</label><input name="notes" type="text" placeholder="اختياري"></div>' +
    '</div>' +
    '<div class="card">' +
    '<div class="row between small"><span class="muted">الإجمالي قبل الخصم</span><span id="f_sub">0 ج.م</span></div>' +
    '<div class="row between small" style="margin-top:4px"><span class="muted">الخصم</span><span id="f_disc">0 ج.م</span></div>' +
    '<div class="row between" style="margin-top:8px"><span class="b">الإجمالي</span><span class="b" id="f_total" style="font-size:20px">0 ج.م</span></div>' +
    '<div class="row between small" style="margin-top:4px"><span class="muted">الباقي</span><span id="f_due">0 ج.م</span></div>' +
    '<button class="btn block" style="margin-top:12px" type="submit">حفظ الطلب</button>' +
    '</div></form>';

  return {
    title: 'طلب جديد', back: '#/orders', body, tab: 'orders',
    after: () => { orderRefresh(); },
  };
};

function pickerView(id, l1, l2) {
  const el = document.getElementById(id);
  if (!el) return;
  el.querySelector('.pv1').textContent = l1 || '';
  const b = el.querySelector('.pv2');
  b.textContent = l2 || '';
  b.style.display = l2 ? '' : 'none';
}
function updatePickerViews() {
  const form = document.getElementById('orderForm');
  if (!form) return;
  const c = byId('customers', form.customerId.value);
  pickerView('pv_customer', c ? c.name : '—', c && c.phone ? ltr(c.phone) : '');
  const p = byId('products', form.productId.value);
  pickerView('pv_product', p ? p.name : '—', p ? money(p.salePrice) + ' · ' + num(p.durationDays) + ' يوم' : '');
}

function orderRefresh() {
  const form = $('#orderForm');
  if (!form) return;
  updatePickerViews();
  const pid = form.productId.value;
  const p = byId('products', pid);
  const stock = $('#f_stock');
  const qty = $('#f_qty');
  const seatBox = $('#seatBox');
  if (!p) return;
  const hasSeats = productHasSeats(pid);
  const free = freeSeatsOfProduct(pid);
  stock.textContent = hasSeats
    ? (free ? 'أماكن فاضية: ' + free : 'كل الأماكن مبيعة')
    : (num(p.qty) > 0 ? '' : 'مفيش حسابات متاحة');
  if (hasSeats) {
    qty.value = 1; qty.disabled = true;
    if (!S.ui.orderSeat || !S.ui.orderSeat.accountId || byId('accounts', S.ui.orderSeat.accountId)?.productId !== pid) S.ui.orderSeat = null;
    let html = '<label class="b small" style="display:block;margin-bottom:5px">اختار مكان في حساب</label>';
    if (!free) html += '<div class="warn red">كل الأماكن في حسابات الخدمة دي مبيعة. مينفعش تبيع نفس المكان مرتين.</div>';
    else {
      html += accountsOfProduct(pid).map((a) => {
        const seats = freeSeatsOfAccount(a.id);
        if (!seats.length) return '';
        return '<div style="margin-bottom:8px"><div class="tiny muted" style="margin-bottom:4px">' + esc(a.email) + '</div>' +
          '<div class="row wrap">' + seats.map((i) => {
            const sel = S.ui.orderSeat && S.ui.orderSeat.accountId === a.id && S.ui.orderSeat.index === i;
            return '<button type="button" class="seat ' + (sel ? 'sel' : '') + '" data-act="pick-seat" data-acc="' + a.id + '" data-i="' + i + '">مكان ' + i + '</button>';
          }).join('') + '</div></div>';
      }).join('');
    }
    seatBox.innerHTML = html;
  } else {
    qty.disabled = false;
    S.ui.orderSeat = null;
    seatBox.innerHTML = '';
  }
  orderCalc();
}
function orderCalc() {
  const form = $('#orderForm');
  if (!form) return;
  const p = byId('products', form.productId.value);
  const q = Math.max(1, clampInt(form.qty.value, 1, 9999));
  const sub = p ? num(p.salePrice) * q : 0;
  const disc = Math.min(sub, Math.max(0, num(form.discount.value)));
  const total = Math.max(0, sub - disc);
  const set = (id, v) => { const n = $(id); if (n) n.textContent = v; };
  const paidEl = $('#f_paid');
  const paid = paidEl && paidEl.value !== '' ? Math.min(total, Math.max(0, num(paidEl.value))) : total;
  set('#f_sub', money(sub)); set('#f_disc', money(disc)); set('#f_total', money(total));
  set('#f_due', money(Math.max(0, total - paid)));
}

/* ---------------- order detail ---------------- */
VIEWS.order = function (id) {
  const o = byId('orders', id);
  if (!o) return { title: 'الطلب', back: '#/orders', body: emptyBox('الطلب مش موجود') };
  const c = byId('customers', o.customerId);
  const sub = S.data.subscriptions.find((s) => s.orderId === o.id && !s.cancelled);
  const seat = o.seatId ? byId('seats', o.seatId) : null;
  const acc = seat ? byId('accounts', seat.accountId) : null;
  let body = '<div class="card">' +
    '<div class="row between"><div><div class="b" style="font-size:18px">' + esc(o.number) + '</div>' +
    '<div class="tiny muted">' + fmtDate(isoLocalDate(o.createdAt)) + '</div></div>' + statusChip(o.status) + '</div>' +
    '<div class="spacer"></div>' +
    '<div class="row"><div class="avatar">' + esc((c ? c.name : '؟').slice(0, 1)) + '</div><div class="grow">' +
    '<div class="b">' + esc(c ? c.name : 'عميل محذوف') + '</div>' +
    '<div class="tiny muted">' + (c && c.phone ? ltr(c.phone) : '') + '</div></div>' +
    (c ? '<button class="btn icon" data-act="go" data-route="#/customer/' + c.id + '">' + svg('users') + '</button>' : '') + '</div>' +
    '</div>';

  body += '<div class="card"><div class="b small" style="margin-bottom:6px">الأصناف</div>' +
    (o.items || []).map((it) => '<div class="line-item"><div class="grow"><div class="small b">' + esc(it.name) + '</div>' +
      '<div class="tiny muted">' + it.qty + ' × ' + money(it.unitPrice) + ' — السعر محفوظ وقت الطلب</div></div>' +
      '<div class="b small">' + money(it.lineTotal) + '</div></div>').join('') +
    (seat ? '<div class="line-item"><div class="grow"><div class="small">مكان رقم ' + seat.index + ' في حساب ' + esc(acc ? acc.email : '') + '</div></div></div>' : '') +
    '<div class="spacer"></div>' +
    '<div class="row between small"><span class="muted">الإجمالي قبل الخصم</span><span>' + money(o.subtotal) + '</span></div>' +
    '<div class="row between small"><span class="muted">الخصم</span><span>' + money(o.discount) + '</span></div>' +
    '<div class="row between" style="margin-top:6px"><span class="b">الإجمالي</span><span class="b">' + money(o.total) + '</span></div>' +
    '<div class="row between small" style="margin-top:6px"><span class="muted">طريقة الدفع</span><span>' + esc(o.paymentMethod || '—') + '</span></div>' +
    '<div class="row between small" style="margin-top:4px"><span class="muted">مدفوع</span><span>' + money(orderPaidOf(o)) + '</span></div>' +
    (owesOf(o) > 0 ? '<div class="row between small" style="margin-top:4px"><span class="muted">الباقي</span><span class="b" style="color:var(--danger)">' + money(owesOf(o)) + '</span></div>' : '') +
    (o.notes ? '<div class="row between small" style="margin-top:4px"><span class="muted">ملاحظات</span><span>' + esc(o.notes) + '</span></div>' : '') +
    '</div>';

  if (sub) {
    body += '<div class="card"><div class="row between"><div class="b small">الاشتراك</div>' + subChip(sub) + '</div>' +
      '<div class="dl" style="margin-top:8px"><dt>البداية</dt><dd>' + fmtDate(sub.startAt) + '</dd>' +
      '<dt>النهاية</dt><dd>' + fmtDate(sub.endAt) + '</dd></div>' +
      '<button class="btn soft block sm" style="margin-top:10px" data-act="go" data-route="#/sub/' + sub.id + '">إدارة الاشتراك والتجديد</button></div>';
  }

  body += '<div class="grid2">' +
    '<button class="btn" data-act="invoice" data-id="' + o.id + '">' + svg('share') + ' الفاتورة</button>' +
    '<button class="btn ghost" data-act="order-edit-status" data-id="' + o.id + '">تغيير الحالة</button>' +
    '</div>';
  body += '<div class="spacer"></div><button class="btn danger block" data-act="order-delete" data-id="' + o.id + '">' + svg('trash') + ' حذف الطلب</button>';

  return { title: o.number, sub: customerName(o.customerId), back: '#/orders', body, tab: 'orders' };
};

/* ---------------- customers ---------------- */
VIEWS.customers = function () {
  const q = (S.ui.custQuery || '').trim();
  const rows = S.data.customers.slice()
    .filter((c) => !q || c.name.includes(q) || String(c.phone || '').includes(q))
    .sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  const body = '<div class="card tight" style="padding:8px 10px">' +
    '<div class="row">' + svg('search', '') + '<input id="custSearch" type="search" placeholder="ابحث بالاسم أو الرقم" value="' + esc(q) + '" style="background:transparent;border:0;padding:6px 2px"></div></div>' +
    (rows.length ? '<div class="list">' + rows.map((c) => {
      const paid = customerPaid(c.id);
      const n = S.data.orders.filter((o) => o.customerId === c.id).length;
      return '<div class="item" data-act="go" data-route="#/customer/' + c.id + '">' +
        '<div class="avatar">' + esc(c.name.slice(0, 1)) + '</div>' +
        '<div class="grow"><div class="b wrapname">' + esc(c.name) + '</div>' +
        '<div class="tiny muted">' + (c.phone ? ltr(c.phone) : 'بدون رقم') + ' · ' + n + ' طلب</div></div>' +
        '<div class="b small" style="flex:0 0 auto;white-space:nowrap">' + money(paid) + '</div>' +
        '<button class="btn icon" style="flex:0 0 auto" data-act="customer-edit" data-id="' + c.id + '" aria-label="تعديل العميل">' + svg('edit') + '</button></div>';
    }).join('') + '</div>' : emptyBox(q ? 'مفيش نتائج للبحث' : 'مفيش عملاء لسه', 'users'));
  return { title: 'العملاء', body, tab: 'customers', fab: { act: 'customer-new', icon: 'plus', label: 'عميل جديد' } };
};

VIEWS.customer = function (id) {
  const c = byId('customers', id);
  if (!c) return { title: 'العميل', back: '#/customers', body: emptyBox('العميل مش موجود') };
  const orders = S.data.orders.filter((o) => o.customerId === c.id).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const subs = S.data.subscriptions.filter((s) => s.customerId === c.id).sort((a, b) => b.endAt.localeCompare(a.endAt));
  let body = '<div class="card"><div class="row"><div class="avatar" style="width:48px;height:48px;font-size:20px">' + esc(c.name.slice(0, 1)) + '</div>' +
    '<div class="grow"><div class="b" style="font-size:18px">' + esc(c.name) + '</div>' +
    '<div class="small muted">' + (c.phone ? ltr(c.phone) : 'بدون رقم') + '</div></div>' +
    (c.phone ? '<button class="btn icon" data-act="wa-customer" data-id="' + c.id + '">' + svg('whatsapp') + '</button>' : '') + '</div>' +
    '<div class="grid3" style="margin-top:12px">' +
    '<div class="stat" style="box-shadow:none;background:var(--bg2)"><div class="k">المدفوع</div><div class="v sm">' + money(customerPaid(c.id)) + '</div></div>' +
    '<div class="stat" style="box-shadow:none;background:var(--bg2)"><div class="k">الطلبات</div><div class="v sm">' + orders.length + '</div></div>' +
    '<div class="stat" style="box-shadow:none;background:var(--bg2)"><div class="k">أول شراء</div><div class="v sm">' + (c.firstPurchaseAt ? fmtDate(c.firstPurchaseAt) : '—') + '</div></div>' +
    '</div>' +
    '<div class="spacer"></div>' +
    '<div class="row between"><span class="muted small">ملاحظات</span><button class="btn sm ghost" data-act="customer-note" data-id="' + c.id + '">تعديل</button></div>' +
    '<div class="small" style="margin-top:4px">' + (c.notes ? esc(c.notes) : '<span class="muted">مفيش ملاحظات</span>') + '</div>' +
    '</div>';

  body += '<div class="row between" style="margin:14px 2px 8px"><div class="b">الاشتراكات</div></div>';
  body += subs.length ? '<div class="list">' + subs.map((s) => '<div class="item" data-act="go" data-route="#/sub/' + s.id + '">' +
    '<div class="thumb" style="font-size:13px">' + esc(String(daysLeft(s.endAt)) ) + '</div>' +
    '<div class="grow"><div class="b clamp2">' + esc(productName(s.productId)) + '</div>' +
    '<div class="tiny muted">حتى ' + fmtDate(s.endAt) + '</div></div>' + subChip(s) + '</div>').join('') + '</div>'
    : '<div class="card small muted">مفيش اشتراكات</div>';

  body += '<div class="row between" style="margin:14px 2px 8px"><div class="b">الطلبات السابقة</div>' +
    '<button class="btn sm soft" data-act="order-for-customer" data-id="' + c.id + '">+ طلب</button></div>';
  body += orders.length ? '<div class="list">' + orders.map(orderRow).join('') + '</div>' : '<div class="card small muted">مفيش طلبات</div>';

  body += '<div class="spacer"></div><div class="grid2">' +
    '<button class="btn ghost" data-act="customer-edit" data-id="' + c.id + '">' + svg('edit') + ' تعديل</button>' +
    '<button class="btn danger" data-act="customer-delete" data-id="' + c.id + '">' + svg('trash') + ' حذف</button></div>';

  return { title: c.name, back: '#/customers', body, tab: 'customers' };
};
