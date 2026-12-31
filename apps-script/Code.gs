/**
 * The Bags Edit: order intake (Phase 3)
 *
 * Paste this file into a Google Sheet's Apps Script editor (Extensions > Apps Script).
 * It receives orders from the website, saves them to the "Orders" tab, emails the owner,
 * and (optionally) emails the customer a confirmation.
 * It also receives customer reviews (with Cloudinary photo links) into the "Reviews" tab. Reviews stay hidden
 * until the owner ticks the Approved checkbox, and only approved reviews are served back to the website.
 * It also records visitors and abandoned carts (Visitors, Carts and Dashboard tabs).
 * Setup steps: docs/PHASE3_SETUP.md
 */

// Price check: [normal price, kind, sale price] for every product. Update when a price or product changes on the website.
const PRICE_LIST = {
  'uni-to-outing-bundle': [5495, 'bundle', 4999],
  'work-to-dinner-bundle': [5695, 'bundle', 5099],
  'office-to-weekend-bundle': [5195, 'bundle', 4899],
  'day-night-bundle': [5995, 'bundle', 5549],
  'bag-charm-bundle': [1399, 'bundle', 1399],
  'brown-sienna-shoulder-bag': [3095, 'bag', 2899],
  'black-sienna-shoulder-bag': [3095, 'bag', 2899],
  'cherry-keychain': [449, 'accessory', 419],
  'heart-charm': [245, 'accessory', 245],
  'wallet': [425, 'accessory', 379],
  'cyme-tote': [3595, 'bag', 3395],
  'brown-nora-crossbody-bag': [3095, 'bag', 2799],
  'yellow-tote-bag': [2945, 'bag', 2799],
  'tan-bloom-shoulder-bag': [2845, 'bag', 2699],
  'beige-aira-tote-bag': [3295, 'bag', 2999],
  'black-canvas-bag': [2845, 'bag', 2699],
  'brown-canvas-bag': [2845, 'bag', 2699],
  'gray-shoulder-bag': [2595, 'bag', 2499],
  'red-shoulder-bag': [2595, 'bag', 2499],
  'olive-shoulder-bag': [2595, 'bag', 2499],
  'skin-shoulder-bag': [2595, 'bag', 2499],
  'beige-windsor-leather-tote': [3099, 'bag', 2899],
  'black-croc-leather-bag': [2829, 'bag', 2299],
  'red-nora-crossbody-bag': [3095, 'bag', 2799],
  'brown-windsor-leather-tote': [3099, 'bag', 2899],
  'brown-aira-tote-bag': [3295, 'bag', 2999],
  'black-bloom-shoulder-bag': [2845, 'bag', 2699],
  'beige-canvas-bag': [2845, 'bag', 2699],
};

const CONFIG = {
  OWNER_EMAIL: 'thebagsedit0@gmail.com', // new-order alerts go here
  STORE_NAME: 'The Bags Edit',
  ORDERS_SHEET: 'Orders',
  TIMEZONE: 'Asia/Karachi',

  // Keep in sync with src/config.js on the website
  FLAT_SHIPPING: 199,
  FREE_SHIPPING_ABOVE: 3499, // set to null to disable free shipping, applied after the bag + accessory discount
  BUNDLE_DISCOUNT_PERCENT: 0, // bag + accessory deal, keep in sync with BUNDLE_DISCOUNT in src/config.js (0 = off)

  MIN_ORDER: 1000, // items total after discounts; keep in sync with MIN_ORDER in src/config.js

  // Year End Offer, keep in sync with OFFER and SALE in src/config.js
  OFFER_NAME: 'Year End Offer',
  OFFER_ENDS: '2027-01-05T23:59:59+05:00',
  OFFER_TWO_PERCENT: 10,
  OFFER_THREE_PERCENT: 10,

  // New Year Sale, keep in sync with PROMO in src/config.js. Any order holding one of these bags or bundles gets free delivery until PROMO_ENDS.
  PROMO_ENDS: '2027-01-15T23:59:59+05:00',
  PROMO_PRICES: {
    'gray-shoulder-bag': 2499,
    'red-shoulder-bag': 2499,
    'olive-shoulder-bag': 2499,
    'skin-shoulder-bag': 2499,
    'beige-canvas-bag': 2699,
    'black-canvas-bag': 2699,
    'brown-canvas-bag': 2699,
    'tan-bloom-shoulder-bag': 2699,
    'black-bloom-shoulder-bag': 2699,
    'brown-nora-crossbody-bag': 2799,
    'red-nora-crossbody-bag': 2799,
    'yellow-tote-bag': 2799,
    'beige-windsor-leather-tote': 2899,
    'brown-windsor-leather-tote': 2899,
    'black-sienna-shoulder-bag': 2899,
    'brown-sienna-shoulder-bag': 2899,
    'beige-aira-tote-bag': 2999,
    'brown-aira-tote-bag': 2999,
    'cyme-tote': 3395,
    'black-croc-leather-bag': 2299,
    'office-to-weekend-bundle': 4899,
    'day-night-bundle': 5549,
    'uni-to-outing-bundle': 4999,
    'work-to-dinner-bundle': 5099,
    'cherry-keychain': 419,
    'wallet': 379,
  },

  FREE_DELIVERY_CODES: ['WELCOME10'], // keep in sync with FREE_DELIVERY_CODES in src/config.js
  MAX_PER_ORDER: { 'black-croc-leather-bag': 1 }, // last pieces, keep in sync with MAX_PER_ORDER in src/config.js
  BANK_DISCOUNT_PERCENT: 10, // off all items when paying by bank transfer, keep in sync with BANK_DISCOUNT in src/config.js (0 = off)

  REVIEW_URL: 'https://thebagsedit.shop/reviews#write-review',
  SITE_URL: 'https://the-bags-edit.vercel.app', // product photos and links in customer emails
  WHATSAPP: '923464174164', // same number as src/config.js, country code, no '+'
  SEND_CUSTOMER_EMAIL: true,
  MAX_CUSTOMER_EMAILS_PER_HOUR: 20, // stops the form being used to send mail to strangers in bulk // only when the customer typed an email address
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

  // Visitors and abandoned carts
  VISITORS_SHEET: 'Visitors',
  CARTS_SHEET: 'Carts',
  DASHBOARD_SHEET: 'Dashboard',
  ABANDONED_AFTER_MINUTES: 30, // a cart with no order and no activity for this long counts as abandoned
  MAX_EVENTS_PER_VISITOR_PER_HOUR: 300,
};

const HEADERS = [
  'Order ID', 'Created (PKT)', 'Name', 'Phone', 'Email', 'Address', 'City', 'Notes',
  'Items', 'Subtotal', 'Shipping', 'Total', 'Payment', 'Status', 'Flags', 'Items JSON', 'Discount', 'Code',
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
    if (body.action === 'track') return json_(handleTrack_(body));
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
    try { closeCart_(visitorId_(body.visitorId), order.orderId); } catch (err) { console.error(err); } // tracking must never block an order
  } finally {
    lock.releaseLock();
  }

  cache.put(dupeKey, order.orderId, CONFIG.DEDUPE_SECONDS);
  cache.put(rlKey, String(count + 1), 3600);

  const emailProblems = [];
  try { notifyOwner_(order); } catch (err) { emailProblems.push('owner email failed: ' + err); console.error(err); }
  const mailCount = Number(cache.get('mail_rate') || 0);
  if (CONFIG.SEND_CUSTOMER_EMAIL && order.email && mailCount < CONFIG.MAX_CUSTOMER_EMAILS_PER_HOUR) {
    cache.put('mail_rate', String(mailCount + 1), 3600);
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
  const typedCode = str_(b.code, 30).toUpperCase();
  const code = CONFIG.FREE_DELIVERY_CODES.indexOf(typedCode) >= 0 ? typedCode : '';
  // free delivery is judged before the bank discount, so paying by bank never costs someone their free delivery
  const freeDelivery = code || items.some(function (i) { return isPromoItem_(i) && PRICE_LIST[i.handle] && PRICE_LIST[i.handle][1] !== 'accessory'; }) || (CONFIG.FREE_SHIPPING_ABOVE && payable >= CONFIG.FREE_SHIPPING_ABOVE);
  const shipping = freeDelivery ? 0 : CONFIG.FLAT_SHIPPING;
  const bankDiscount = paymentMethod === 'bank' ? Math.round(payable * CONFIG.BANK_DISCOUNT_PERCENT / 100) : 0;
  const total = payable - bankDiscount + shipping;

  const flags = [];
  items.forEach(function (it) {
    if (it.qty > (CONFIG.MAX_PER_ORDER[it.handle] || CONFIG.MAX_QTY)) flags.push('STOCK CHECK: ' + it.qty + ' x ' + it.title + ' ordered, only ' + CONFIG.MAX_PER_ORDER[it.handle] + ' allowed per order.');
    const known = PRICE_LIST[it.handle];
    if (!known) flags.push('UNKNOWN PRODUCT: ' + it.title + '. Check before confirming.');
    else if (isPromoItem_(it)) return; // right price for the running offer
    else if (known[2] === it.price && known[0] !== it.price && !(it.kind === 'accessory' && known[1] !== 'accessory')) flags.push('SALE PRICE: ' + it.title + ' at Rs ' + it.price + '. Fine if your sale is live.');
    else if (known[0] !== it.price || (it.kind === 'accessory' && known[1] !== 'accessory')) flags.push('PRICE CHECK: ' + it.title + ' was sent as Rs ' + it.price + ', price list says Rs ' + known[0] + '.');
  });
  if (payable < CONFIG.MIN_ORDER) flags.push('BELOW MINIMUM: items total Rs ' + payable + ', minimum is Rs ' + CONFIG.MIN_ORDER + '.');
  if (Number(b.total) !== total) flags.push('TOTAL MISMATCH: website said Rs ' + Number(b.total) + ', server calculated Rs ' + total + '. Check prices before confirming.');

  return {
    name: name, phone: phone, email: email, address: address, city: city, notes: notes,
    items: items, itemsKey: items.map(function (i) { return i.handle + 'x' + i.qty; }).join(','),
    subtotal: subtotal, discount: discount, bankDiscount: bankDiscount, code: code, shipping: shipping, total: total, paymentMethod: paymentMethod, flags: flags,
  };
}

/** True for a product sent at its PROMO_PRICES price while that offer runs. */
function isPromoItem_(it) {
  return CONFIG.PROMO_PRICES[it.handle] === it.price && Date.now() <= Date.parse(CONFIG.PROMO_ENDS);
}

/** Bag + accessory deal: with at least one bag in the order, every accessory is CONFIG.BUNDLE_DISCOUNT_PERCENT % off. Same rule as src/lib/discount.js. */
function bundleDiscount_(items) {
  return offerDiscount_(items) + accessoryDiscount_(items);
}

/** 2 or more bags: 10% off the bags. Off after OFFER_ENDS, and for orders at sale prices. */
function offerDiscount_(items) {
  // only products the price list knows as bags count, whatever kind the request claims
  const bags = items.filter(function (i) { const k = PRICE_LIST[i.handle]; return i.kind === 'bag' && k && k[1] === 'bag'; });
  const count = bags.reduce(function (n, i) { return n + i.qty; }, 0);
  const onSale = bags.some(function (i) { const k = PRICE_LIST[i.handle]; return k && k[2] === i.price && k[0] !== i.price && !isPromoItem_(i); });
  if (count < 2 || onSale || Date.now() > Date.parse(CONFIG.OFFER_ENDS)) return 0;
  const pct = count >= 3 ? CONFIG.OFFER_THREE_PERCENT : CONFIG.OFFER_TWO_PERCENT;
  return bags.reduce(function (n, i) { return n + Math.round(i.price * pct / 100) * i.qty; }, 0);
}

function dealLabel_(items) {
  if (!offerDiscount_(items)) return 'Bag + accessory deal';
  return accessoryDiscount_(items) ? CONFIG.OFFER_NAME + ' + accessory deal' : CONFIG.OFFER_NAME;
}

function accessoryDiscount_(items) {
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
      safe_(productId), safe_(product), safe_(name), rating, safe_(comment), photos.join('\n'), false,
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

/* ---------- visitors and abandoned carts ---------- */

const VISITOR_HEADERS = ['Date', 'Visitor ID', 'First seen', 'Last seen', 'Page views', 'Source', 'Device', 'Landing page', 'Products viewed', 'Added to cart', 'Reached checkout', 'WhatsApp clicks'];
const CART_HEADERS = ['Cart ID', 'Visitor ID', 'Created (PKT)', 'Last activity (PKT)', 'Last activity ms', 'Status', 'Stage', 'Items', 'Cart value', 'Name', 'Phone', 'Email', 'Address', 'City', 'Source', 'Order ID'];

/** Runs when you open the spreadsheet: adds the menu and rebuilds the Dashboard. */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Store dashboard').addItem('Refresh now', 'refreshDashboard').addItem('Build review request links', 'buildReviewRequests').addToUi();
  refreshDashboard();
}

/** Lists every Delivered order with a ready-to-send WhatsApp review request. Nothing is sent until you tap a link and press send. */
function buildReviewRequests() {
  const delivered = rows_(getOrdersSheet_(), HEADERS.length).filter(function (r) { return r[13] === 'Delivered'; });
  const out = [['Order ID', 'Name', 'Phone', 'Items', 'Send on WhatsApp']];
  delivered.forEach(function (r) {
    const phone = normalizePhone_(String(r[3] || '').replace(/^'/, ''));
    if (!phone) return;
    const first = String(r[2] || '').split(' ')[0];
    const text = 'Hi ' + first + '! It is The Bags Edit. Hope you are enjoying your order ' + r[0] + '. Could you leave us a short review with a photo? ' + CONFIG.REVIEW_URL;
    out.push([r[0], safe_(r[2]), "'" + phone, safe_(r[8]), 'https://wa.me/' + toIntlPhone_(phone) + '?text=' + encodeURIComponent(text)]);
  });
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Review Requests') || ss.insertSheet('Review Requests');
  sheet.clear();
  sheet.getRange(1, 1, out.length, 5).setValues(out);
}

function handleTrack_(b) {
  const visitor = visitorId_(b.visitorId);
  if (!visitor) return { ok: false, error: 'Rejected' };

  const cache = CacheService.getScriptCache();
  const rlKey = 'tr_' + visitor;
  const count = Number(cache.get(rlKey) || 0);
  if (count >= CONFIG.MAX_EVENTS_PER_VISITOR_PER_HOUR) return { ok: false, error: 'Too many events' };
  cache.put(rlKey, String(count + 1), 3600);

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    recordVisit_(visitor, b);
    if (b.event === 'cart' || b.event === 'contact') recordCart_(visitor, b);
    if (!cache.get('dash')) {
      refreshDashboard();
      cache.put('dash', '1', 60);
    }
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

function recordVisit_(visitor, b) {
  const sheet = tab_(CONFIG.VISITORS_SHEET, VISITOR_HEADERS);
  const today = now_('yyyy-MM-dd');
  const row = findRow_(sheet, VISITOR_HEADERS.length, function (r) { return day_(r[0]) === today && r[1] === visitor; });
  const v = row ? row.values : ["'" + today, visitor, "'" + now_('HH:mm'), '', 0, safe_(str_(b.source, 80) || 'Direct'), b.device === 'Mobile' ? 'Mobile' : 'Desktop', safe_(str_(b.page, 120)), '', '', '', 0];
  v[3] = "'" + now_('HH:mm');
  if (b.event === 'page') v[4] = Number(v[4] || 0) + 1;
  const viewed = str_(b.product, 80);
  if (viewed) {
    const list = String(v[8] || '').split(', ').filter(String);
    if (list.indexOf(viewed) < 0 && list.length < 40) list.push(viewed);
    v[8] = safe_(list.join(', '));
  }
  if (b.event === 'cart' && Array.isArray(b.items) && b.items.length) v[9] = 'Yes';
  if (b.stage === 'checkout') v[10] = 'Yes';
  if (b.event === 'whatsapp') v[11] = Number(v[11] || 0) + 1;
  if (row) sheet.getRange(row.index, 1, 1, v.length).setValues([v]);
  else sheet.appendRow(v);
}

function cartItems_(raw) {
  return (Array.isArray(raw) ? raw : []).slice(0, CONFIG.MAX_ITEMS).map(function (it) {
    return {
      title: str_(it.title, 120),
      price: Math.max(0, Math.min(1000000, Math.round(Number(it.price) || 0))),
      qty: Math.max(1, Math.min(CONFIG.MAX_QTY, Math.floor(Number(it.qty) || 1))),
      kind: ['accessory', 'bundle'].indexOf(it.kind) >= 0 ? it.kind : 'bag',
    };
  });
}

/** One open row per visitor. It is updated as the cart or checkout form changes, and closed when they order. */
function recordCart_(visitor, b) {
  const sheet = tab_(CONFIG.CARTS_SHEET, CART_HEADERS);
  const items = cartItems_(b.items);
  const row = findRow_(sheet, CART_HEADERS.length, function (r) { return r[1] === visitor && (r[5] === 'Open' || r[5] === 'Emptied'); });
  if (!row && !items.length) return;

  const stamp = "'" + now_('yyyy-MM-dd HH:mm');
  const v = row ? row.values : ['C-' + now_('yyMMdd') + '-' + String(sheet.getLastRow()).padStart(4, '0'), visitor, stamp, '', 0, 'Open', 'Cart', '', 0, '', '', '', '', '', safe_(str_(b.source, 80) || 'Direct'), ''];
  v[3] = stamp;
  v[4] = Date.now();
  if (items.length) {
    v[5] = 'Open';
    v[7] = safe_(items.map(function (i) { return i.qty + ' × ' + i.title; }).join(', '));
    v[8] = items.reduce(function (n, i) { return n + i.price * i.qty; }, 0) - bundleDiscount_(items);
  } else {
    v[5] = 'Emptied';
  }
  if (b.stage === 'checkout') v[6] = 'Checkout';

  const c = b.contact || {};
  // only overwrite a saved detail when a new one was typed
  [[9, c.name, 80], [10, c.phone, 20], [11, c.email, 120], [12, c.address, 300], [13, c.city, 60]].forEach(function (f) {
    const value = str_(f[1], f[2]);
    if (value) v[f[0]] = f[0] === 10 ? "'" + value : safe_(value);
    else if (f[0] === 10 && v[10]) v[10] = "'" + String(v[10]).replace(/^'/, '');
  });
  v[2] = "'" + stamp_(v[2]);

  if (row) sheet.getRange(row.index, 1, 1, v.length).setValues([v]);
  else sheet.appendRow(v);
}

function closeCart_(visitor, orderId) {
  if (!visitor) return;
  const sheet = tab_(CONFIG.CARTS_SHEET, CART_HEADERS);
  const row = findRow_(sheet, CART_HEADERS.length, function (r) { return r[1] === visitor && r[5] === 'Open'; });
  if (!row) return;
  sheet.getRange(row.index, CART_HEADERS.indexOf('Status') + 1).setValue('Ordered');
  sheet.getRange(row.index, CART_HEADERS.indexOf('Order ID') + 1).setValue(orderId);
}

/** Today's numbers (Pakistan time) on one tab. */
function refreshDashboard() {
  const today = now_('yyyy-MM-dd');
  const visitors = rows_(tab_(CONFIG.VISITORS_SHEET, VISITOR_HEADERS), VISITOR_HEADERS.length).filter(function (r) { return day_(r[0]) === today; });
  const carts = rows_(tab_(CONFIG.CARTS_SHEET, CART_HEADERS), CART_HEADERS.length);
  const orders = rows_(getOrdersSheet_(), HEADERS.length).filter(function (r) { return day_(r[1]) === today && r[13] !== 'Cancelled'; });

  const cutoff = Date.now() - CONFIG.ABANDONED_AFTER_MINUTES * 60000;
  const open = carts.filter(function (r) { return r[5] === 'Open'; });
  const abandoned = open.filter(function (r) { return Number(r[4]) <= cutoff; });
  const abandonedToday = abandoned.filter(function (r) { return day_(r[3]) === today; });
  const activeNow = open.length - abandoned.length;
  const sum = function (list, i) { return list.reduce(function (n, r) { return n + Number(r[i] || 0); }, 0); };
  const yes = function (i) { return visitors.filter(function (r) { return r[i] === 'Yes'; }).length; };
  const hasContact = function (r) { return !!(r[10] || r[11]); };

  const out = [];
  const bold = [];
  const add = function (cells, isHeading) {
    const line = cells.slice();
    while (line.length < 9) line.push('');
    out.push(line);
    if (isHeading) bold.push(out.length);
  };

  add(['The Bags Edit: today, ' + today + ' (updated ' + now_('HH:mm') + ' PKT)'], true);
  add([]);
  add(['Visitors today', visitors.length]);
  add(['Page views today', sum(visitors, 4)]);
  add(['Added to cart', yes(9)]);
  add(['Reached checkout', yes(10)]);
  add(['WhatsApp button clicks', sum(visitors, 11)]);
  add(['Orders today', orders.length]);
  add(['Order value today (Rs)', sum(orders, 11)]);
  add(['Abandoned carts today', abandonedToday.length]);
  add(['Abandoned value today (Rs)', sum(abandonedToday, 8)]);
  add(['…with a phone or email', abandonedToday.filter(hasContact).length]);
  add(['Carts active right now', activeNow]);
  add(['Visitors on mobile', visitors.filter(function (r) { return r[6] === 'Mobile'; }).length]);

  add([]);
  add(['Abandoned carts, latest 50 (all days)'], true);
  add(['Last activity', 'Name', 'Phone', 'WhatsApp link', 'Email', 'City', 'Items', 'Value (Rs)', 'Left at'], true);
  abandoned.slice().sort(function (a, b) { return Number(b[4]) - Number(a[4]); }).slice(0, 50).forEach(function (r) {
    const phone = String(r[10] || '').replace(/^'/, '');
    const local = normalizePhone_(phone);
    add([stamp_(r[3]), safe_(r[9]), phone ? "'" + phone : '', local ? 'https://wa.me/' + toIntlPhone_(local) : '', safe_(r[11]), safe_(r[13]), safe_(r[7]), r[8], r[6]]);
  });

  const tally = function (values) {
    const m = {};
    values.forEach(function (k) { if (k) m[k] = (m[k] || 0) + 1; });
    return Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 10);
  };
  add([]);
  add(['Where visitors came from', 'Visitors'], true);
  tally(visitors.map(function (r) { return r[5]; })).forEach(function (t) { add([safe_(t[0]), t[1]]); });
  add([]);
  add(['Most viewed products', 'Visitors'], true);
  tally(visitors.reduce(function (all, r) { return all.concat(String(r[8] || '').split(', ')); }, [])).forEach(function (t) { add([safe_(t[0]), t[1]]); });

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(CONFIG.DASHBOARD_SHEET) || ss.insertSheet(CONFIG.DASHBOARD_SHEET);
  sheet.clear();
  sheet.getRange(1, 1, out.length, 9).setValues(out);
  bold.forEach(function (r) { sheet.getRange(r, 1, 1, 9).setFontWeight('bold'); });
}

function tab_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#fddde8');
  }
  return sheet;
}
function rows_(sheet, width) {
  const last = sheet.getLastRow();
  return last < 2 ? [] : sheet.getRange(2, 1, last - 1, width).getValues();
}
/** Newest matching row, as { index, values }. */
function findRow_(sheet, width, match) {
  const rows = rows_(sheet, width);
  for (let i = rows.length - 1; i >= 0; i--) if (match(rows[i])) return { index: i + 2, values: rows[i].slice() };
  return null;
}
function now_(format) { return Utilities.formatDate(new Date(), CONFIG.TIMEZONE, format); }
/** Cell text as 'yyyy-MM-dd HH:mm'. Sheets may have turned a typed date into a Date value. */
function stamp_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') return Utilities.formatDate(v, SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm');
  return String(v == null ? '' : v).replace(/^'/, '');
}
function day_(v) { return stamp_(v).slice(0, 10); }
function visitorId_(v) { return /^[a-z0-9-]{8,40}$/.test(String(v || '')) ? String(v) : ''; }
/** Stops text typed by a visitor from running as a spreadsheet formula. */
function safe_(v) { const s = String(v == null ? '' : v); return /^[=+\-@]/.test(s) ? "'" + s : s; }

/* ---------- sheet ---------- */

function getOrdersSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.ORDERS_SHEET);
  if (!sheet) sheet = ss.insertSheet(CONFIG.ORDERS_SHEET);
  if (sheet.getLastRow() > 0) {
    // sheets created before these columns existed get their headings
    ['Discount', 'Code'].forEach(function (h) {
      const cell = sheet.getRange(1, HEADERS.indexOf(h) + 1);
      if (!cell.getValue()) cell.setValue(h);
    });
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
    safe_(o.name), "'" + o.phone, safe_(o.email), safe_(o.address), safe_(o.city), safe_(o.notes),
    itemsText_(o.items), o.subtotal, o.shipping, o.total,
    PAYMENT_LABELS[o.paymentMethod], 'New', o.flags.join(' | '), JSON.stringify(o.items), o.discount + o.bankDiscount, o.code,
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
    o.discount ? dealLabel_(o.items) + ': -Rs ' + fmt_(o.discount) : null,
    o.bankDiscount ? 'Bank transfer discount: -Rs ' + fmt_(o.bankDiscount) : null,
    'Shipping: ' + (o.shipping ? 'Rs ' + fmt_(o.shipping) : 'Free') + (o.code ? ' (code ' + o.code + ')' : ''),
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
    '<p>Subtotal Rs ' + fmt_(o.subtotal) + (o.discount ? '<br>' + dealLabel_(o.items) + ' -Rs ' + fmt_(o.discount) : '') + (o.bankDiscount ? '<br>Bank transfer discount -Rs ' + fmt_(o.bankDiscount) : '') + '<br>Shipping ' + (o.shipping ? 'Rs ' + fmt_(o.shipping) : 'Free') +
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
    o.discount ? dealLabel_(o.items) + ': -Rs ' + fmt_(o.discount) : null,
    o.bankDiscount ? 'Bank transfer discount: -Rs ' + fmt_(o.bankDiscount) : null,
    'Shipping: ' + (o.shipping ? 'Rs ' + fmt_(o.shipping) : 'Free'),
    'Total: Rs ' + fmt_(o.total) + ' (' + pay + ')',
    bankLine,
    'Delivery to: ' + o.address + ', ' + o.city,
    '',
    'We will contact you on ' + o.phone + ' to confirm your order.',
    '',
    CONFIG.STORE_NAME,
  ].filter(function (l) { return l !== null; }).join('\n');
  MailApp.sendEmail({ to: o.email, subject: 'Your ' + CONFIG.STORE_NAME + ' order ' + o.orderId, body: body, htmlBody: customerHtml_(o), name: CONFIG.STORE_NAME, replyTo: CONFIG.OWNER_EMAIL });
}

/** The designed version of the confirmation email. Tables and inline styles, because email apps ignore most CSS. */
function customerHtml_(o) {
  const bank = o.paymentMethod === 'bank';
  const rs = function (n) { return 'Rs ' + fmt_(n); };
  const rows = o.items.map(function (i) {
    const photo = /^[a-z0-9-]+$/.test(i.handle)
      ? '<img src="' + CONFIG.SITE_URL + '/images/' + i.handle + '/email.jpg" width="56" height="56" alt="" style="display:block;border-radius:8px;object-fit:cover;background:#f3f3f3">'
      : '';
    return '<tr><td width="68" style="padding:10px 0;border-bottom:1px solid #f1e4e9">' + photo + '</td>' +
      '<td style="padding:10px 8px;border-bottom:1px solid #f1e4e9;font-size:14px"><b>' + esc_(i.title) + '</b><br><span style="color:#777">Qty ' + i.qty + '</span></td>' +
      '<td align="right" style="padding:10px 0;border-bottom:1px solid #f1e4e9;font-size:14px;white-space:nowrap">' + rs(i.price * i.qty) + '</td></tr>';
  }).join('');
  const sum = function (label, value, style) {
    return '<tr><td style="padding:3px 0;' + (style || 'color:#555') + '">' + label + '</td><td align="right" style="padding:3px 0;' + (style || 'color:#555') + '">' + value + '</td></tr>';
  };
  const payNote = bank
    ? '<b>Please transfer ' + rs(o.total) + '</b><br>' + (CONFIG.BANK_DETAILS ? esc_(CONFIG.BANK_DETAILS).replace(/\n/g, '<br>') : 'We will send our bank details shortly.') + '<br>Then reply with the payment screenshot and your order number.'
    : '<b>Cash on Delivery</b><br>You will pay ' + rs(o.total) + ' in cash when your order arrives.';
  const wa = 'https://wa.me/' + CONFIG.WHATSAPP + '?text=' + encodeURIComponent('Hi! I have a question about my order ' + o.orderId);

  return '<div style="background:#fff0f6;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden">' +
    '<tr><td align="center" style="background:#7b1e3a;padding:22px;color:#ffffff;font-family:Georgia,serif;font-size:26px">' + esc_(CONFIG.STORE_NAME) + '</td></tr>' +
    '<tr><td style="padding:28px 24px 8px">' +
    '<h1 style="margin:0 0 8px;font-family:Georgia,serif;font-size:22px;color:#7b1e3a">Thank you, ' + esc_(o.name.split(' ')[0]) + '!</h1>' +
    '<p style="margin:0;font-size:15px;line-height:1.5">We have received your order <b>' + esc_(o.orderId) + '</b>. We will contact you on <b>' + esc_(o.phone) + '</b> to confirm it.</p>' +
    '</td></tr>' +
    '<tr><td style="padding:12px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + rows + '</table>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;font-size:14px">' +
    sum('Subtotal', rs(o.subtotal)) +
    (o.discount ? sum(dealLabel_(o.items), '-' + rs(o.discount), 'color:#1b7f3b') : '') +
    (o.bankDiscount ? sum('Bank transfer discount', '-' + rs(o.bankDiscount), 'color:#1b7f3b') : '') +
    sum('Shipping', o.shipping ? rs(o.shipping) : 'Free') +
    sum('Total', rs(o.total), 'font-weight:bold;font-size:18px;color:#1a1a1a;border-top:2px solid #7b1e3a;padding-top:10px') +
    '</table></td></tr>' +
    '<tr><td style="padding:8px 24px"><div style="background:#fff0f6;border-radius:10px;padding:14px;font-size:14px;line-height:1.5">' + payNote + '</div></td></tr>' +
    '<tr><td style="padding:12px 24px;font-size:14px;line-height:1.5"><span style="color:#777">Delivery to</span><br>' + esc_(o.name) + '<br>' + esc_(o.address) + ', ' + esc_(o.city) + '</td></tr>' +
    '<tr><td align="center" style="padding:12px 24px 28px"><a href="' + wa + '" style="display:inline-block;background:#7b1e3a;color:#ffffff;text-decoration:none;border-radius:30px;padding:13px 28px;font-size:15px;font-weight:bold">Chat with us on WhatsApp</a></td></tr>' +
    '<tr><td align="center" style="background:#faf7f8;padding:16px 24px;font-size:12px;color:#777">You can also reply to this email.<br><a href="' + CONFIG.SITE_URL + '" style="color:#7b1e3a">Visit the shop</a></td></tr>' +
    '</table></div>';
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
