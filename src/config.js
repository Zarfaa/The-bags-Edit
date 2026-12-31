// Store-wide settings. Change values here, not in components.
export const STORE = {
  name: 'The Bags Edit',
  tagline: 'Carry beautifully. Stay organised.',
  currency: 'PKR',
  email: 'thebagsedit0@gmail.com',
  whatsapp: '923464174164', // country code, no '+'. Leave empty to hide WhatsApp buttons.
  phoneDisplay: '+92 346 4174164',
  instagram: 'https://www.instagram.com/thebagseditt/',
  instagramHandle: '@thebagseditt',
  facebook: '', // TODO (owner): paste your Facebook page URL; the Facebook links stay hidden while this is empty
  hours: 'Monday to Saturday, 10am to 7pm (PKT)',
  replyTime: 'We usually reply within 24 hours.',
}

// Delivery promise, taken from the store's shipping policy
export const DELIVERY = { processingDays: '1-2', transitDays: '2-4' } // transit is counted from dispatch

// SALE SWITCH. false = normal prices (35% margin). true = sale prices (25% margin) and "Sale" labels.
// The crossed-out price (45% margin) stays the same either way. Prices live in src/data/products.json:
// price = normal, salePrice = sale, compareAtPrice = crossed out.
export const SALE = { live: false }

// Year End Offer: 2 bags get 10% off, 3 or more get 15% off (bags only, bundles excluded).
// Switches itself off after endsAt, and while SALE.live is true. Keep in sync with apps-script/Code.gs.
export const OFFER = {
  name: 'Year End Offer',
  endsAt: '2026-12-31T13:00:00+05:00', // ended early when the sale prices were lowered
  endsLabel: '5 January',
  two: 10,
  three: 10, // same as two: a higher rate for 3 bags took some orders under the 25% margin rule
}

// Price offer on chosen products. While it runs, the normal price is crossed out and any order holding one of
// these bags or bundles gets free delivery. After endsAt the site goes back to the normal price by itself.
// Keep in sync with PROMO in apps-script/Code.gs.
export const PROMO = {
  name: 'New Year Sale',
  endsAt: '2027-01-15T23:59:59+05:00',
  endsLabel: '15 January',
  freeDelivery: true, // for bags and bundles; accessories on sale do not bring free delivery
  prices: {
    'gray-shoulder-bag': 2499,
    'red-shoulder-bag': 2499,
    'olive-shoulder-bag': 2499,
    'skin-shoulder-bag': 2499,
    'beige-canvas-bag': 2399,
    'black-canvas-bag': 2399,
    'brown-canvas-bag': 2399,
    'tan-bloom-shoulder-bag': 2399,
    'black-bloom-shoulder-bag': 2399,
    'brown-nora-crossbody-bag': 2499,
    'red-nora-crossbody-bag': 2499,
    'yellow-tote-bag': 2549,
    'beige-windsor-leather-tote': 2749,
    'brown-windsor-leather-tote': 2749,
    'black-sienna-shoulder-bag': 2699,
    'brown-sienna-shoulder-bag': 2699,
    'beige-aira-tote-bag': 2699,
    'brown-aira-tote-bag': 2699,
    'cyme-tote': 3395,
    'black-croc-leather-bag': 2299,
    'office-to-weekend-bundle': 4899,
    'day-night-bundle': 5549,
    'uni-to-outing-bundle': 4999,
    'work-to-dinner-bundle': 5099,
    'cherry-keychain': 419,
    'wallet': 379,
  },
}

// Codes customers can type in the cart or at checkout. Each one gives free delivery.
// Keep in sync with FREE_DELIVERY_CODES in apps-script/Code.gs.
export const FREE_DELIVERY_CODES = ['WELCOME10']

// % off all items (after other discounts, delivery not counted) when the customer pays by bank transfer. 0 = off.
// Keep in sync with BANK_DISCOUNT_PERCENT in apps-script/Code.gs.
// Off since 31 Dec 2026: on top of the lower sale prices it took bags far under 23% margin. It was 10.
export const BANK_DISCOUNT = { percent: 0 }

// Smallest order accepted: items total after discounts, delivery not counted. null = no minimum.
// Keep in sync with MIN_ORDER in apps-script/Code.gs.
export const MIN_ORDER = 1000

export const SHIPPING = {
  flatRate: 199, // Rs per order
  freeShippingThreshold: 3499, // free shipping at or above this subtotal; set to null to disable
}

// Bag + accessory discount: buy at least one bag and one accessory together and every accessory gets this % off.
// Bundles are already discounted, so they neither qualify nor count as a bag. Set percent to 0 to turn it off.
// Off since 30 Dec 2026: on top of the sale prices it took the keychain and wallet under the 25% margin rule.
export const BUNDLE_DISCOUNT = { percent: 0 }

// Most pieces one order can hold, for items that are nearly gone. Keep in sync with MAX_PER_ORDER in apps-script/Code.gs.
export const MAX_PER_ORDER = { 'black-croc-leather-bag': 1 }
export const maxQty = (handle) => MAX_PER_ORDER[handle] || 20

// Bags being sold out for good: shows a last-pieces note on the product page.
export const LAST_PIECES = ['black-croc-leather-bag']

// Payment methods offered at checkout (Phase 2)
export const PAYMENTS = [
  { id: 'cod', label: 'Cash on Delivery', hint: 'Open your parcel, check it, then pay in cash.' },
  { id: 'bank', label: 'Bank Transfer', hint: 'Transfer after you order and send us the screenshot. We ship once payment is confirmed.' },
]

// TODO (owner): fill these in. While empty, the order page tells customers the details will be sent on WhatsApp/email.
export const BANK = {
  bankName: '',
  accountTitle: '',
  accountNumber: '', // or IBAN
  wallets: [], // e.g. [{ name: 'JazzCash', number: '03XX-XXXXXXX', title: 'Account title' }]
}

export const COLLECTIONS = [
  { handle: 'all', title: 'All Bags & Accessories' },
  { handle: 'tote-bags', title: 'Tote Bags', word: 'TOTE' },
  { handle: 'handbags', title: 'Handbags', word: 'HAND' },
  { handle: 'shoulder-bags', title: 'Shoulder Bags', word: 'SHOULDER' },
  { handle: 'accessories', title: 'Accessories', word: 'ACCESSORIES' },
  { handle: 'bundles', title: 'Bundles & Deals', word: 'BUNDLES' },
]
