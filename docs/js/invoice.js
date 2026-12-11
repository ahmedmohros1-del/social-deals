/* ============================================================
   Invoice: drawn on canvas -> PNG, and wrapped into a PDF
   ============================================================ */
const BRAND = { name: 'Social Deals', teal: '#0f766e', tealSoft: '#e3f2ef', ink: '#14332e', muted: '#6b7f7a', line: '#e4ded2', gold: '#b7791f' };

function wrapText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let line = '';
  words.forEach((w) => {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxWidth && line) { lines.push(line); line = w; }
    else line = t;
  });
  if (line) lines.push(line);
  return lines;
}

function drawInvoice(order) {
  const items = order.items || [];
  const W = 760;
  const H = 470 + items.length * 56 + 130;
  const scale = 2;
  const c = document.createElement('canvas');
  c.width = W * scale; c.height = H * scale;
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  ctx.direction = 'rtl';
  ctx.textBaseline = 'alphabetic';

  const pad = 44;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);

  /* header */
  ctx.fillStyle = BRAND.teal;
  ctx.fillRect(0, 0, W, 132);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.font = '700 27px "Segoe UI", Tahoma, Arial';
  ctx.fillText(BRAND.name, W - pad, 62);
  ctx.font = '400 15px "Segoe UI", Tahoma, Arial';
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.fillText('فاتورة اشتراك رقم ' + order.number, W - pad, 92);
  ctx.textAlign = 'left';
  ctx.font = '700 16px "Segoe UI", Tahoma, Arial';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(fmtDate(String(order.createdAt).slice(0, 10)), pad, 62);
  ctx.font = '400 13px "Segoe UI", Tahoma, Arial';
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.fillText('العملة: جنيه مصري', pad, 92);

  /* customer box */
  const c2 = byId('customers', order.customerId);
  ctx.fillStyle = BRAND.tealSoft;
  ctx.fillRect(pad, 168, W - pad * 2, 92);
  ctx.fillStyle = BRAND.ink;
  ctx.textAlign = 'right';
  ctx.font = '700 17px "Segoe UI", Tahoma, Arial';
  ctx.fillText(c2 ? c2.name : 'عميل', W - pad - 18, 200);
  ctx.font = '400 14px "Segoe UI", Tahoma, Arial';
  ctx.fillStyle = BRAND.muted;
  if (c2 && c2.phone) {
    const label = 'هاتف: ';
    ctx.direction = 'rtl'; ctx.textAlign = 'right';
    ctx.fillText(label, W - pad - 18, 226);
    const lw = ctx.measureText(label).width;
    ctx.direction = 'ltr'; ctx.textAlign = 'right';
    ctx.fillText(String(c2.phone), W - pad - 18 - lw - 2, 226);
    ctx.direction = 'rtl';
  } else {
    ctx.fillText('بدون رقم هاتف', W - pad - 18, 226);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = BRAND.ink;
  ctx.font = '700 15px "Segoe UI", Tahoma, Arial';
  ctx.fillText('طريقة الدفع: ' + (order.paymentMethod || '—'), pad + 18, 200);
  ctx.font = '400 13px "Segoe UI", Tahoma, Arial';
  ctx.fillStyle = BRAND.muted;
  ctx.fillText('الحالة: ' + (order.status || ''), pad + 18, 226);

  /* table head */
  let y = 306;
  ctx.fillStyle = BRAND.ink;
  ctx.font = '700 14px "Segoe UI", Tahoma, Arial';
  ctx.textAlign = 'right'; ctx.fillText('الصنف', W - pad, y);
  ctx.textAlign = 'center'; ctx.fillText('العدد', 300, y);
  ctx.fillText('سعر الوحدة', 210, y);
  ctx.textAlign = 'left'; ctx.fillText('الإجمالي', pad, y);
  y += 12;
  ctx.strokeStyle = BRAND.line; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(W - pad, y); ctx.stroke();
  y += 30;

  items.forEach((it) => {
    ctx.fillStyle = BRAND.ink;
    ctx.font = '600 14px "Segoe UI", Tahoma, Arial';
    ctx.textAlign = 'right';
    const lines = wrapText(ctx, it.name, 260);
    ctx.fillText(lines[0] || '', W - pad, y);
    ctx.textAlign = 'center';
    ctx.font = '400 14px "Segoe UI", Tahoma, Arial';
    ctx.fillText(String(it.qty), 300, y);
    ctx.fillText(money(it.unitPrice), 210, y);
    ctx.textAlign = 'left';
    ctx.font = '700 14px "Segoe UI", Tahoma, Arial';
    ctx.fillText(money(it.lineTotal), pad, y);
    y += 24;
    if (lines.length > 1) {
      ctx.textAlign = 'right'; ctx.font = '400 12px "Segoe UI", Tahoma, Arial'; ctx.fillStyle = BRAND.muted;
      lines.slice(1).forEach((l) => { ctx.fillText(l, W - pad, y); y += 18; });
    }
    ctx.strokeStyle = '#f1ece2';
    ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(W - pad, y); ctx.stroke();
    y += 26;
  });

  /* totals */
  y += 6;
  const row = (label, value, bold) => {
    ctx.textAlign = 'right';
    ctx.font = (bold ? '700 16px' : '400 14px') + ' "Segoe UI", Tahoma, Arial';
    ctx.fillStyle = bold ? BRAND.ink : BRAND.muted;
    ctx.fillText(label, W - pad - 150, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = BRAND.ink;
    ctx.fillText(value, pad + 150, y);
    y += bold ? 30 : 26;
  };
  row('الإجمالي قبل الخصم', money(order.subtotal));
  row('الخصم', money(order.discount));
  ctx.strokeStyle = BRAND.line; ctx.beginPath(); ctx.moveTo(pad + 100, y - 14); ctx.lineTo(W - pad - 100, y - 14); ctx.stroke();
  row('الإجمالي', money(order.total), true);

  if (order.notes) {
    y += 10;
    ctx.textAlign = 'right'; ctx.fillStyle = BRAND.muted; ctx.font = '400 12.5px "Segoe UI", Tahoma, Arial';
    wrapText(ctx, 'ملاحظات: ' + order.notes, W - pad * 2).forEach((l) => { ctx.fillText(l, W - pad, y); y += 18; });
  }

  /* footer */
  ctx.fillStyle = BRAND.tealSoft;
  ctx.fillRect(0, H - 96, W, 96);
  ctx.textAlign = 'center';
  ctx.fillStyle = BRAND.teal;
  ctx.font = '700 14px "Segoe UI", Tahoma, Arial';
  ctx.fillText('شكراً لتعاملك معنا · ' + BRAND.name, W / 2, H - 56);
  ctx.fillStyle = BRAND.muted;
  ctx.font = '400 12px "Segoe UI", Tahoma, Arial';
  ctx.fillText('هذه الفاتورة صادرة من تطبيق إدارة الاشتراكات · ' + fmtDate(todayISO()), W / 2, H - 32);
  return c;
}

/* ---------- PDF with the invoice image inside ---------- */
function pdfFromJpeg(jpegBytes, pxW, pxH, pageW, pageH) {
  const parts = [];
  let length = 0;
  const push = (x) => {
    const b = typeof x === 'string' ? new TextEncoder().encode(x) : x;
    parts.push(b); length += b.length; return b.length;
  };
  const offsets = [];
  const obj = (n, body) => { offsets[n] = length; push(n + ' 0 obj\n' + body + '\nendobj\n'); };
  push('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  obj(1, '<</Type/Catalog/Pages 2 0 R>>');
  obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>');
  obj(3, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + pageW + ' ' + pageH + ']/Resources<</XObject<</Im0 5 0 R>>>>/Contents 4 0 R>>');
  const content = 'q\n' + pageW + ' 0 0 ' + pageH + ' 0 0 cm\n/Im0 Do\nQ\n';
  obj(4, '<</Length ' + content.length + '>>\nstream\n' + content + 'endstream');
  offsets[5] = length;
  push('5 0 obj\n<</Type/XObject/Subtype/Image/Width ' + pxW + '/Height ' + pxH + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + jpegBytes.length + '>>\nstream\n');
  push(jpegBytes);
  push('\nendstream\nendobj\n');
  const xrefStart = length;
  let xref = 'xref\n0 6\n0000000000 65535 f \n';
  for (let i = 1; i <= 5; i++) xref += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  push(xref + 'trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n' + xrefStart + '\n%%EOF\n');
  const out = new Uint8Array(length);
  let o = 0;
  parts.forEach((p) => { out.set(p, o); o += p.length; });
  return out;
}

async function invoiceBlobs(order) {
  const canvas = drawInvoice(order);
  const pngUrl = canvas.toDataURL('image/png');
  const jpegUrl = canvas.toDataURL('image/jpeg', 0.92);
  const pngBlob = await (await fetch(pngUrl)).blob();
  const jpegBytes = B64.dec(jpegUrl.split(',')[1]);
  const pageW = 595, pageH = Math.round(595 * canvas.height / canvas.width);
  const pdfBytes = pdfFromJpeg(jpegBytes, canvas.width, canvas.height, pageW, pageH);
  const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });
  return { pngUrl, pngBlob, pdfBlob, name: 'invoice-' + order.number };
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 8000);
  return 'saved';
}
async function shareBlob(blob, filename, title) {
  try {
    const file = new File([blob], filename, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
      await navigator.share({ files: [file], title: title || filename });
      return 'shared';
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return 'aborted';
  }
  return 'unavailable';
}
async function shareOrSave(blob, filename, title) {
  const r = await shareBlob(blob, filename, title);
  if (r === 'shared' || r === 'aborted') return r;
  return downloadBlob(blob, filename);
}

ACTIONS['invoice'] = async (d) => {
  const o = byId('orders', d.id);
  if (!o) return;
  toast('جاري تجهيز الفاتورة…');
  const { pngUrl, pngBlob, pdfBlob, name } = await invoiceBlobs(o);
  openSheet('<h2>فاتورة ' + esc(o.number) + '</h2><p class="sheet-sub">صورة PNG أو ملف PDF جاهز للمشاركة</p>' +
    '<img class="invoice-img" src="' + pngUrl + '" alt="فاتورة">' +
    '<div class="sheet-actions" style="flex-wrap:wrap">' +
    '<button class="btn" data-act="invoice-share-png" data-id="' + o.id + '">' + svg('share') + ' مشاركة PNG</button>' +
    '<button class="btn soft" data-act="invoice-share-pdf" data-id="' + o.id + '">' + svg('share') + ' مشاركة PDF</button>' +
    '</div>' +
    '<div class="sheet-actions">' +
    '<button class="btn ghost" data-act="invoice-save-png" data-id="' + o.id + '">' + svg('download') + ' تنزيل PNG</button>' +
    '<button class="btn ghost" data-act="invoice-save-pdf" data-id="' + o.id + '">' + svg('download') + ' تنزيل PDF</button>' +
    '</div>' +
    '<div class="sheet-actions"><button class="btn ghost" data-act="sheet-close">إغلاق</button></div>' +
    '<div class="hint" style="margin-top:10px">المشاركة بتفتح قائمة تطبيقات الموبايل (واتساب، تيليجرام…). لو المشاركة مش متاحة، الملف بيتنزل في التنزيلات.</div>');
  S.ui.invoiceCache = { pngBlob, pdfBlob, name };
};
const invBlob = async (id, kind) => {
  const o = byId('orders', id);
  if (!o) return null;
  if (S.ui.invoiceCache && S.ui.invoiceCache.name === 'invoice-' + o.number) return S.ui.invoiceCache;
  const b = await invoiceBlobs(o); S.ui.invoiceCache = b; return b;
};
ACTIONS['invoice-share-png'] = async (d) => {
  const b = await invBlob(d.id); if (!b) return;
  const r = await shareOrSave(b.pngBlob, b.name + '.png', 'فاتورة');
  if (r === 'saved') toast('تم تنزيل الصورة');
};
ACTIONS['invoice-share-pdf'] = async (d) => {
  const b = await invBlob(d.id); if (!b) return;
  const r = await shareOrSave(b.pdfBlob, b.name + '.pdf', 'فاتورة');
  if (r === 'saved') toast('تم تنزيل ملف PDF');
};
ACTIONS['invoice-save-png'] = async (d) => {
  const b = await invBlob(d.id); if (!b) return;
  await shareOrSave(b.pngBlob, b.name + '.png'); toast('تم تنزيل الصورة');
};
ACTIONS['invoice-save-pdf'] = async (d) => {
  const b = await invBlob(d.id); if (!b) return;
  await shareOrSave(b.pdfBlob, b.name + '.pdf'); toast('تم تنزيل ملف PDF');
};


/* ---- المساعد (bundled here: it needs ACTIONS from actions.js) ---- */
/* ============================================================
   المساعد: local Arabic Q&A over the app's own data.
   No network. Every number is computed from IndexedDB.
   ============================================================ */

const AR_D = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };

/* strip diacritics, unify letter shapes, latin digits, drop punctuation */
function aNorm(s) {
  return String(s || '')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[٠-٩]/g, (d) => AR_D[d])
    .replace(/[إأآٱا]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ئ/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}
const aHas = (t, words) => words.some((w) => t.includes(aNorm(w)));
const aWord = (t, words) => words.some((w) => t.split(' ').includes(aNorm(w)));
const BRAND_AR = { 'يوتيوب': 'youtube', 'سبوتيفاي': 'spotify', 'سبوتيفى': 'spotify', 'نتفليكس': 'netflix', 'شاهد': 'shahid', 'ديزني': 'disney', 'انغامي': 'anghami', 'جيميناي': 'gemini', 'جيميني': 'gemini', 'شات جي بي تي': 'chatgpt', 'كانفا': 'canva' };
function aBrandText(t) {
  let out = t;
  for (const k of Object.keys(BRAND_AR)) if (t.includes(aNorm(k))) out += ' ' + BRAND_AR[k];
  return out;
}

/* ---------------- dates ---------------- */
function aToday() { return todayISO(); }
function aShift(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
function aPeriod(t) {
  if (aHas(t, ['امبارح', 'انبارح', 'امس'])) return { key: 'yesterday', from: aShift(-1), to: aShift(-1), label: 'امبارح' };
  if (aHas(t, ['النهارده', 'النهاردة', 'اليوم', 'دلوقتي'])) return { key: 'today', from: aToday(), to: aToday(), label: 'النهاردة' };
  if (aHas(t, ['بكره', 'بكرة', 'غدا'])) return { key: 'tomorrow', from: aShift(1), to: aShift(1), label: 'بكرة' };
  const nDays = t.match(/(?:خلال|في|بعد|الايام الجايه|الايام القادمه|خلال)?\s*(\d+)\s*(?:يوم|ايام)/);
  if (nDays && aHas(t, ['خلال', 'بعد', 'الايام', 'الجايه', 'القادمه', 'فاضل', 'باقي'])) {
    const n = clampInt(nDays[1], 1, 365);
    return { key: 'days', from: aToday(), to: aShift(n), label: 'خلال ' + n + ' يوم' };
  }
  if (aHas(t, ['الاسبوع', 'اسبوع', '7 ايام'])) return { key: 'week', from: aShift(-6), to: aToday(), label: 'الأسبوع ده' };
  if (aHas(t, ['الشهر', 'شهر'])) return { key: 'month', from: aToday().slice(0, 8) + '01', to: aToday(), label: 'الشهر ده' };
  return null;
}

/* ---------------- entity match ---------------- */
function aCustomer(t) {
  const rows = S.data.customers || [];
  let best = null;
  for (const c of rows) {
    const n = aNorm(c.name);
    if (!n) continue;
    if (t.includes(n)) { if (!best || n.length > aNorm(best.name).length) best = c; continue; }
    const parts = n.split(' ').filter((w) => w.length > 2);
    if (parts.length && parts.every((w) => t.includes(w))) { if (!best) best = c; continue; }
    if (parts.some((w) => t.split(' ').includes(w))) { if (!best) best = c; }
  }
  return best;
}
function aCustomersNamed(t) {
  const rows = S.data.customers || [];
  return rows.filter((c) => {
    const n = aNorm(c.name);
    return n && (t.includes(n) || n.split(' ').filter((w) => w.length > 2).some((w) => t.includes(w)));
  });
}
function aService(t) {
  t = aBrandText(t);
  const prods = S.data.products || [];
  let best = null;
  for (const p of prods) {
    const n = aNorm(p.name);
    if (t.includes(n)) { if (!best || n.length > aNorm(best.name).length) best = p; continue; }
    const key = n.split(' ')[0];
    if (key && key.length > 2 && t.includes(key)) { if (!best) best = p; }
  }
  if (best) return best;
  for (const pl of S.data.platforms || []) {
    const n = aNorm(pl.name);
    if (n && t.includes(n)) { const hit = prods.filter((p) => p.platformId === pl.id); if (hit.length) return hit[0]; }
  }
  return null;
}

/* ---------------- data helpers ---------------- */
function aAvailable(p) {
  const accs = accountsOfProduct(p.id);
  if (accs.length) return freeSeatsOfProduct(p.id);
  return num(p.qty);
}
function aOrderDate(o) { return String(o.createdAt || '').slice(0, 10); }
function aActiveOrders() { return (S.data.orders || []).filter((o) => o.status !== 'ملغي'); }
function aProfit(o) {
  return (o.items || []).reduce((sum, it) => {
    const p = byId('products', it.productId);
    const buy = p ? num(p.purchasePrice) : 0;
    return sum + (num(it.unitPrice) - buy) * num(it.qty || 1);
  }, 0);
}
function aInRange(date, per) { return (!per || (date >= per.from && date <= per.to)); }
function aList(lines, max) {
  const l = lines.slice(0, max || 5);
  return l;
}

/* ---------------- the answer ---------------- */
function aAnswer(raw) {
  const t = aNorm(raw);
  const per = aPeriod(t);
  const cust = aCustomer(t);
  const svc = aService(t);
  const numM = t.match(/\d+/);

  if (!t) return { text: 'اكتب سؤالك وأنا أحسبه من بياناتك.' };

  /* accounts left for one service */
  if (svc && aHas(t, ['كام حساب', 'حسابات متاحه', 'كام مكان', 'اماكن فاضيه', 'فاضي كام', 'متاح كام'])) {
    const accs = accountsOfProduct(svc.id);
    const free = aAvailable(svc);
    const how = accs.length ? 'من ' + accs.length + ' حساب مشترك' : 'من غير حسابات مشتركة';
    return { text: 'عندك ' + num(free) + ' متاح في ' + svc.name + ' (' + how + ').' };
  }

  /* services with no availability / one left */
  if (aHas(t, ['خلص', 'خلصت', 'مفيش حساب', 'مفيش مكان', 'وقف']) && aHas(t, ['خدمه', 'خدمات', 'حساب', 'حسابات', 'متاح', 'اماكن'])) {
    const out = (S.data.products || []).filter((p) => aAvailable(p) <= 0);
    return out.length
      ? { text: 'الخدمات اللي مفيش فيها متاح:', list: out.map((p) => p.name) }
      : { text: 'كل الخدمات فيها متاح، مفيش حاجة خلصت.' };
  }
  if (aHas(t, ['فاضل', 'اخر حساب', 'حساب واحد', 'قرب يخلص'])) {
    const one = (S.data.products || []).filter((p) => aAvailable(p) === 1);
    return one.length
      ? { text: 'الخدمات اللي فاضلها حساب واحد بس:', list: one.map((p) => p.name) }
      : { text: 'مفيش خدمة فاضلها حساب واحد بس.' };
  }

  /* best / worst selling */
  if (aHas(t, ['اكتر', 'افضل', 'اعلي', 'احسن']) && aHas(t, ['بيع', 'مبيع', 'بيتباع', 'خدمه', 'خدمات'])) {
    const stat = (S.data.products || []).map((p) => {
      const items = aActiveOrders().flatMap((o) => (o.items || []).filter((it) => it.productId === p.id));
      return { p, qty: items.reduce((n, it) => n + num(it.qty || 1), 0) };
    }).sort((a, b) => b.qty - a.qty);
    const top = stat[0];
    if (!top || !top.qty) return { text: 'مفيش مبيعات مسجلة لسه، فمش عارف أقول أكتر خدمة.' };
    const tied = stat.filter((x) => x.qty === top.qty);
    if (tied.length > 1) return { text: 'مفيش خدمة متقدمة، دول متساويين بعدد ' + top.qty + ' اشتراك كل واحدة:', list: tied.map((x) => x.p.name) };
    return { text: 'أكتر خدمة بتبيعها ' + top.p.name + ' بعدد ' + top.qty + ' اشتراك.', list: stat.slice(1, 3).filter((x) => x.qty).map((x) => x.p.name + ' — ' + x.qty) };
  }
  if (aHas(t, ['اقل', 'اضعف', 'اسوا']) && aHas(t, ['بيع', 'مبيع', 'خدمه', 'خدمات'])) {
    const stat = (S.data.products || []).map((p) => {
      const items = aActiveOrders().flatMap((o) => (o.items || []).filter((it) => it.productId === p.id));
      return { p, qty: items.reduce((n, it) => n + num(it.qty || 1), 0) };
    }).sort((a, b) => a.qty - b.qty);
    const low = stat[0];
    if (!low) return { text: 'مفيش خدمات مسجلة.' };
    const tied = stat.filter((x) => x.qty === low.qty);
    if (tied.length > 1) return { text: 'دول أقل خدمات مبيعاً ومتساويين بعدد ' + low.qty + ' اشتراك:', list: tied.map((x) => x.p.name) };
    return { text: 'أقل خدمة بتبيعها ' + low.p.name + ' بعدد ' + low.qty + ' اشتراك.' };
  }

  /* expiring subscriptions */
  if (aHas(t, ['ينتهي', 'هينتهي', 'تنتهي', 'بيخلص', 'هيخلص', 'ينتهوا', 'نهايته'])) {
    const p = per ? (per.key === 'week' ? { from: aToday(), to: aShift(7), label: 'خلال أسبوع' }
      : per.key === 'month' ? { from: aToday(), to: aShift(30), label: 'خلال شهر' }
      : per) : { from: aToday(), to: aShift(7), label: 'خلال أسبوع' };
    const rows = (S.data.subscriptions || []).filter((s) => !s.cancelled && s.endAt >= p.from && s.endAt <= p.to);
    if (!rows.length) return { text: 'مفيش اشتراك بينتهي ' + p.label + '.' };
    return {
      text: rows.length + ' اشتراك بينتهي ' + p.label + ':',
      list: rows.slice(0, 6).map((s) => customerName(s.customerId) + ' — ' + productName(s.productId) + ' · ' + fmtDate(s.endAt)),
    };
  }

  /* money owed / unpaid */
  if (aHas(t, ['مدفعش', 'مستحق', 'عليه فلوس', 'لسه ما دفع', 'متحصل', 'فلوس']) || aWord(t, ['دين', 'مديون'])) {
    const rows = aActiveOrders().filter((o) => o.status !== 'مكتمل');
    if (!rows.length) return { text: 'كل الطلبات متكملة ومتحصلة، مفيش حد عليه فلوس.' };
    const total = rows.reduce((n, o) => n + num(o.total), 0);
    return {
      text: rows.length + ' طلب لسه مش مكتمل بإجمالي ' + money(total) + ':',
      list: rows.slice(0, 6).map((o) => customerName(o.customerId) + ' — ' + money(o.total) + ' · ' + o.status),
    };
  }

  /* profit / earnings */
  if (aHas(t, ['كسبت', 'ربح', 'كسب', 'مكسب', 'دخل', 'ايراد', 'مبيعات'])) {
    const p = per || { from: aToday().slice(0, 8) + '01', to: aToday(), label: 'الشهر ده' };
    const rows = aActiveOrders().filter((o) => aInRange(aOrderDate(o), p));
    if (!rows.length) return { text: 'مفيش طلبات مسجلة ' + p.label + '.' };
    const profit = rows.reduce((n, o) => n + aProfit(o), 0);
    const sales = rows.reduce((n, o) => n + num(o.total), 0);
    return { text: 'كسبت ' + money(profit) + ' ' + p.label + ' من ' + rows.length + ' طلب، وإجمالي البيع ' + money(sales) + '.' };
  }

  /* order counts */
  if (aHas(t, ['كام طلب', 'عدد الطلبات', 'طلبات'])) {
    if (per) {
      const rows = aActiveOrders().filter((o) => aInRange(aOrderDate(o), per));
      return { text: 'عندك ' + rows.length + ' طلب ' + per.label + '.' };
    }
    return { text: 'إجمالي الطلبات ' + aActiveOrders().length + '، منها ' + (S.data.orders.length - aActiveOrders().length) + ' ملغي.' };
  }

  /* customers by name */
  if (aHas(t, ['اسمهم', 'اسمه', 'عملاء', 'عميل'])) {
    const named = aCustomersNamed(t);
    if (named.length) {
      const rows = named.slice(0, 6).map((c) => {
        const subs = (S.data.subscriptions || []).filter((s) => s.customerId === c.id && !s.cancelled && daysLeft(s.endAt) >= 0);
        return c.name + (subs.length ? ' — ' + subs.length + ' اشتراك نشط' : ' — مفيش اشتراك نشط');
      });
      return { text: named.length === 1 ? 'لقيت عميل واحد:' : named.length + ' عميل بالاسم ده:', list: rows };
    }
  }

  /* one customer's subscriptions */
  if (cust) {
    const subs = (S.data.subscriptions || []).filter((s) => s.customerId === cust.id && !s.cancelled);
    const orders = aActiveOrders().filter((o) => o.customerId === cust.id);
    if (!subs.length && !orders.length) return { text: cust.name + ' مسجل عندك بس لسه مفيش طلبات ولا اشتراكات.' };
    const active = subs.filter((s) => daysLeft(s.endAt) >= 0);
    return {
      text: cust.name + ' عنده ' + orders.length + ' طلب و' + active.length + ' اشتراك نشط.',
      list: subs.slice(0, 5).map((s) => productName(s.productId) + ' · بينتهي ' + fmtDate(s.endAt)),
    };
  }

  /* one customer asked by name + subscriptions */
  if (cust && aHas(t, ['اشتراك', 'اشتراكات', 'طلبات', 'عنده', 'بيانات'])) {
    const subs = (S.data.subscriptions || []).filter((s) => s.customerId === cust.id && !s.cancelled);
    const orders = aActiveOrders().filter((o) => o.customerId === cust.id);
    const active = subs.filter((s) => daysLeft(s.endAt) >= 0);
    return {
      text: cust.name + ' عنده ' + orders.length + ' طلب و' + active.length + ' اشتراك نشط.',
      list: subs.slice(0, 5).map((s) => productName(s.productId) + ' · بينتهي ' + fmtDate(s.endAt)),
    };
  }

  /* customers count */
  if (aHas(t, ['كام عميل', 'عدد العملاء', 'كام عميل عندي'])) {
    return { text: 'عندك ' + (S.data.customers || []).length + ' عميل مسجل.' };
  }

  /* active subscriptions */
  if (aHas(t, ['اشتراكات', 'اشتراك'])) {
    const active = (S.data.subscriptions || []).filter((s) => !s.cancelled && daysLeft(s.endAt) >= 0);
    const soon = active.filter((s) => daysLeft(s.endAt) <= 2);
    return { text: 'عندك ' + active.length + ' اشتراك نشط، منهم ' + soon.length + ' بينتهي خلال يومين.' };
  }

  return { text: 'مش قادر أحسب ده من بياناتك.' };
}

/* ---------------- chat screen ---------------- */
const CHAT_CHIPS = ['كام عميل عندي؟', 'كام كسبت الشهر ده؟', 'مين اشتراكه هينتهي خلال 3 أيام؟', 'إيه أكتر خدمة بتبيعها؟', 'مين عليه فلوس؟', 'الخدمات اللي حساباتها خلصت'];

VIEWS.assistant = function () {
  const msgs = S.ui.chat || [];
  let body = '<div class="chat" id="chatList">';

  body += msgs.map((m) => {
    if (m.who === 'me') return '<div class="bub me">' + esc(m.text) + '</div>';
    return '<div class="bub bot">' + esc(m.text) +
      (m.list && m.list.length ? '<ul class="bub-list">' + m.list.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') + '</div>';
  }).join('');
  if (S.ui.chatBusy) body += '<div class="bub bot typing"><i></i><i></i><i></i></div>';
  body += '</div>';
  body += '<div class="chatbar"><input id="chatInput" type="text" placeholder="اكتب سؤالك…" autocomplete="off">' +
    '<button class="btn" data-act="chat-send" aria-label="إرسال">' + svg('send') + '</button></div>';
  return { title: 'المساعد', back: '#/more', body, after: () => { const l = $('#chatList'); if (l) l.scrollTop = l.scrollHeight; } };
};

function aPush(text) {
  S.ui.chat = S.ui.chat || [];
  const v = String(text || '').trim();
  if (!v) return;
  S.ui.chat.push({ who: 'me', text: v });
  S.ui.chatBusy = true;
  render();
  setTimeout(() => {
    const a = aAnswer(v);
    S.ui.chat.push({ who: 'bot', text: a.text, list: a.list });
    S.ui.chatBusy = false;
    render();
  }, 420);
}
ACTIONS['chat-send'] = () => { const el = $('#chatInput'); if (el) aPush(el.value); };
ACTIONS['chat-ask'] = (d) => aPush(d.q);
