// Runs apps-script/Code.gs against mocked Google services to check the order logic.
// Usage: node scripts/test-apps-script.mjs
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'

function makeSheet() {
  const rows = []
  return {
    rows,
    getLastRow: () => rows.length,
    appendRow: (r) => rows.push(r),
    setFrozenRows() {},
    getRange: (r, c, nr = 1) => ({
      setFontWeight() { return this }, setBackground() { return this }, setDataValidation() { return this }, insertCheckboxes() { return this },
      getValues: () => rows.slice(r - 1, r - 1 + nr).map((x) => x.slice(c - 1)),
      getValue: () => rows[r - 1][c - 1] ?? '',
      setValue: (v) => { rows[r - 1][c - 1] = v },
      setValues: (vals) => vals.forEach((x, i) => { rows[r - 1 + i] = [...x] }),
    }),
    clear() { rows.length = 0 },
  }
}

function makeEnv({ failMail = false, offerEnds = '2999-01-01T00:00:00Z', promoEnds = '2999-01-01T00:00:00Z' } = {}) {
  const sheets = {}
  const mails = []
  const cacheStore = new Map()
  const props = new Map()
  const getSheet = (n) => (sheets[n] ??= makeSheet())
  const ctx = {
    console: { ...console, error() {} }, // the script logs expected failures; keep test output clean
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({ getSheetByName: (n) => sheets[n] ?? null, getSpreadsheetTimeZone: () => 'Asia/Karachi', insertSheet: (n) => getSheet(n), getUrl: () => 'https://docs.google.com/spreadsheets/d/TEST' }),
      newDataValidation: () => ({ requireValueInList() { return this }, build() { return {} } }),
    },
    MailApp: { sendEmail: (m) => { if (failMail) throw new Error('quota'); mails.push(m) } },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ text: t, setMimeType() { return this } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: (k) => cacheStore.get(k) ?? null, put: (k, v) => cacheStore.set(k, v), remove: (k) => cacheStore.delete(k) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v) }) },
    Utilities: { formatDate: (d, tz, f) => ({ yyMMdd: '261222', 'yyyy-MM-dd': '2026-12-22', 'HH:mm': '10:30' })[f] ?? '2026-12-22 10:30' },
  }
  vm.createContext(ctx)
  // fixed test prices, so changing real prices never breaks these tests
  const source = fs.readFileSync('apps-script/Code.gs', 'utf8').replace(/const PRICE_LIST = \{[\s\S]*?\n\};/, "const PRICE_LIST = { 'black-canvas-bag': [2599, 'bag'], 'cherry-keychain': [395, 'accessory'], 'brown-nora-crossbody-bag': [3095, 'bag', 2499], 'wallet': [425, 'accessory', 379], 'black-croc-leather-bag': [2829, 'bag', 2299], 'uni-to-outing-bundle': [5495, 'bundle', 4999] };")
    .replace(/BUNDLE_DISCOUNT_PERCENT: \d+/, 'BUNDLE_DISCOUNT_PERCENT: 10') // the deal is switched off in the shop, its maths is still tested
    .replace(/PROMO_ENDS: '[^']*'/, `PROMO_ENDS: '${promoEnds}'`)
    .replace(/BANK_DISCOUNT_PERCENT: \d+/, 'BANK_DISCOUNT_PERCENT: 10') // the rule is tested even while the discount is off
    .replace(/OFFER_ENDS: '[^']*'/, `OFFER_ENDS: '${offerEnds}'`)
  vm.runInContext(source + '\nthis.__t = { doPost, doGet };', ctx)
  const post = (payload) => JSON.parse(ctx.__t.doPost({ postData: { contents: JSON.stringify(payload) } }).text)
  const get = (parameter) => JSON.parse(ctx.__t.doGet({ parameter }).text)
  const clearCache = () => cacheStore.clear()
  return { post, get, mails, ctx, clearCache, sheets, get rows() { return getSheet('Orders').rows }, get reviewRows() { return getSheet('Reviews').rows } }
}

const order = (over = {}) => ({
  action: 'order', website: '',
  customer: { name: 'Ayesha Khan', phone: '+92 300-1234567', email: 'ayesha@example.com', address: 'House 12, Street 4, F-10', city: 'Islamabad', notes: '' },
  items: [{ handle: 'black-canvas-bag', title: 'Black Canvas Bag', price: 2599, qty: 1 }],
  subtotal: 2599, shipping: 199, total: 2798, paymentMethod: 'cod', ...over,
})

let n = 0
const test = (name, fn) => { fn(); n++; console.log('PASS', name) }

test('valid COD order: saved, owner + customer emailed, phone normalised', () => {
  const e = makeEnv(); const r = e.post(order())
  assert.deepEqual(r, { ok: true, orderId: 'TBE-261222-001' })
  assert.equal(e.rows.length, 2) // header + order
  assert.equal(e.rows[1][3], "'03001234567")
  assert.equal(e.rows[1][11], 2798)
  assert.equal(e.mails.length, 2)
  assert.match(e.mails[0].subject, /New order TBE-261222-001 \| Ayesha Khan \| Rs 2,798 \(Cash on Delivery\)/)
  assert.equal(e.mails[0].to, 'thebagsedit0@gmail.com'); assert.equal(e.mails[1].to, 'ayesha@example.com')
})
test('customer email has a designed version with escaped details and product photos', () => {
  const e = makeEnv(); e.post(order({ customer: { ...order().customer, address: 'House 1 <script>alert(1)</script> Street 2' } }))
  const m = e.mails[1]
  assert.match(m.htmlBody, /Thank you, Ayesha!/); assert.match(m.htmlBody, /images\/black-canvas-bag\/email\.jpg/); assert.match(m.htmlBody, /Rs 2,798/)
  assert.ok(!m.htmlBody.includes('<script>')); assert.match(m.body, /Total: Rs 2,798/)
})
test('a tampered price is flagged for the owner', () => {
  const e = makeEnv(); e.post(order({ items: [{ handle: 'black-canvas-bag', title: 'Black Canvas Bag', price: 1, qty: 1 }], subtotal: 1, total: 200 }))
  assert.match(e.rows[1][14], /PRICE CHECK/); assert.match(e.mails[0].body, /WARNING/)
})
const bag = { handle: 'black-canvas-bag', title: 'Black Canvas Bag', price: 2599, qty: 1, kind: 'bag' }
const acc = { handle: 'cherry-keychain', title: 'Cherry Keychain', price: 395, qty: 2, kind: 'accessory' }
test('bag + accessory: accessories get 10% off, saved and shown in the email', () => {
  const e = makeEnv(); const r = e.post(order({ items: [bag, acc], subtotal: 3389, discount: 80, shipping: 199, total: 3508 }))
  assert.equal(r.ok, true); assert.equal(e.rows[1][11], 3508); assert.equal(e.rows[1][14], ''); assert.equal(e.rows[1][16], 80)
  assert.match(e.mails[0].body, /Bag \+ accessory deal: -Rs 80/)
})
test('discount is recalculated on the server: a site that forgot it gets flagged, server total wins', () => {
  const e = makeEnv(); e.post(order({ items: [bag, acc], subtotal: 3389, shipping: 199, total: 3588 }))
  assert.equal(e.rows[1][11], 3508); assert.match(e.rows[1][14], /TOTAL MISMATCH/)
})
test('accessories alone, bundles, or a bag alone get no discount', () => {
  for (const items of [[{ ...acc, qty: 3 }], [bag], [bag, { ...acc, kind: 'bundle' }]]) {
    const e = makeEnv(); const sub = items.reduce((n, i) => n + i.price * i.qty, 0)
    e.post(order({ items, subtotal: sub, shipping: sub >= 3499 ? 0 : 199, total: sub + (sub >= 3499 ? 0 : 199) })); assert.equal(e.rows[1][16], 0); assert.equal(e.rows[1][14], '')
  }
})
test('missing or unknown item kind never earns a discount', () => {
  const e = makeEnv(); e.post(order({ items: [{ ...bag, kind: undefined }, { ...acc, kind: 'hacker' }], subtotal: 3389, shipping: 199, total: 3588 }))
  assert.equal(e.rows[1][16], 0); assert.equal(e.rows[1][11], 3588)
})
test('free shipping is judged after the discount', () => {
  const big = { handle: 'x', title: 'Bag', price: 3200, qty: 1, kind: 'bag' }, a = { ...acc, price: 400, qty: 1 }
  const e = makeEnv(); e.post(order({ items: [big, a], subtotal: 3600, discount: 40, shipping: 0, total: 3560 })); assert.equal(e.rows[1][10], 0)
  const e2 = makeEnv(); e2.post(order({ items: [{ ...big, price: 3150 }, { ...a, price: 400 }], subtotal: 3550, discount: 40, shipping: 0, total: 3510 })); assert.equal(e2.rows[1][11], 3510)
  const e3 = makeEnv(); e3.post(order({ items: [{ ...big, price: 3120 }, { ...a, price: 400 }], subtotal: 3520, discount: 40, shipping: 199, total: 3679 })); assert.equal(e3.rows[1][10], 199); assert.doesNotMatch(e3.rows[1][14], /TOTAL MISMATCH/)
})
test('year end offer: 2 or more bags get 10% off, and it stops after the end date', () => {
  for (const [qty, off] of [[1, 0], [2, 520], [3, 780]]) {
    const e = makeEnv(); const sub = 2599 * qty, ship = sub - off >= 3499 ? 0 : 199
    e.post(order({ items: [{ ...bag, qty }], subtotal: sub, discount: off, shipping: ship, total: sub - off + ship }))
    assert.equal(e.rows[1][16], off); assert.equal(e.rows[1][14], '')
    if (off) assert.match(e.mails[0].body, /Year End Offer: -Rs/)
  }
  const e = makeEnv({ offerEnds: '2000-01-01T00:00:00Z' })
  e.post(order({ items: [{ ...bag, qty: 2 }], subtotal: 5198, shipping: 0, total: 5198 }))
  assert.equal(e.rows[1][16], 0); assert.equal(e.rows[1][14], '')
})
const nora = { handle: 'brown-nora-crossbody-bag', title: 'Brown Nora Crossbody Bag', price: 2499, qty: 1, kind: 'bag' }
test('nora sale: offer price with free delivery is accepted without a flag, and flagged once the sale is over', () => {
  const e = makeEnv(); e.post(order({ items: [nora], subtotal: 2499, shipping: 0, total: 2499 }))
  assert.equal(e.rows[1][10], 0); assert.equal(e.rows[1][11], 2499); assert.equal(e.rows[1][14], '')
  const late = makeEnv({ promoEnds: '2000-01-01T00:00:00Z' }); late.post(order({ items: [nora], subtotal: 2499, shipping: 0, total: 2499 }))
  assert.equal(late.rows[1][11], 2698); assert.match(late.rows[1][14], /SALE PRICE/)
})
test('sale: bundles ship free, a sale accessory alone does not, two sale bags still get the 2-bag offer', () => {
  const b = makeEnv(); b.post(order({ items: [{ handle: 'uni-to-outing-bundle', title: 'Uni to Outing Bundle', price: 4999, qty: 1, kind: 'bundle' }], total: 4999 }))
  assert.equal(b.rows[1][11], 4999); assert.equal(b.rows[1][14], '')
  const w = makeEnv(); w.post(order({ items: [{ handle: 'wallet', title: 'Wallet', price: 379, qty: 3, kind: 'accessory' }], total: 1336 }))
  assert.equal(w.rows[1][10], 199); assert.equal(w.rows[1][14], '')
  const two = makeEnv(); two.post(order({ items: [{ ...nora, qty: 2 }], total: 4498 })); assert.equal(two.rows[1][11], 4498); assert.equal(two.rows[1][14], '')
})
test('more than one last-piece Croc in an order is flagged', () => {
  const croc = { handle: 'black-croc-leather-bag', title: 'Black Croc Bag', price: 2299, kind: 'bag' }
  const one = makeEnv(); one.post(order({ items: [{ ...croc, qty: 1 }], total: 2299 })); assert.equal(one.rows[1][14], '')
  const two = makeEnv(); two.post(order({ items: [{ ...croc, qty: 2 }], total: 4138 })); assert.match(two.rows[1][14], /STOCK CHECK/)
})
test('WELCOME10 gives free delivery, not money off; an unknown code gives nothing', () => {
  const e = makeEnv(); e.post(order({ code: ' welcome10 ', shipping: 0, total: 2599 }))
  assert.equal(e.rows[1][10], 0); assert.equal(e.rows[1][11], 2599); assert.equal(e.rows[1][16], 0); assert.equal(e.rows[1][17], 'WELCOME10'); assert.equal(e.rows[1][14], '')
  const bad = makeEnv(); bad.post(order({ code: 'FREE' })); assert.equal(bad.rows[1][11], 2798); assert.equal(bad.rows[1][17], ''); assert.equal(bad.rows[1][14], '')
})
test('bank transfer takes 10% off all items after other discounts, keeps free delivery, and leaves the delivery fee alone', () => {
  const e = makeEnv(); e.post(order({ paymentMethod: 'bank', total: 2538 })) // 2599 - 260 + 199
  assert.equal(e.rows[1][11], 2538); assert.equal(e.rows[1][16], 260); assert.equal(e.rows[1][14], ''); assert.match(e.mails[0].body, /Bank transfer discount: -Rs 260/); assert.match(e.mails[1].htmlBody, /Bank transfer discount/)
  const two = makeEnv(); two.post(order({ items: [{ ...bag, qty: 1 }, nora], paymentMethod: 'bank', total: 4129 })) // 5098 - 510 = 4588, - 459
  assert.equal(two.rows[1][11], 4129); assert.equal(two.rows[1][16], 969); assert.equal(two.rows[1][14], '')
  const edge = makeEnv(); edge.post(order({ items: [{ handle: 'x', title: 'X', price: 3600, qty: 1 }], paymentMethod: 'bank', total: 3240 })); assert.equal(edge.rows[1][10], 0)
})
test('an order under Rs 1,000 is flagged; one at or above is not', () => {
  for (const [qty, flagged] of [[1, true], [3, false]]) {
    const e = makeEnv(); const sub = 395 * qty
    e.post(order({ items: [{ ...acc, qty }], subtotal: sub, shipping: 199, total: sub + 199 }))
    assert.equal(/BELOW MINIMUM/.test(e.rows[1][14]), flagged)
  }
})
test('no customer email: only owner is emailed', () => {
  const e = makeEnv(); e.post(order({ customer: { ...order().customer, email: '' } })); assert.equal(e.mails.length, 1)
})
test('honeypot rejected, nothing saved', () => {
  const e = makeEnv(); const r = e.post(order({ website: 'http://spam' })); assert.equal(r.ok, false); assert.equal(e.rows.length, 0); assert.equal(e.mails.length, 0)
})
test('invalid phone / short address / empty cart / bad payment rejected', () => {
  const e = makeEnv()
  assert.equal(e.post(order({ customer: { ...order().customer, phone: '12345' } })).ok, false)
  assert.equal(e.post(order({ customer: { ...order().customer, address: 'x' } })).ok, false)
  assert.equal(e.post(order({ items: [] })).ok, false)
  assert.equal(e.post(order({ paymentMethod: 'crypto' })).ok, false)
  assert.equal(e.post(order({ items: [{ handle: 'a', title: 'A', price: 100, qty: 999 }] })).ok, false)
  assert.equal(e.rows.length, 0)
})
test('double submit within a minute returns the same order, no second row/email', () => {
  const e = makeEnv(); const a = e.post(order()); const b = e.post(order())
  assert.equal(b.orderId, a.orderId); assert.equal(b.duplicate, true); assert.equal(e.rows.length, 2); assert.equal(e.mails.length, 2)
})
test('different basket gets the next order number', () => {
  const e = makeEnv(); e.post(order())
  const r = e.post(order({ items: [{ handle: 'cyme-tote', title: 'Cyme Tote', price: 3299, qty: 1 }], total: 3498 }))
  assert.equal(r.orderId, 'TBE-261222-002')
})
test('server recomputes totals; tampered total is flagged', () => {
  const e = makeEnv(); e.post(order({ total: 1 }))
  assert.equal(e.rows[1][11], 2798); assert.match(e.rows[1][14], /TOTAL MISMATCH/); assert.match(e.mails[0].body, /WARNING/)
})
test('free shipping at or above Rs 3,499', () => {
  const e = makeEnv(); e.post(order({ items: [{ handle: 'x', title: 'X', price: 1750, qty: 2 }], total: 3500 }))
  assert.equal(e.rows[1][10], 0); assert.equal(e.rows[1][11], 3500)
})
test('review request links list delivered orders only', () => {
  const e = makeEnv(); e.post(order()); e.post(order({ customer: { ...order().customer, phone: '03111234567' } }))
  e.rows[1][13] = 'Delivered'; e.ctx.buildReviewRequests()
  const list = e.sheets['Review Requests'].rows
  assert.equal(list.length, 2); assert.match(list[1][4], /^https:\/\/wa\.me\/923001234567\?text=Hi%20Ayesha/)
})
test('bank transfer order is labelled and owner told to wait for payment', () => {
  const e = makeEnv(); e.post(order({ paymentMethod: 'bank', total: 2538 }))
  assert.equal(e.rows[1][12], 'Bank Transfer'); assert.match(e.mails[0].body, /wait for the payment screenshot/)
})
test('email failure still saves the order and flags it', () => {
  const e = makeEnv({ failMail: true }); const r = e.post(order())
  assert.equal(r.ok, true); assert.equal(e.rows.length, 2); assert.match(e.rows[1][14], /owner email failed/)
})
test('HTML in customer fields is escaped in the owner email', () => {
  const e = makeEnv(); e.post(order({ customer: { ...order().customer, name: '<script>alert(1)</script> Bob' } }))
  assert.ok(!e.mails[0].htmlBody.includes('<script>')); assert.ok(e.mails[0].htmlBody.includes('&lt;script&gt;'))
})
test('rate limit: 6th different order from one phone in an hour is refused', () => {
  const e = makeEnv(); let last
  for (let i = 1; i <= 6; i++) last = e.post(order({ items: [{ handle: 'p' + i, title: 'P' + i, price: 1000, qty: 1 }], total: 1199 }))
  assert.equal(last.ok, false); assert.equal(e.rows.length, 6) // header + 5
})
test('unknown action and malformed body are handled', () => {
  const e = makeEnv(); assert.equal(e.post({ action: 'nope' }).ok, false)
  const bad = JSON.parse(e.ctx.__t.doPost({ postData: { contents: 'not json' } }).text); assert.equal(bad.ok, false)
})

/* ---------- reviews ---------- */
const photo = (id = 'abc') => `https://res.cloudinary.com/gnzhexro/image/upload/v1/${id}.jpg`
const review = (over = {}) => ({ action: 'review', website: '', productId: 'brown-aira-tote-bag', productTitle: 'Brown Aira Tote Bag', name: 'Ayesha Khan', rating: 5, comment: 'Love the quality and the stitching!', photos: [photo()], ...over })

test('review is saved hidden (Approved=false) and owner is emailed with approval instructions', () => {
  const e = makeEnv(); const r = e.post(review())
  assert.equal(r.ok, true); assert.match(r.reviewId, /^RV-261222-/)
  assert.equal(e.reviewRows.length, 2); assert.equal(e.reviewRows[1][8], false); assert.equal(e.reviewRows[1][7], photo())
  assert.equal(e.mails.length, 1); assert.match(e.mails[0].subject, /Review to approve/); assert.match(e.mails[0].body, /tick the Approved box/)
})
test('unapproved reviews are never served; approved ones are, with shortened names and filtered photos', () => {
  const e = makeEnv(); e.post(review()); e.post(review({ name: 'Sara Ali', comment: 'Beautiful colour, fast delivery.', photos: [] }))
  assert.deepEqual(e.get({ action: 'reviews' }).reviews, [])
  e.reviewRows[2][8] = true; e.clearCache() // owner ticks the checkbox on the second review
  const got = e.get({ action: 'reviews' }).reviews
  assert.equal(got.length, 1); assert.equal(got[0].name, 'Sara A.'); assert.equal(got[0].rating, 5); assert.equal(got[0].productId, 'brown-aira-tote-bag')
  e.reviewRows[1][8] = true; e.reviewRows[1][7] = photo() + '\nhttps://evil.example/x.jpg'; e.clearCache()
  const both = e.get({ action: 'reviews' }).reviews
  assert.equal(both.length, 2); assert.equal(both[1].name, 'Ayesha K.'); assert.deepEqual(both[1].photos, [photo()])
})
test('review validation: rating, short comment, no name, too many photos, non-Cloudinary photo URL', () => {
  const e = makeEnv()
  assert.equal(e.post(review({ rating: 0 })).ok, false); assert.equal(e.post(review({ rating: 6 })).ok, false)
  assert.equal(e.post(review({ comment: 'ok' })).ok, false); assert.equal(e.post(review({ name: '' })).ok, false)
  assert.equal(e.post(review({ photos: [photo('1'), photo('2'), photo('3'), photo('4')] })).ok, false)
  assert.equal(e.post(review({ photos: ['https://evil.example/x.jpg'] })).ok, false)
  assert.equal(e.post(review({ photos: ['javascript:alert(1)'] })).ok, false)
  assert.equal(e.post(review({ photos: ['https://res.cloudinary.com/gnzhexro/image/upload/a.jpg"><script>'] })).ok, false)
  assert.equal(e.reviewRows.length, 0)
})
test('review honeypot rejected; duplicate submit returns the same review', () => {
  const e = makeEnv(); assert.equal(e.post(review({ website: 'spam' })).ok, false)
  const a = e.post(review()); const b = e.post(review()); assert.equal(b.reviewId, a.reviewId); assert.equal(b.duplicate, true); assert.equal(e.reviewRows.length, 2)
})
test('review without photos is fine; review HTML is escaped in the owner email', () => {
  const e = makeEnv(); const r = e.post(review({ photos: [], name: '<b>Bob</b>', comment: '<img src=x onerror=alert(1)> great bag' }))
  assert.equal(r.ok, true); assert.ok(!e.mails[0].htmlBody.includes('<img src=x')); assert.ok(e.mails[0].htmlBody.includes('&lt;img'))
})
test('review rate limit: 21st review within an hour is refused', () => {
  const e = makeEnv(); let last
  for (let i = 1; i <= 21; i++) last = e.post(review({ comment: 'Review number ' + i + ' is lovely' }))
  assert.equal(last.ok, false); assert.equal(e.reviewRows.length, 21)
})
test('doGet without action is a health check', () => {
  const e = makeEnv(); assert.equal(e.get({}).ok, true)
})

/* ---------- visitors and abandoned carts ---------- */

const visit = (over = {}) => ({ action: 'track', event: 'page', visitorId: 'abc12345-visitor', source: 'instagram', device: 'Mobile', page: '/', ...over })
const cartEvent = (over = {}) => visit({ event: 'cart', items: [bag, acc], ...over })
const dash = (e) => Object.fromEntries(e.sheets.Dashboard.rows.filter((r) => r[0]).map((r) => [r[0], r[1]]))
const age = (e) => { e.sheets.Carts.rows[1][4] -= 31 * 60000; e.ctx.refreshDashboard() }

test('page views count one visitor per day', () => {
  const e = makeEnv(); e.post(visit()); e.post(visit({ page: '/shop' })); e.post(visit({ visitorId: 'zzz99999-other', product: 'cyme-tote' }))
  e.ctx.refreshDashboard()
  assert.equal(dash(e)['Visitors today'], 2); assert.equal(dash(e)['Page views today'], 3)
})
test('cart becomes abandoned after 30 minutes, keeps typed details and discounted value', () => {
  const e = makeEnv(); e.post(cartEvent())
  e.post(visit({ event: 'contact', stage: 'checkout', items: [bag, acc], contact: { name: 'Sara', phone: '0300 1234567', email: '' } }))
  e.post(visit({ event: 'contact', stage: 'checkout', items: [bag, acc], contact: { city: 'Lahore' } }))
  e.ctx.refreshDashboard(); assert.equal(dash(e)['Abandoned carts today'], 0); assert.equal(dash(e)['Carts active right now'], 1)
  age(e)
  assert.equal(e.sheets.Carts.rows.length, 2); assert.equal(dash(e)['Abandoned carts today'], 1); assert.equal(dash(e)['Abandoned value today (Rs)'], 3309)
  const line = e.sheets.Dashboard.rows.find((r) => r[1] === 'Sara')
  assert.equal(line[3], 'https://wa.me/923001234567'); assert.equal(line[5], 'Lahore'); assert.equal(line[8], 'Checkout')
})
test('ordering closes the cart so it is not counted as abandoned', () => {
  const e = makeEnv(); e.post(cartEvent()); const r = e.post(order({ visitorId: 'abc12345-visitor' }))
  assert.equal(e.sheets.Carts.rows[1][5], 'Ordered'); assert.equal(e.sheets.Carts.rows[1][15], r.orderId)
  age(e); assert.equal(dash(e)['Abandoned carts today'], 0); assert.equal(dash(e)['Orders today'], 1)
})
test('emptied cart is not abandoned', () => {
  const e = makeEnv(); e.post(cartEvent()); e.post(cartEvent({ items: [] })); age(e); assert.equal(dash(e)['Abandoned carts today'], 0)
})
test('formulas typed by a visitor are stored as text, and bad visitor ids are refused', () => {
  const e = makeEnv(); e.post(cartEvent()); e.post(visit({ event: 'contact', items: [bag], contact: { name: '=IMPORTXML("x")' } }))
  assert.equal(e.sheets.Carts.rows[1][9], '\'=IMPORTXML("x")')
  assert.equal(e.post(visit({ visitorId: '=bad' })).ok, false)
})

console.log(`\n${n} tests passed`)
