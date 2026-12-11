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
  ctx.textAlign = 'center'; ctx.fillText('الكمية', 300, y);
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
