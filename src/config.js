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
  endsAt: '2027-01-05T23:59:59+05:00',
  endsLabel: '5 January',
  two: 10,
  three: 15,
}

// Smallest order accepted: items total after discounts, delivery not counted. null = no minimum.
// Keep in sync with MIN_ORDER in apps-script/Code.gs.
export const MIN_ORDER = 1000

export const SHIPPING = {
  flatRate: 199, // Rs per order
  freeShippingThreshold: 3499, // free shipping at or above this subtotal; set to null to disable
}

// Bag + accessory discount: buy at least one bag and one accessory together and every accessory gets this % off.
// Bundles are already discounted, so they neither qualify nor count as a bag. Set percent to 0 to turn it off.
export const BUNDLE_DISCOUNT = { percent: 10 }

// Payment methods offered at checkout (Phase 2)
export const PAYMENTS = [
  { id: 'cod', label: 'Cash on Delivery', hint: 'Open your parcel, check it, then pay in cash.' },
  { id: 'bank', label: 'Bank Transfer', hint: 'Transfer now and send us the screenshot. We ship once payment is confirmed.' },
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
