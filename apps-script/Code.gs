/**
 * The Bags Edit: order intake (Phase 3)
 *
 * Paste this file into a Google Sheet's Apps Script editor (Extensions > Apps Script).
 * It receives orders from the website, saves them to the "Orders" tab, emails the owner,
 * and (optionally) emails the customer a confirmation.
 * It also receives customer reviews (with Cloudinary photo links) into the "Reviews" tab. Reviews stay hidden
 * until the owner ticks the Approved checkbox, and only approved reviews are served back to the website.
 * Setup steps: docs/PHASE3_SETUP.md
 */

const CONFIG = {
  OWNER_EMAIL: 'thebagsedit0@gmail.com', // new-order alerts go here
  STORE_NAME: 'The Bags Edit',
  ORDERS_SHEET: 'Orders',
  TIMEZONE: 'Asia/Karachi',

  // Keep in sync with src/config.js on the website
  FLAT_SHIPPING: 199,
  FREE_SHIPPING_ABOVE: 3999, // set to null to disable free shipping, applied after the bag + accessory discount
  BUNDLE_DISCOUNT_PERCENT: 10, // bag + accessory deal, keep in sync with BUNDLE_DISCOUNT in src/config.js (0 = off)

  SEND_CUSTOMER_EMAIL: true, // only when the customer typed an email address
  BANK_DETAILS: '', // plain text shown in bank-transfer confirmation emails, e.g. 'Meezan Bank, Title: ..., Acc: ...'

  DEDUPE_SECONDS: 60, // identical order within this window is treated as a double-click
  MAX_ORDERS_PER_PHONE_PER_HOUR: 5,
  MAX_ITEMS: 30,
  MAX_QTY: 20,

  // Reviews (Phase 4)
  REVIEWS_SHEET: 'Reviews',
  CLOUDINARY_CLOUD_NAME: 'gnzhexro', // only photos uploaded to this Cloudinary account are accepted
  MAX_PHOTOS: 3,
  MAX_REVIEWS_PER_HOUR: 20, // across the whole site, a brake against spam floods
  REVIEWS_CACHE_SECONDS: 120, // approved reviews appear on the site up to this long after you tick Approved
};

const HEADERS = [
  'Order ID', 'Created (PKT)', 'Name', 'Phone', 'Email', 'Address', 'City', 'Notes',
  'Items', 'Subtotal', 'Shipping', 'Total', 'Payment', 'Status', 'Flags', 'Items JSON', 'Discount',
];
const REVIEW_HEADERS = ['Review ID', 'Created (PKT)', 'Product ID', 'Product', 'Name', 'Rating', 'Comment', 'Photos', 'Approved'];
const STATUSES = ['New', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
const PAYMENT_LABELS = { cod: 'Cash on Delivery', bank: 'Bank Transfer' };

/* ---------- web app entry points ---------- */

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.action === 'order') return json_(handleOrder_(body));
    if (body.action === 'review') return json_(handleReview_(body));
    return json_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    return json_({ ok: false, error: 'Server error' });
  }
}

function doGet(e) {
  const action = e && e.parameter && e.parameter.action;
  if (action === 'reviews') return json_({ ok: true, reviews: getApprovedReviews_() });
  return json_({ ok: true, service: CONFIG.STORE_NAME + ' orders and reviews', time: new Date().toISOString() });
}

/** Run once from the editor: creates the sheet, asks for permissions and sends a test email. */
function setup() {
  getOrdersSheet_();
  getReviewsSheet_();
  MailApp.sendEmail(CONFIG.OWNER_EMAIL, CONFIG.STORE_NAME + ': order alerts are set up', 'If you can read this, new-order emails will reach this inbox.');
  console.log('Setup complete. Now deploy as a web app (see docs/PHASE3_SETUP.md).');
}

/* ---------- order handling ---------- */

function handleOrder_(body) {
  // Bots fill the hidden "website" field; humans never see it.
  if (body.website) return { ok: false, error: 'Rejected' };

  const clean = validateOrder_(body);
  if (clean.error) return { ok: false, error: clean.error };

  const cache = CacheService.getScriptCache();

  // Double-click / retry protection: same phone + same basket within a minute returns the first order.
  const dupeKey = 'dd_' + hash_(clean.phone + '|' + clean.itemsKey + '|' + clean.paymentMethod);
  const existing = cache.get(dupeKey);
  if (existing) return { ok: true, orderId: existing, duplicate: true };

  // Simple abuse limit per phone number.
  const rlKey = 'rl_' + clean.phone;
  const count = Number(cache.get(rlKey) || 0);
  if (count >= CONFIG.MAX_ORDERS_PER_PHONE_PER_HOUR) return { ok: false, error: 'Too many orders from this number. Please contact us directly.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let order;
  try {
    order = Object.assign({}, clean, { orderId: nextOrderId_(), createdAt: new Date() });
    appendOrder_(order);
  } finally {
    lock.releaseLock();
  }

  cache.put(dupeKey, order.orderId, CONFIG.DEDUPE_SECONDS);
  cache.put(rlKey, String(count + 1), 3600);

  const emailProblems = [];
  try { notifyOwner_(order); } catch (err) { emailProblems.push('owner email failed: ' + err); console.error(err); }
  if (CONFIG.SEND_CUSTOMER_EMAIL && order.email) {
    try { notifyCustomer_(order); } catch (err) { emailProblems.push('customer email failed: ' + err); console.error(err); }
  }
  if (emailProblems.length) flagOrder_(order.orderId, emailProblems.join('; '));

  return { ok: true, orderId: order.orderId };
}

/** Validates the payload and recomputes totals on the server so the client can't set its own. */
function validateOrder_(b) {
  const c = b.customer || {};
  const name = str_(c.name, 80);
  const phone = normalizePhone_(c.phone);
  const email = str_(c.email, 120);
  const address = str_(c.address, 300);
  const city = str_(c.city, 60);
  const notes = str_(c.notes, 400);

  if (name.length < 3) return { error: 'Please enter your full name.' };
  if (!phone) return { error: 'Please enter a valid Pakistani mobile number.' };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Please check your email address.' };
  if (address.length < 10) return { error: 'Please enter your full delivery address.' };
  if (city.length < 2) return { error: 'Please enter your city.' };

  const paymentMethod = PAYMENT_LABELS[b.paymentMethod] ? b.paymentMethod : null;
  if (!paymentMethod) return { error: 'Please choose a payment method.' };

  const rawItems = Array.isArray(b.items) ? b.items : [];
  if (!rawItems.length || rawItems.length > CONFIG.MAX_ITEMS) return { error: 'Your cart is empty or too large.' };
  const items = [];
  for (let i = 0; i < rawItems.length; i++) {
    const it = rawItems[i];
    const qty = Math.floor(Number(it.qty));
    const price = Number(it.price);
    if (!(qty >= 1 && qty <= CONFIG.MAX_QTY) || !(price >= 0 && price < 1000000)) return { error: 'Invalid item in cart.' };
    items.push({ handle: str_(it.handle, 100), title: str_(it.title, 120), price: Math.round(price), qty: qty, kind: ['accessory', 'bundle'].indexOf(it.kind) >= 0 ? it.kind : 'bag' });
  }

  const subtotal = items.reduce(function (n, it) { return n + it.price * it.qty; }, 0);
  const discount = bundleDiscount_(items);
  const payable = subtotal - discount;
  const shipping = CONFIG.FREE_SHIPPING_ABOVE && payable >= CONFIG.FREE_SHIPPING_ABOVE ? 0 : CONFIG.FLAT_SHIPPING;
  const total = payable + shipping;

  const flags = [];
  if (Number(b.total) !== total) flags.push('TOTAL MISMATCH: website said Rs ' + Number(b.total) + ', server calculated Rs ' + total + '. Check prices before confirming.');

  return {
    name: name, phone: phone, email: email, address: address, city: city, notes: notes,
    items: items, itemsKey: items.map(function (i) { return i.handle + 'x' + i.qty; }).join(','),
    subtotal: subtotal, discount: discount, shipping: shipping, total: total, paymentMethod: paymentMethod, flags: flags,
  };
}

/** Bag + accessory deal: with at least one bag in the order, every accessory is CONFIG.BUNDLE_DISCOUNT_PERCENT % off. Same rule as src/lib/discount.js. */
function bundleDiscount_(items) {
  const pct = CONFIG.BUNDLE_DISCOUNT_PERCENT;
  if (!pct) return 0;
  const hasBag = items.some(function (i) { return i.kind === 'bag'; });
  // rounded per item, so the prices the shopper sees add up to the total
  const off = items.filter(function (i) { return i.kind === 'accessory'; }).reduce(function (n, i) { return n + Math.round(i.price * pct / 100) * i.qty; }, 0);
  return hasBag ? off : 0;
}

/* ---------- reviews (Phase 4) ---------- */

function handleReview_(b) {
  if (b.website) return { ok: false, error: 'Rejected' };

  const productId = str_(b.productId, 100);
  const product = str_(b.productTitle, 120);
  const name = str_(b.name, 60);
  const rating = Math.floor(Number(b.rating));
  const comment = str_(b.comment, 1000);
  const photos = Array.isArray(b.photos) ? b.photos.map(function (u) { return String(u || '').trim(); }).filter(String) : [];

  if (!productId || !product) return { ok: false, error: 'Please choose a product.' };
  if (name.length < 2) return { ok: false, error: 'Please enter your name.' };
  if (!(rating >= 1 && rating <= 5)) return { ok: false, error: 'Please choose a star rating.' };
  if (comment.length < 10) return { ok: false, error: 'Please write at least a sentence about the bag.' };
  if (photos.length > CONFIG.MAX_PHOTOS) return { ok: false, error: 'You can add up to ' + CONFIG.MAX_PHOTOS + ' photos.' };
  for (let i = 0; i < photos.length; i++) {
    if (!isAllowedPhotoUrl_(photos[i])) return { ok: false, error: 'Photo upload was not recognised. Please try again.' };
  }

  const cache = CacheService.getScriptCache();
  const dupeKey = 'rd_' + hash_(productId + '|' + name + '|' + comment);
  const existing = cache.get(dupeKey);
  if (existing) return { ok: true, reviewId: existing, duplicate: true };

  const count = Number(cache.get('rv_rate') || 0);
  if (count >= CONFIG.MAX_REVIEWS_PER_HOUR) return { ok: false, error: 'We are receiving a lot of reviews right now. Please try again later.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let reviewId;
  try {
    reviewId = 'RV-' + Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyMMdd') + '-' + String(getReviewsSheet_().getLastRow()).padStart(3, '0');
    getReviewsSheet_().appendRow([
      reviewId, Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm'),
      productId, product, name, rating, comment, photos.join('\n'), false,
    ]);
  } finally {
    lock.releaseLock();
  }
  cache.put(dupeKey, reviewId, 600);
  cache.put('rv_rate', String(count + 1), 3600);

  try {
    notifyOwnerOfReview_({ reviewId: reviewId, product: product, name: name, rating: rating, comment: comment, photos: photos });
  } catch (err) { console.error(err); }

  return { ok: true, reviewId: reviewId };
}

function isAllowedPhotoUrl_(u) {
  const m = /^https:\/\/res\.cloudinary\.com\/([A-Za-z0-9_-]+)\/image\/upload\/[^\s"'<>]+$/.exec(u);
  if (!m || u.length > 400) return false;
  return !CONFIG.CLOUDINARY_CLOUD_NAME || m[1] === CONFIG.CLOUDINARY_CLOUD_NAME;
}

function getReviewsSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.REVIEWS_SHEET);
  if (!sheet) sheet = ss.insertSheet(CONFIG.REVIEWS_SHEET);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(REVIEW_HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, REVIEW_HEADERS.length).setFontWeight('bold').setBackground('#fddde8');
    sheet.getRange(2, REVIEW_HEADERS.indexOf('Approved') + 1, 1000, 1).insertCheckboxes();
  }
  return sheet;
}

/** Only rows whose Approved checkbox is ticked. Names are shortened to "Ayesha K." for privacy. */
function getApprovedReviews_() {
  const cache = CacheService.getScriptCache();
  const cached = cache.get('reviews_all');
  if (cached) return JSON.parse(cached);

  const sheet = getReviewsSheet_();
  const last = sheet.getLastRow();
  const out = [];
  if (last >= 2) {
    const rows = sheet.getRange(2, 1, last - 1, REVIEW_HEADERS.length).getValues();
    for (let i = rows.length - 1; i >= 0; i--) {
      const r = rows[i];
      const approved = r[8] === true || String(r[8]).toUpperCase() === 'TRUE';
      if (!approved) continue;
      out.push({
        id: r[0], date: String(r[1]).slice(0, 10), productId: r[2], product: r[3], name: shortName_(r[4]),
        rating: Number(r[5]), comment: r[6], photos: String(r[7] || '').split('\n').filter(isAllowedPhotoUrl_),
      });
      if (out.length >= 200) break;
    }
  }
  cache.put('reviews_all', JSON.stringify(out), CONFIG.REVIEWS_CACHE_SECONDS);
  return out;
}

function shortName_(full) {
  const parts = String(full).trim().split(/\s+/);
  return parts.length > 1 ? parts[0] + ' ' + parts[parts.length - 1].charAt(0).toUpperCase() + '.' : parts[0];
}

function notifyOwnerOfReview_(r) {
  const stars = new Array(r.rating + 1).join('★');
  const sheetUrl = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  const body = [
    'New customer review, waiting for your approval',
    '',
    r.name + ' reviewed ' + r.product + ': ' + stars + ' (' + r.rating + '/5)',
    '"' + r.comment + '"',
    r.photos.length ? '\nPhotos:\n' + r.photos.join('\n') : '\n(no photos)',
    '',
    'To publish it: open the Reviews tab and tick the Approved box on this row (' + r.reviewId + '):',
    sheetUrl,
    'It appears on the website within a couple of minutes. Leave it unticked to keep it hidden.',
  ].join('\n');
  const photoHtml = r.photos.map(function (u) { return '<a href="' + esc_(u) + '"><img src="' + esc_(u.replace('/upload/', '/upload/c_fill,w_160,h_160,q_auto/')) + '" width="80" style="border-radius:6px;margin:2px"></a>'; }).join('');
  const html = '<div style="font-family:Arial,sans-serif;max-width:520px"><h2 style="color:#7b1e3a;margin:0 0 8px">New review to approve</h2>' +
    '<p><b>' + esc_(r.name) + '</b> on <b>' + esc_(r.product) + '</b><br><span style="color:#f5a623">' + stars + '</span></p>' +
    '<p>' + esc_(r.comment) + '</p><p>' + photoHtml + '</p>' +
    '<p>Open the <a href="' + esc_(sheetUrl) + '">Reviews tab</a> and tick <b>Approved</b> on row ' + esc_(r.reviewId) + ' to publish it.</p></div>';
  MailApp.sendEmail({ to: CONFIG.OWNER_EMAIL, subject: 'Review to approve | ' + stars + ' | ' + r.product + ' | ' + r.name, body: body, htmlBody: html, name: CONFIG.STORE_NAME });
}

/* ---------- sheet ---------- */

function getOrdersSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.ORDERS_SHEET);
  if (!sheet) sheet = ss.insertSheet(CONFIG.ORDERS_SHEET);
  if (sheet.getLastRow() > 0 && !sheet.getRange(1, HEADERS.length).getValue()) {
    sheet.getRange(1, HEADERS.length).setValue('Discount'); // sheets created before the bag + accessory deal get the new last column
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#fddde8');
    const statusCol = HEADERS.indexOf('Status') + 1;
    sheet.getRange(2, statusCol, 1000, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build()
    );
  }
  return sheet;
}

function appendOrder_(o) {
  const sheet = getOrdersSheet_();
  sheet.appendRow([
    o.orderId,
    Utilities.formatDate(o.createdAt, CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm'),
    o.name, "'" + o.phone, o.email, o.address, o.city, o.notes,
    itemsText_(o.items), o.subtotal, o.shipping, o.total,
    PAYMENT_LABELS[o.paymentMethod], 'New', o.flags.join(' | '), JSON.stringify(o.items), o.discount,
  ]);
}

function flagOrder_(orderId, text) {
  const sheet = getOrdersSheet_();
  const ids = sheet.getRange(1, 1, sheet.getLastRow(), 1).getValues();
  const flagCol = HEADERS.indexOf('Flags') + 1;
  for (let r = ids.length - 1; r >= 1; r--) {
    if (ids[r][0] === orderId) {
      const cell = sheet.getRange(r + 1, flagCol);
      cell.setValue([cell.getValue(), text].filter(String).join(' | '));
      return;
    }
  }
}

function nextOrderId_() {
  const props = PropertiesService.getScriptProperties();
  const today = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyMMdd');
  const seq = Number(props.getProperty('SEQ_' + today) || 0) + 1;
  props.setProperty('SEQ_' + today, String(seq));
  return 'TBE-' + today + '-' + String(seq).padStart(3, '0');
}

/* ---------- emails ---------- */

function notifyOwner_(o) {
  const pay = PAYMENT_LABELS[o.paymentMethod];
  const subject = 'New order ' + o.orderId + ' | ' + o.name + ' | Rs ' + fmt_(o.total) + ' (' + pay + ')';
  const wa = 'https://wa.me/' + toIntlPhone_(o.phone);
  const lines = [
    'New order ' + o.orderId,
    '',
    'Customer: ' + o.name,
    'Phone: ' + o.phone + '  (WhatsApp: ' + wa + ')',
    o.email ? 'Email: ' + o.email : null,
    'Address: ' + o.address + ', ' + o.city,
    o.notes ? 'Notes: ' + o.notes : null,
    '',
    'Items:',
    itemsText_(o.items),
    '',
    'Subtotal: Rs ' + fmt_(o.subtotal),
    o.discount ? 'Bag + accessory deal: -Rs ' + fmt_(o.discount) : null,
    'Shipping: ' + (o.shipping ? 'Rs ' + fmt_(o.shipping) : 'Free'),
    'TOTAL: Rs ' + fmt_(o.total) + '  (' + pay + ')',
    o.paymentMethod === 'bank' ? '\nBANK TRANSFER: wait for the payment screenshot before shipping.' : '\nCash on Delivery: confirm with the customer by call/WhatsApp before shipping.',
    o.flags.length ? '\nWARNING: ' + o.flags.join(' | ') : null,
  ].filter(function (l) { return l !== null; });

  const rows = o.items.map(function (i) {
    return '<tr><td>' + esc_(i.qty + ' × ' + i.title) + '</td><td align="right">Rs ' + fmt_(i.price * i.qty) + '</td></tr>';
  }).join('');
  const html =
    '<div style="font-family:Arial,sans-serif;max-width:520px">' +
    '<h2 style="color:#7b1e3a;margin:0 0 8px">New order ' + esc_(o.orderId) + '</h2>' +
    (o.flags.length ? '<p style="background:#fdecea;padding:8px;border-radius:6px"><b>Warning:</b> ' + esc_(o.flags.join(' | ')) + '</p>' : '') +
    '<p><b>' + esc_(o.name) + '</b><br>' + esc_(o.phone) + ' · <a href="' + wa + '">WhatsApp</a>' + (o.email ? '<br>' + esc_(o.email) : '') +
    '<br>' + esc_(o.address) + ', ' + esc_(o.city) + (o.notes ? '<br><i>' + esc_(o.notes) + '</i>' : '') + '</p>' +
    '<table width="100%" cellpadding="4" style="border-top:1px solid #eee;border-bottom:1px solid #eee">' + rows + '</table>' +
    '<p>Subtotal Rs ' + fmt_(o.subtotal) + (o.discount ? '<br>Bag + accessory deal -Rs ' + fmt_(o.discount) : '') + '<br>Shipping ' + (o.shipping ? 'Rs ' + fmt_(o.shipping) : 'Free') +
    '<br><b>Total Rs ' + fmt_(o.total) + '</b> · ' + esc_(pay) + '</p></div>';

  MailApp.sendEmail({ to: CONFIG.OWNER_EMAIL, subject: subject, body: lines.join('\n'), htmlBody: html, name: CONFIG.STORE_NAME + ' orders' });
}

function notifyCustomer_(o) {
  const pay = PAYMENT_LABELS[o.paymentMethod];
  const bankLine = o.paymentMethod === 'bank'
    ? '\nPlease transfer Rs ' + fmt_(o.total) + (CONFIG.BANK_DETAILS ? ' to:\n' + CONFIG.BANK_DETAILS : ' (we will send our bank details shortly)') + '\nThen reply with the payment screenshot and your order number.\n'
    : '\nYou will pay Rs ' + fmt_(o.total) + ' in cash when your order arrives.\n';
  const body = [
    'Hi ' + o.name.split(' ')[0] + ',',
    '',
    'Thank you for shopping with ' + CONFIG.STORE_NAME + '! We have received your order ' + o.orderId + '.',
    '',
    itemsText_(o.items),
    o.discount ? 'Bag + accessory deal: -Rs ' + fmt_(o.discount) : null,
    'Shipping: ' + (o.shipping ? 'Rs ' + fmt_(o.shipping) : 'Free'),
    'Total: Rs ' + fmt_(o.total) + ' (' + pay + ')',
    bankLine,
    'Delivery to: ' + o.address + ', ' + o.city,
    '',
    'We will contact you on ' + o.phone + ' to confirm your order.',
    '',
    CONFIG.STORE_NAME,
  ].filter(function (l) { return l !== null; }).join('\n');
  MailApp.sendEmail({ to: o.email, subject: 'Your ' + CONFIG.STORE_NAME + ' order ' + o.orderId, body: body, name: CONFIG.STORE_NAME, replyTo: CONFIG.OWNER_EMAIL });
}

/* ---------- helpers ---------- */

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function str_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, max); }
function fmt_(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function esc_(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function itemsText_(items) { return items.map(function (i) { return i.qty + ' × ' + i.title + ' @ Rs ' + fmt_(i.price); }).join('\n'); }
function normalizePhone_(input) {
  const d = String(input == null ? '' : input).replace(/[\s\-()]/g, '');
  const m = d.match(/^(?:\+92|0092|92|0)(3\d{9})$/);
  return m ? '0' + m[1] : null;
}
function toIntlPhone_(local) { return '92' + local.slice(1); }
function hash_(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h >>> 0); }
