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
    }),
  }
}

function makeEnv({ failMail = false } = {}) {
  const sheets = {}
  const mails = []
  const cacheStore = new Map()
  const props = new Map()
  const getSheet = (n) => (sheets[n] ??= makeSheet())
  const ctx = {
    console: { ...console, error() {} }, // the script logs expected failures; keep test output clean
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({ getSheetByName: () => null, insertSheet: (n) => getSheet(n), getUrl: () => 'https://docs.google.com/spreadsheets/d/TEST' }),
      newDataValidation: () => ({ requireValueInList() { return this }, build() { return {} } }),
    },
    MailApp: { sendEmail: (m) => { if (failMail) throw new Error('quota'); mails.push(m) } },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ text: t, setMimeType() { return this } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: (k) => cacheStore.get(k) ?? null, put: (k, v) => cacheStore.set(k, v), remove: (k) => cacheStore.delete(k) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v) }) },
    Utilities: { formatDate: (d, tz, f) => (f === 'yyMMdd' ? '261222' : '2026-12-22 10:30') },
  }
  vm.createContext(ctx)
  vm.runInContext(fs.readFileSync('apps-script/Code.gs', 'utf8') + '\nthis.__t = { doPost, doGet };', ctx)
  const post = (payload) => JSON.parse(ctx.__t.doPost({ postData: { contents: JSON.stringify(payload) } }).text)
  const get = (parameter) => JSON.parse(ctx.__t.doGet({ parameter }).text)
  const clearCache = () => cacheStore.clear()
  return { post, get, mails, ctx, clearCache, get rows() { return getSheet('Orders').rows }, get reviewRows() { return getSheet('Reviews').rows } }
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
const bag = { handle: 'black-canvas-bag', title: 'Black Canvas Bag', price: 2599, qty: 1, kind: 'bag' }
const acc = { handle: 'cherry-keychain', title: 'Cherry Keychain', price: 395, qty: 2, kind: 'accessory' }
test('bag + accessory: accessories get 10% off, saved and shown in the email', () => {
  const e = makeEnv(); const r = e.post(order({ items: [bag, acc], subtotal: 3389, discount: 79, shipping: 199, total: 3509 }))
  assert.equal(r.ok, true); assert.equal(e.rows[1][11], 3509); assert.equal(e.rows[1][14], ''); assert.equal(e.rows[1][16], 79)
  assert.match(e.mails[0].body, /Bag \+ accessory deal: -Rs 79/)
})
test('discount is recalculated on the server: a site that forgot it gets flagged, server total wins', () => {
  const e = makeEnv(); e.post(order({ items: [bag, acc], subtotal: 3389, shipping: 199, total: 3588 }))
  assert.equal(e.rows[1][11], 3509); assert.match(e.rows[1][14], /TOTAL MISMATCH/)
})
test('accessories alone, bundles, or a bag alone get no discount', () => {
  for (const items of [[acc], [bag], [bag, { ...acc, kind: 'bundle' }]]) {
    const e = makeEnv(); const sub = items.reduce((n, i) => n + i.price * i.qty, 0)
    e.post(order({ items, subtotal: sub, shipping: sub >= 3999 ? 0 : 199, total: sub + (sub >= 3999 ? 0 : 199) })); assert.equal(e.rows[1][16], 0); assert.equal(e.rows[1][14], '')
  }
})
test('missing or unknown item kind never earns a discount', () => {
  const e = makeEnv(); e.post(order({ items: [{ ...bag, kind: undefined }, { ...acc, kind: 'hacker' }], subtotal: 3389, shipping: 199, total: 3588 }))
  assert.equal(e.rows[1][16], 0); assert.equal(e.rows[1][11], 3588)
})
test('free shipping is judged after the discount', () => {
  const big = { handle: 'x', title: 'Bag', price: 3700, qty: 1, kind: 'bag' }, a = { ...acc, price: 400, qty: 1 }
  const e = makeEnv(); e.post(order({ items: [big, a], subtotal: 4100, discount: 40, shipping: 0, total: 4060 })); assert.equal(e.rows[1][10], 0)
  const e2 = makeEnv(); e2.post(order({ items: [{ ...big, price: 3650 }, { ...a, price: 400 }], subtotal: 4050, discount: 40, shipping: 0, total: 4010 })); assert.equal(e2.rows[1][11], 4010)
  const e3 = makeEnv(); e3.post(order({ items: [{ ...big, price: 3620 }, { ...a, price: 400 }], subtotal: 4020, discount: 40, shipping: 199, total: 4179 })); assert.equal(e3.rows[1][10], 199); assert.equal(e3.rows[1][14], '')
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
test('free shipping at or above Rs 3,999', () => {
  const e = makeEnv(); e.post(order({ items: [{ handle: 'x', title: 'X', price: 2000, qty: 2 }], total: 4000 }))
  assert.equal(e.rows[1][10], 0); assert.equal(e.rows[1][11], 4000)
})
test('bank transfer order is labelled and owner told to wait for payment', () => {
  const e = makeEnv(); e.post(order({ paymentMethod: 'bank' }))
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

console.log(`\n${n} tests passed`)
