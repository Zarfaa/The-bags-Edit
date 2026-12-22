// Store-wide settings. Change values here, not in components.
export const STORE = {
  name: 'The Bags Edit',
  tagline: 'Carry beautifully. Stay organised.',
  currency: 'PKR',
  email: 'thebagsedit0@gmail.com',
  whatsapp: '', // e.g. '923001234567' (country code, no +). Leave empty to hide WhatsApp buttons.
  instagram: 'https://instagram.com/thebagsedit', // TODO: confirm handle
  facebook: 'https://facebook.com/thebagsedit', // TODO: confirm page URL
  instagramHandle: '@thebagsedit',
}

export const SHIPPING = {
  flatRate: 199, // Rs per order
  freeShippingThreshold: 3999, // free shipping at or above this subtotal; set to null to disable
}

// Payment methods offered at checkout (Phase 2)
export const PAYMENTS = [
  { id: 'cod', label: 'Cash on Delivery' },
  { id: 'bank', label: 'Bank Transfer' }, // add account details in Phase 2
]

export const COLLECTIONS = [
  { handle: 'all', title: 'All Bags & Accessories' },
  { handle: 'tote-bags', title: 'Tote Bags', word: 'TOTE' },
  { handle: 'handbags', title: 'Handbags', word: 'HAND' },
  { handle: 'shoulder-bags', title: 'Shoulder Bags', word: 'SHOULDER' },
  { handle: 'accessories', title: 'Accessories', word: 'ACCESSORIES' },
  { handle: 'bundles', title: 'Bundles & Deals', word: 'BUNDLES' },
]
