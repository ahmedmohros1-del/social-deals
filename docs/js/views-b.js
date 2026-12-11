/* services he resells: seeded suggestions, he can type his own */
const SERVICE_SEED = ['Spotify', 'Anghami', 'Gemini', 'YouTube Premium', 'Netflix', 'Shahid', 'Disney+', 'ChatGPT', 'Canva'];

/* ============================================================
   Views part B: subscriptions, products, platforms, suppliers,
   shared accounts, backup, security, "more"
   ============================================================ */

/* ---------------- subscriptions ---------------- */
VIEWS.subs = function () {
  const f = S.ui.subFilter || 'active';
  const all = S.data.subscriptions.slice().sort((a, b) => a.endAt.localeCompare(b.endAt));
  let rows = all;
  if (f === 'active') rows = all.filter((s) => !s.cancelled && daysLeft(s.endAt) >= 0);
  if (f === 'expiring') rows = all.filter((s) => !s.cancelled && daysLeft(s.endAt) >= 0 && daysLeft(s.endAt) <= 2);
  if (f === 'expired') rows = all.filter((s) => s.cancelled || daysLeft(s.endAt) < 0);
  const seg = [['active', 'النشطة'], ['expired', 'المنتهية'], ['all', 'الكل']]
    .map(([k, l]) => '<button data-act="sub-filter" data-k="' + k + '" class="' + (f === k ? 'active' : '') + '">' + l + '</button>').join('');
  const body = '<div class="seg">' + seg + '</div>' +
    (rows.length ? '<div class="list">' + rows.map((s) => {
      const c = byId('customers', s.customerId);
      return '<div class="item" data-act="go" data-route="#/sub/' + s.id + '">' +
        '<div class="avatar">' + esc((c ? c.name : '؟').slice(0, 1)) + '</div>' +
        '<div class="grow"><div class="b wrapname">' + esc(c ? c.name : 'عميل محذوف') + '</div>' +
        '<div class="tiny muted clamp2">' + esc(productName(s.productId)) + ' · حتى ' + fmtDate(s.endAt) + '</div></div>' +
        subChip(s) +
        '<button class="btn icon" style="flex:0 0 auto" data-act="sub-edit" data-id="' + s.id + '" aria-label="تعديل الاشتراك">' + svg('edit') + '</button></div>';
    }).join('') + '</div>' : emptyBox('مفيش اشتراكات في القسم ده', 'subs'));
  return { title: 'الاشتراكات', body, tab: 'subs' };
};

VIEWS.sub = function (id) {
  const s = byId('subscriptions', id);
  if (!s) return { title: 'الاشتراك', back: '#/subs', body: emptyBox('الاشتراك مش موجود') };
  const c = byId('customers', s.customerId);
  const renewals = S.data.renewals.filter((r) => r.subscriptionId === s.id).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const seat = s.seatId ? byId('seats', s.seatId) : null;
  const acc = seat ? byId('accounts', seat.accountId) : null;
  let body = '<div class="card"><div class="row between"><div class="b" style="font-size:17px">' + esc(productName(s.productId)) + '</div>' + subChip(s) + '</div>' +
    '<div class="small muted" style="margin-top:2px">' + esc(c ? c.name : 'عميل محذوف') + (c && c.phone ? ' · ' + ltr(c.phone) : '') + '</div>' +
    '<div class="dl" style="margin-top:12px">' +
    '<dt>البداية</dt><dd>' + fmtDate(s.startAt) + '</dd>' +
    '<dt>النهاية</dt><dd>' + fmtDate(s.endAt) + '</dd>' +
    '<dt>باقي</dt><dd>' + (daysLeft(s.endAt) < 0 ? 'انتهى' : daysLeft(s.endAt) + ' يوم') + '</dd>' +
    (seat ? '<dt>الحساب</dt><dd>' + esc(acc ? acc.email : '—') + ' · مكان ' + seat.index + '</dd>' : '') +
    '</div></div>';

  body += '<div class="grid2">' +
    '<button class="btn" data-act="sub-renew" data-id="' + s.id + '">' + svg('refresh') + ' تجديد</button>' +
    '<button class="btn soft" data-act="sub-wa" data-id="' + s.id + '">' + svg('whatsapp') + ' واتساب</button>' +
    '</div>';

  body += '<div class="card" style="margin-top:12px"><div class="b small" style="margin-bottom:6px">سجل التجديدات</div>' +
    (renewals.length ? renewals.map((r) => '<div class="line-item"><div class="grow"><div class="small">' +
      fmtDate(r.startAt) + ' → ' + fmtDate(r.endAt) + '</div>' +
      '<div class="tiny muted">' + fmtDate(isoLocalDate(r.createdAt)) + (r.note ? ' · ' + esc(r.note) : '') + '</div></div>' +
      '<div class="b small">' + money(r.price) + '</div></div>').join('')
      : '<div class="small muted">مفيش تجديدات مسجلة</div>') + '</div>';

  body += '<div class="spacer"></div><div class="grid2">' +
    '<button class="btn ghost" data-act="sub-end" data-id="' + s.id + '">إنهاء الآن</button>' +
    '<button class="btn danger" data-act="sub-delete" data-id="' + s.id + '">' + svg('trash') + ' حذف</button></div>';

  return { title: 'اشتراك', sub: c ? c.name : '', back: '#/subs', body, tab: 'subs' };
};

/* ---------------- more ---------------- */
VIEWS.more = function () {
  const items = [
    ['#/customers', 'العملاء', S.data.customers.length + ' عميل', 'users'],
    ['#/orders', 'الطلبات', S.data.orders.length + ' طلب', 'orders'],
    ['#/accounts', 'الحسابات الرئيسية', S.data.accounts.length + ' حساب', 'key'],
    ['#/products', 'الخدمات', S.data.products.length + ' خدمة', 'box'],
    ['#/platforms', 'المنصات والتصنيفات', S.data.platforms.length + ' · ' + S.data.categories.length + ' تصنيف', 'tag'],
    ['#/suppliers', 'الموردون والمشتريات', S.data.suppliers.length + ' مورد', 'truck'],
    ['#/accounts', 'الحسابات المشتركة', S.data.accounts.length + ' حساب', 'key'],
    ['#/assistant', 'المساعد', 'اسأل عن بياناتك', 'chat'],
    ['#/backup', 'النسخ الاحتياطي', needsBackup() ? 'محتاج نسخة' : 'آخر نسخة ' + fmtDate(isoLocalDate(S.meta.lastBackupAt)), 'db'],
    ['#/security', 'الأمان وكلمة المرور', '', 'lock'],
  ];
  const body = '<div class="list">' + items.map(([route, title, sub, icon]) =>
    '<div class="item" data-act="go" data-route="' + route + '">' +
    '<div class="thumb">' + svg(icon) + '</div><div class="grow"><div class="b small">' + title + '</div>' +
    '<div class="tiny muted">' + esc(sub) + '</div></div>' + svg('back', 'muted') + '</div>').join('') +
    '<div class="item" data-act="lock"><div class="thumb">' + svg('lock') + '</div>' +
    '<div class="grow"><div class="b small">قفل التطبيق</div></div></div></div>';
  return { title: 'المزيد', body, tab: 'more' };
};

/* ---------------- products ---------------- */
VIEWS.products = function () {
  const rows = S.data.products.slice().sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  const body = rows.length ? '<div class="list">' + rows.map((p) => {
    const accs = accountsOfProduct(p.id);
    const free = freeSeatsOfProduct(p.id);
    return '<div class="item" data-act="go" data-route="#/product/' + p.id + '">' +
      '<div class="thumb">' + (p.logo ? '<img src="' + p.logo + '" alt="">' : esc(p.name.slice(0, 1))) + '</div>' +
      '<div class="grow"><div class="b wrapname">' + esc(p.name) + '</div>' +
      '<div class="tiny muted clamp2">' + esc(platformOf(p.id) || 'بدون منصة') + (catOf(p.id) ? ' · ' + esc(catOf(p.id)) : '') + '</div>' +
      '<div class="tiny muted">بيع ' + money(p.salePrice) + ' · شراء ' + money(p.purchasePrice) + ' · ' + p.durationDays + ' يوم</div>' +
      '<div class="tiny muted">' + (accs.length ? 'أماكن فاضية ' + free : 'حسابات متاحة ' + (p.qty || 0)) + '</div></div>' +
      (p.active === false ? '<span class="chip gray">موقوف</span>' : '') +
      '<button class="btn icon" style="flex:0 0 auto" data-act="product-edit" data-id="' + p.id + '" aria-label="تعديل الخدمة">' + svg('edit') + '</button></div>';
  }).join('') + '</div>' : emptyBox('مفيش خدمات. ضيف خدمة الأول', 'box');
  return { title: 'الخدمات', sub: rows.length + ' خدمة', back: '#/more', body, fab: { act: 'go', route: '#/product/new', icon: 'plus', label: 'خدمة جديدة' } };
};

VIEWS.product = function (id) {
  const isNew = id === 'new';
  const p = isNew ? { name: '', platformId: '', categoryId: '', purchasePrice: '', salePrice: '', durationDays: 30, qty: 1, logo: null, active: true } : byId('products', id);
  if (!p) return { title: 'الخدمة', back: '#/products', body: emptyBox('الخدمة مش موجودة') };
  const plats = S.data.platforms.map((x) => '<option value="' + x.id + '"' + (x.id === p.platformId ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('');
  const cats = S.data.categories.map((x) => '<option value="' + x.id + '"' + (x.id === p.categoryId ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('');
  const body = '<form data-form="product-save" data-id="' + (isNew ? '' : p.id) + '">' +
    '<div class="card"><div class="row" style="align-items:flex-start">' +
    '<input type="file" id="logoInput" accept="image/*" class="hidden">' +
    '<button type="button" class="logo-pick" data-act="pick-logo" aria-label="شعار">' +
    (p.logo ? '<img id="logoPreview" src="' + p.logo + '" alt="">' : '<span id="logoPreview" class="tiny">شعار</span>') + '</button>' +
    '<div class="grow"><div class="field" style="margin-bottom:8px"><label>اسم الخدمة</label>' +
    '<input name="name" type="text" value="' + esc(p.name) + '" placeholder="مثال: Spotify شهر" list="svcList" autocomplete="off" required>' +
    '<datalist id="svcList">' + SERVICE_SEED.map((x) => '<option value="' + x + '"></option>').join('') + '</datalist></div></div></div>' +
    '<div class="field"><label>المنصة</label><div class="row"><select name="platformId" id="f_platform" class="grow"><option value="">— بدون —</option>' + plats + '</select>' +
    '<button type="button" class="btn icon" data-act="platform-quick" aria-label="منصة جديدة">' + svg('plus') + '</button></div></div>' +
    '<div class="field"><label>التصنيف</label><div class="row"><select name="categoryId" id="f_category" class="grow"><option value="">— بدون —</option>' + cats + '</select>' +
    '<button type="button" class="btn icon" data-act="category-quick" aria-label="تصنيف جديد">' + svg('plus') + '</button></div></div>' +
    '<div class="grid2"><div class="field"><label>سعر الشراء</label><input name="purchasePrice" type="number" inputmode="decimal" min="0" step="0.5" value="' + num(p.purchasePrice) + '"></div>' +
    '<div class="field"><label>سعر البيع</label><input name="salePrice" type="number" inputmode="decimal" min="0" step="0.5" value="' + num(p.salePrice) + '" required></div></div>' +
    '<div class="grid2"><div class="field"><label>مدة الاشتراك (يوم)</label><input name="durationDays" type="number" inputmode="numeric" min="1" step="1" value="' + (p.durationDays || 30) + '"></div>' +
    '<div class="field"><label>عدد الحسابات المتاحة</label><input name="qty" type="number" inputmode="numeric" min="0" step="1" value="' + (p.qty || 0) + '"></div></div>' +
    '<label class="row small" style="gap:8px;margin-top:4px"><input type="checkbox" name="active" ' + (p.active !== false ? 'checked' : '') + '> متاح للبيع</label>' +
    '<div class="hint" style="margin-top:8px">لو الخدمة ليها حسابات مشتركة، الأماكن الفاضية هي اللي بتحدد المتاح فعلاً، والرقم هنا للعرض بس.</div>' +
    '</div>' +
    '<button class="btn block" type="submit">حفظ الخدمة</button>' +
    (isNew ? '' : '<div class="spacer"></div><button class="btn danger block" type="button" data-act="product-delete" data-id="' + p.id + '">' + svg('trash') + ' حذف الخدمة</button>') +
    '</form>';
  return { title: isNew ? 'خدمة جديدة' : 'تعديل خدمة', back: '#/products', body };
};

/* ---------------- platforms & categories ---------------- */
VIEWS.platforms = function () {
  const rows = S.data.platforms.slice().sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  let body = '<div class="row between" style="margin:2px 2px 10px"><div class="b">المنصات</div>' +
    '<button class="btn sm" data-act="platform-new">' + svg('plus') + ' منصة</button></div>';
  body += rows.length ? '<div class="list">' + rows.map((pl) => {
    const n = S.data.products.filter((p) => p.platformId === pl.id).length;
    return '<div class="item" data-act="platform-edit" data-id="' + pl.id + '">' +
      '<div class="thumb">' + (pl.logo ? '<img src="' + pl.logo + '" alt="">' : esc(pl.name.slice(0, 1))) + '</div>' +
      '<div class="grow"><div class="b">' + esc(pl.name) + '</div><div class="tiny muted">' + n + ' خدمة</div></div>' +
      svg('edit', 'muted') + '</div>';
  }).join('') + '</div>' : emptyBox('مفيش منصات لسه', 'tag');

  body += '<div class="row between" style="margin:18px 2px 10px"><div class="b">التصنيفات</div>' +
    '<button class="btn sm" data-act="category-new">' + svg('plus') + ' تصنيف</button></div>';
  body += S.data.categories.length ? '<div class="card tight">' + S.data.categories.map((c) =>
    '<div class="line-item"><div class="grow"><div class="small b">' + esc(c.name) + '</div>' +
    '<div class="tiny muted">' + S.data.products.filter((p) => p.categoryId === c.id).length + ' خدمة</div></div>' +
    '<button class="btn icon" data-act="category-edit" data-id="' + c.id + '">' + svg('edit') + '</button>' +
    '<button class="btn icon" data-act="category-delete" data-id="' + c.id + '">' + svg('trash') + '</button></div>').join('') + '</div>'
    : '<div class="card small muted">مفيش تصنيفات. التصنيف بيساعدك ترتب الخدمات (مثلاً: موسيقى، فيديو، أدوات).</div>';
  return { title: 'المنصات والتصنيفات', back: '#/more', body };
};

/* ---------------- suppliers ---------------- */
VIEWS.suppliers = function () {
  const rows = S.data.suppliers.slice().sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  const body = (rows.length ? '<div class="list">' + rows.map((s) => {
    const buys = S.data.purchases.filter((p) => p.supplierId === s.id);
    const total = buys.reduce((n, b) => n + num(b.total), 0);
    return '<div class="item" data-act="go" data-route="#/supplier/' + s.id + '">' +
      '<div class="thumb">' + svg('truck') + '</div>' +
      '<div class="grow"><div class="b">' + esc(s.name) + '</div>' +
      '<div class="tiny muted">' + buys.length + ' عملية شراء · ' + (s.phone ? ltr(s.phone) : 'بدون رقم') + '</div></div>' +
      '<div style="text-align:end;flex:0 0 auto"><div class="b small" style="white-space:nowrap">' + money(total) + '</div></div>' +
      '<button class="btn icon" style="flex:0 0 auto" data-act="supplier-edit" data-id="' + s.id + '" aria-label="تعديل المورد">' + svg('edit') + '</button></div>';
  }).join('') + '</div>' : emptyBox('سجّل منين بتشتري الاشتراكات وبكام', 'truck'));
  return { title: 'الموردون', sub: rows.length + ' مورد', back: '#/more', body, fab: { act: 'supplier-new', icon: 'plus', label: 'مورد جديد' } };
};

VIEWS.supplier = function (id) {
  const s = byId('suppliers', id);
  if (!s) return { title: 'المورد', back: '#/suppliers', body: emptyBox('المورد مش موجود') };
  const buys = S.data.purchases.filter((p) => p.supplierId === s.id).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const total = buys.reduce((n, b) => n + num(b.total), 0);
  let body = '<div class="card"><div class="row between"><div><div class="b" style="font-size:17px">' + esc(s.name) + '</div>' +
    '<div class="small muted">' + (s.phone ? ltr(s.phone) : 'بدون رقم') + '</div></div>' +
    '<div style="text-align:end"><div class="tiny muted">إجمالي المشتريات</div><div class="b">' + money(total) + '</div></div></div>' +
    (s.note ? '<div class="small" style="margin-top:8px">' + esc(s.note) + '</div>' : '') +
    '<div class="row" style="margin-top:12px"><button class="btn sm ghost grow" data-act="supplier-edit" data-id="' + s.id + '">تعديل المورد</button>' +
    '<button class="btn sm danger" data-act="supplier-delete" data-id="' + s.id + '">حذف</button></div></div>';
  body += '<div class="row between" style="margin:14px 2px 8px"><div class="b">المشتريات</div>' +
    '<button class="btn sm" data-act="purchase-new" data-id="' + s.id + '">' + svg('plus') + ' شراء</button></div>';
  body += buys.length ? '<div class="list">' + buys.map((b) => '<div class="item" data-act="purchase-edit" data-id="' + b.id + '">' +
    '<div class="grow"><div class="b small">' + esc(productName(b.productId)) + ' · ' + b.qty + ' اشتراك</div>' +
    '<div class="tiny muted">' + fmtDate(b.date) + ' · الوحدة ' + money(b.unitCost) + (b.note ? ' · ' + esc(b.note) : '') + '</div></div>' +
    '<div class="b small" style="flex:0 0 auto;white-space:nowrap">' + money(b.total) + '</div>' +
    '<button class="btn icon" style="flex:0 0 auto" data-act="purchase-delete" data-id="' + b.id + '" aria-label="حذف الشراء">' + svg('trash') + '</button></div>').join('') + '</div>'
    : '<div class="card small muted">لسه مفيش مشتريات مسجلة</div>';
  return { title: s.name, back: '#/suppliers', body };
};

/* ---------------- shared accounts ---------------- */
VIEWS.accounts = function () {
  const rows = S.data.accounts.slice().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const body = rows.length ? '<div class="list">' + rows.map((a) => {
    const sold = seatsOf(a.id).length;
    const pct = Math.round((sold / Math.max(1, a.seatsTotal)) * 100);
    return '<div class="item" data-act="account-open" data-id="' + a.id + '">' +
      '<div class="thumb">' + svg('key') + '</div>' +
      '<div class="grow"><div class="b wrapname" style="direction:ltr;text-align:right">' + esc(a.email) + '</div>' +
      '<div class="tiny muted clamp2">' + esc(productName(a.productId)) + '</div>' +
      '<div class="bar" style="margin-top:6px"><i style="width:' + pct + '%"></i></div>' +
      '<div class="tiny muted" style="margin-top:3px">' + sold + ' مبيع من ' + a.seatsTotal + ' · فاضي ' + (a.seatsTotal - sold) + '</div></div>' +
      '<button class="btn icon" style="flex:0 0 auto" data-act="account-edit" data-id="' + a.id + '" aria-label="تعديل الحساب">' + svg('edit') + '</button></div>';
  }).join('') + '</div>' : emptyBox('ضيف حساب اشتراك فيه كذا مكان (Seat) وتبيعه لأكتر من عميل', 'key');
  return { title: 'الحسابات المشتركة', sub: rows.length + ' حساب', back: '#/more', body, fab: { act: 'account-new', icon: 'plus', label: 'حساب جديد' } };
};

/* ---------------- backup ---------------- */
VIEWS.backup = function () {
  const last = S.meta.lastBackupAt;
  const body = '<div class="card">' +
    '<div class="b">نسخة احتياطية مشفرة</div>' +
    '<div class="small muted" style="margin-top:4px">الملف بيتشفر بكلمة مرور تختارها انت. من غير كلمة المرور دي الملف مش هيتفتح، ومفيش استرجاع لو نسيتها.</div>' +
    '<div class="dl" style="margin-top:12px"><dt>آخر نسخة</dt><dd>' + (last ? fmtDate(isoLocalDate(last)) : 'مفيش') + '</dd>' +
    '<dt>الحالة</dt><dd>' + (needsBackup() ? '<span class="chip gold">محتاج نسخة</span>' : '<span class="chip ok">تمام</span>') + '</dd></div>' +
    '<button class="btn block" style="margin-top:14px" data-act="backup-export">' + svg('download') + ' تصدير نسخة</button>' +
    '</div>' +
    '<div class="card"><div class="b">استعادة من نسخة</div>' +
    '<div class="small muted" style="margin-top:4px">الاستعادة بتحل محل كل البيانات الحالية بعد تأكيدك.</div>' +
    '<input type="file" id="importFile" accept=".json,.spbackup,application/json" class="hidden">' +
    '<button class="btn ghost block" style="margin-top:12px" data-act="backup-import">' + svg('db') + ' اختيار ملف النسخة</button>' +
    '</div>' +
    '<div class="warn">التذكير: البيانات محفوظة في المتصفح على الجهاز ده بس. لو مسحت بيانات المتصفح أو مسحت التطبيق، البيانات بتضيع. اعمل نسخة كل أسبوع.</div>';
  return { title: 'النسخ الاحتياطي', back: '#/more', body };
};

/* ---------------- security ---------------- */
VIEWS.security = function () {
  const body = '<div class="card"><div class="b">كلمة المرور</div>' +
    '<div class="small muted" style="margin-top:4px">كلمة المرور بتتخزن كـHash بـPBKDF2 (210,000 دورة) ومش بتتخزن كنص. بيانات الحسابات (الإيميل والباسورد) مشفرة بـAES-GCM بمفتاح مشتق من كلمة المرور.</div>' +
    '<button class="btn block" style="margin-top:14px" data-act="password-change">' + svg('key') + ' تغيير كلمة المرور</button>' +
    '</div>' +
    '<div class="warn red">لو نسيت كلمة المرور، بيانات الحسابات المشفرة مش هتقدر ترجعها. مفيش استرجاع ولا سيرفر بيساعدك.</div>' +
    '<div class="spacer"></div>' +
    '<div class="card tight"><div class="row between"><div class="grow"><div class="b small">قفل فوري</div>' +
    '<div class="tiny muted">يقفل التطبيق ويطلب كلمة المرور</div></div>' +
    '<button class="btn sm ghost" data-act="lock">' + svg('lock') + ' قفل</button></div></div>';
  return { title: 'الأمان', back: '#/more', body };
};

/* ============================================================
   Redesign: متابعة · فلوس · خدمات  +  الرئيسية الجديدة
   ============================================================ */
function orderPaidOf(o) {
  if (o.paid != null) return num(o.paid);
  return o.status === 'مكتمل' ? num(o.total) : 0;
}
function owesOf(o) { return Math.max(0, num(o.total) - orderPaidOf(o)); }
function openOrders() { return (S.data.orders || []).filter((o) => o.status !== 'ملغي'); }
function dueDateOf(o) {
  if (o.dueAt) return o.dueAt;
  const base = isoLocalDate(o.createdAt) || todayISO();
  return addDays(base, 7);
}
function dueBucket(o) {
  return daysLeft(dueDateOf(o)) < 0 ? 'overdue' : 'soon';
}
function masterFlag(a) {
  const free = freeSeatsOfAccount(a.id);
  const days = a.expiryAt ? daysLeft(a.expiryAt) : null;
  const soon = days !== null && days <= 7;
  return { free, days, soon, low: free <= 0, flag: soon || free <= 0 };
}

VIEWS.home = function () {
  const exp3 = (S.data.subscriptions || []).filter((s) => !s.cancelled && daysLeft(s.endAt) >= 0 && daysLeft(s.endAt) <= 3);
  const debtors = openOrders().filter((o) => owesOf(o) > 0);
  const owed = debtors.reduce((n, o) => n + owesOf(o), 0);
  const masters = (S.data.accounts || []).filter((a) => masterFlag(a).flag);
  const masterDays = masters.filter((a) => masterFlag(a).soon).length;
  const masterLow = masters.filter((a) => masterFlag(a).low).length;

  let body = '';
  if (needsBackup()) {
    body += '<div class="card tight" style="background:var(--gold-soft);border-color:transparent">' +
      '<div class="row between"><div class="grow b small" style="color:var(--gold)">اعمل نسخة احتياطية</div>' +
      '<button class="btn sm" data-act="go" data-route="#/backup">نسخ</button></div></div>';
  }

  body += '<div class="list">' +
    '<div class="item" data-act="go" data-route="#/follow">' +
      '<div class="thumb">' + svg('subs') + '</div>' +
      '<div class="grow"><div class="b wrapname">بينتهي خلال 3 أيام</div>' +
      '<div class="tiny muted">' + (exp3.length ? exp3.length + ' عميل محتاج متابعة' : 'مفيش حد قريب يخلص') + '</div></div>' +
      (exp3.length ? '<span class="chip gold">' + exp3.length + '</span>' : '') + svg('back', 'muted') + '</div>' +
    '<div class="item" data-act="go" data-route="#/money">' +
      '<div class="thumb">' + svg('money') + '</div>' +
      '<div class="grow"><div class="b wrapname">عليه فلوس</div>' +
      '<div class="tiny muted">' + (debtors.length ? debtors.length + ' عميل · ' + money(owed) : 'مفيش متأخرات') + '</div></div>' +
      (debtors.length ? '<span class="chip red">' + money(owed) + '</span>' : '') + svg('back', 'muted') + '</div>' +
    '<div class="item" data-act="go" data-route="#/accounts">' +
      '<div class="thumb">' + svg('key') + '</div>' +
      '<div class="grow"><div class="b wrapname">حسابات رئيسية محتاجة انتباه</div>' +
      '<div class="tiny muted">' + (masters.length ? masterDays + ' قرب ينتهي · ' + masterLow + ' أماكنها خلصت' : 'كل الحسابات تمام') + '</div></div>' +
      (masters.length ? '<span class="chip gold">' + masters.length + '</span>' : '') + svg('back', 'muted') + '</div>' +
    '</div>';

  body += '<div class="grid2" style="margin-top:10px">' +
    '<button class="btn" data-act="go" data-route="#/order/new">' + svg('plus') + ' طلب جديد</button>' +
    '<button class="btn ghost" data-act="go" data-route="#/follow">تجديد أو تسجيل دفع</button>' +
    '</div>';

  return { title: 'Social Deals', body, tab: 'home' };
};

/* ---------------- متابعة ---------------- */
const FOLLOW_FILTERS = [['today', 'النهاردة'], ['tomorrow', 'بكره'], ['d3', 'خلال 3 أيام'], ['d7', 'خلال 7 أيام'], ['expired', 'انتهى ولسه مجددش']];

VIEWS.follow = function () {
  const f = S.ui.followFilter || 'd3';
  const today = todayISO();
  const rows = (S.data.subscriptions || []).filter((s) => {
    if (s.cancelled) return false;
    if (s.snoozedUntil && s.snoozedUntil >= today) return false;
    const d = daysLeft(s.endAt);
    if (f === 'today') return d === 0;
    if (f === 'tomorrow') return d === 1;
    if (f === 'd3') return d >= 0 && d <= 3;
    if (f === 'd7') return d >= 0 && d <= 7;
    return d < 0;
  }).sort((a, b) => a.endAt.localeCompare(b.endAt));

  const seg = '<div class="seg wrap">' + FOLLOW_FILTERS.map(([k, l]) =>
    '<button data-act="follow-filter" data-k="' + k + '" class="' + (f === k ? 'active' : '') + '">' + l + '</button>').join('') + '</div>';

  let body = seg + '<div class="list">' + (rows.length ? rows.map((s) => {
    const c = byId('customers', s.customerId);
    const o = byId('orders', s.orderId);
    const owes = o ? owesOf(o) : 0;
    const d = daysLeft(s.endAt);
    return '<div class="card" style="margin-bottom:8px">' +
      '<div class="row between"><div class="grow"><div class="b wrapname">' + esc(c ? c.name : 'عميل محذوف') + '</div>' +
      '<div class="tiny muted clamp2">' + esc(productName(s.productId)) + ' · بينتهي ' + fmtDate(s.endAt) + ' · ' +
      (d < 0 ? 'متأخر ' + Math.abs(d) + ' يوم' : d === 0 ? 'النهاردة' : 'فاضل ' + d + ' يوم') + '</div></div>' +
      (owes > 0 ? '<span class="chip red">عليه ' + money(owes) + '</span>' : '<span class="chip ok">مدفوع</span>') + '</div>' +
      '<div class="grid3" style="margin-top:8px">' +
      '<button class="btn sm ghost" data-act="sub-wa" data-id="' + s.id + '">' + svg('whatsapp') + ' واتساب</button>' +
      '<button class="btn sm" data-act="sub-renew" data-id="' + s.id + '">تجديد</button>' +
      '<button class="btn sm ghost" data-act="sub-snooze" data-id="' + s.id + '">تأجيل</button>' +
      '</div></div>';
  }).join('') : emptyBox('مفيش حد في القسم ده', 'subs')) + '</div>';

  const masters = (S.data.accounts || []).slice().sort((a, b) => String(a.expiryAt || '').localeCompare(String(b.expiryAt || '')));
  body += '<div class="b small" style="margin:14px 2px 6px">الحسابات الرئيسية</div>';
  body += masters.length ? '<div class="list">' + masters.map((a) => {
    const m = masterFlag(a);
    const sold = seatsOf(a.id).length;
    return '<div class="item" data-act="account-edit" data-id="' + a.id + '">' +
      '<div class="thumb">' + svg('key') + '</div>' +
      '<div class="grow"><div class="b small wrapname" style="direction:ltr;text-align:right;overflow-wrap:anywhere">' + esc(a.email) + '</div>' +
      '<div class="tiny muted clamp2">' + sold + ' مبيع · فاضي ' + m.free +
      (a.expiryAt ? ' · ينتهي ' + fmtDate(a.expiryAt) : ' · بدون تاريخ') +
      (a.renewalCost ? ' · تجديد ' + money(a.renewalCost) : '') + '</div></div>' +
      (m.flag ? '<span class="chip gold">' + (m.soon ? 'قرب ينتهي' : 'أماكن خلصت') + '</span>' : '') + '</div>';
  }).join('') + '</div>' : emptyBox('مفيش حسابات رئيسية', 'key');

  return { title: 'متابعة', body, tab: 'follow' };
};

/* ---------------- فلوس ---------------- */
VIEWS.money = function () {
  const orders = openOrders().filter((o) => owesOf(o) > 0);
  const overdue = orders.filter((o) => dueBucket(o) === 'overdue');
  const soon = orders.filter((o) => dueBucket(o) === 'soon');
  const sum = (arr) => arr.reduce((n, o) => n + owesOf(o), 0);

  let body = '<div class="grid2">' +
    '<div class="stat"><div class="k">متأخر</div><div class="v">' + money(sum(overdue)) + '</div></div>' +
    '<div class="stat"><div class="k">مستحق قريب</div><div class="v">' + money(sum(soon)) + '</div></div>' +
    '</div>';

  body += '<div class="b small" style="margin:12px 2px 6px">مين عليه فلوس</div>';
  body += orders.length ? '<div class="list">' + orders.map((o) => {
    const paid = orderPaidOf(o);
    return '<div class="card" style="margin-bottom:8px">' +
      '<div class="row between"><div class="grow"><div class="b wrapname">' + esc(customerName(o.customerId)) + '</div>' +
      '<div class="tiny muted clamp2">' + esc(o.number) + ' · ' + fmtDate(isoLocalDate(o.createdAt)) + ' · دفع ' + money(paid) + ' من ' + money(o.total) + '</div></div>' +
      '<span class="chip ' + (dueBucket(o) === 'overdue' ? 'red' : 'gold') + '">عليه ' + money(owesOf(o)) + '</span></div>' +
      '<div class="grid2" style="margin-top:8px">' +
      '<button class="btn sm" data-act="order-pay" data-id="' + o.id + '">سجّل دفع</button>' +
      '<button class="btn sm ghost" data-act="wa-order" data-id="' + o.id + '">' + svg('whatsapp') + ' واتساب</button>' +
      '</div></div>';
  }).join('') + '</div>' : emptyBox('مفيش حد عليه فلوس', 'money');

  const month = todayISO().slice(0, 8) + '01';
  const byMethod = {};
  openOrders().forEach((o) => {
    const d = isoLocalDate(o.createdAt);
    if (d < month) return;
    const p = orderPaidOf(o);
    if (p <= 0) return;
    const m = o.paymentMethod || 'كاش';
    byMethod[m] = (byMethod[m] || 0) + p;
  });
  const methods = ['كاش', 'فودافون كاش', 'إنستاباي', 'تحويل بنكي'];
  body += '<div class="b small" style="margin:14px 2px 6px">كاش الشهر ده</div>';
  body += '<div class="card">' + methods.map((m) => '<div class="row between small" style="margin-bottom:4px"><span class="muted">' + m + '</span><span>' + money(byMethod[m] || 0) + '</span></div>').join('') +
    '<div class="row between" style="margin-top:6px;border-top:1px solid var(--line);padding-top:6px"><span class="b small">الإجمالي</span><span class="b">' +
    money(methods.reduce((n, m) => n + (byMethod[m] || 0), 0)) + '</span></div></div>';

  const exps = (S.data.expenses || []).filter((e) => String(e.date || '') >= month).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  body += '<div class="row between" style="margin:14px 2px 6px"><div class="b small">مصروفات الشهر</div>' +
    '<button class="btn sm" data-act="expense-new">' + svg('plus') + ' مصروف</button></div>';
  body += exps.length ? '<div class="list">' + exps.map((e) =>
    '<div class="item" data-act="expense-edit" data-id="' + e.id + '"><div class="thumb">' + svg('money') + '</div>' +
    '<div class="grow"><div class="b small wrapname">' + esc(e.note || 'مصروف') + '</div><div class="tiny muted">' + fmtDate(e.date) + '</div></div>' +
    '<div class="b small" style="flex:0 0 auto">' + money(e.amount) + '</div></div>').join('') + '</div>'
    : '<div class="card small muted">مفيش مصروفات مسجلة الشهر ده.</div>';

  return { title: 'فلوس', body, tab: 'money' };
};

/* ---------------- خدمات ---------------- */
VIEWS.services = function () {
  const month = todayISO().slice(0, 8) + '01';
  const rows = (S.data.products || []).map((p) => {
    let qty = 0, revenue = 0, cost = 0;
    openOrders().forEach((o) => {
      if (isoLocalDate(o.createdAt) < month) return;
      (o.items || []).forEach((it) => {
        if (it.productId !== p.id) return;
        qty += num(it.qty || 1);
        revenue += num(it.lineTotal);
        cost += num(it.unitCost != null ? it.unitCost : p.purchasePrice) * num(it.qty || 1);
      });
    });
    return { p, qty, revenue, cost, profit: revenue - cost, per: qty ? (revenue - cost) / qty : 0, free: aAvailable(p) };
  }).sort((a, b) => b.profit - a.profit);

  const body = rows.length ? '<div class="list">' + rows.map((r) =>
    '<div class="card" style="margin-bottom:8px" data-act="product-edit" data-id="' + r.p.id + '">' +
    '<div class="row between"><div class="grow"><div class="b wrapname">' + esc(r.p.name) + '</div>' +
    '<div class="tiny muted">' + r.qty + ' اشتراك الشهر ده · متاح ' + r.free + '</div></div>' +
    (r.profit < 0 ? '<span class="chip red">خسارة</span>' : '<span class="chip ok">' + money(r.profit) + '</span>') + '</div>' +
    '<div class="row between tiny muted" style="margin-top:6px">' +
    '<span>إيراد ' + money(r.revenue) + '</span><span>تكلفة ' + money(r.cost) + '</span><span>ربح/اشتراك ' + money(r.per) + '</span></div>' +
    '</div>').join('') + '</div>' : emptyBox('مفيش خدمات', 'box');

  return { title: 'خدمات', body, tab: 'services', fab: { act: 'go', route: '#/product/new', icon: 'plus', label: 'خدمة جديدة' } };
};

/* ---- shell patch: five-tab bar + money icon (keeps the split ui files untouched) ---- */
if (typeof ICON !== 'undefined') {
  ICON.money = ICON.money || '<rect x="3" y="6" width="18" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 9.5h.01M17.5 14.5h.01"/>';
  ICON.chat = ICON.chat || '<path d="M20 12a7.5 7.5 0 0 1-10.8 6.8L4 20l1.2-4.4A7.5 7.5 0 1 1 20 12z"/><path d="M9 11h6M9 14h4"/>';
  ICON.send = ICON.send || '<path d="M4 12l16-8-6 16-2.5-6.5z"/><path d="M11.5 13.5 20 4"/>';
}
if (typeof TABS !== 'undefined' && TABS.length && TABS[1] && TABS[1].id !== 'follow') {
  TABS.length = 0;
  TABS.push(
    { id: 'home', route: '#/home', label: 'الرئيسية', icon: 'home' },
    { id: 'follow', route: '#/follow', label: 'متابعة', icon: 'subs' },
    { id: 'money', route: '#/money', label: 'فلوس', icon: 'money' },
    { id: 'services', route: '#/services', label: 'خدمات', icon: 'box' },
    { id: 'more', route: '#/more', label: 'المزيد', icon: 'more' }
  );
}
