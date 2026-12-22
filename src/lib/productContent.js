// Copy and small calculations for the product page. Everything here comes from the store's real policies (config.js).
import { DELIVERY, SHIPPING } from '../config'
import { formatPrice } from './format'

const CATEGORY = [
  ['bundles', 'Bundle Deal'], ['handbags', 'Handbag'], ['tote-bags', 'Tote Bag'], ['shoulder-bags', 'Shoulder Bag'], ['accessories', 'Accessory'],
]
export const categoryLabel = (p) => (CATEGORY.find(([h]) => p.collections.includes(h)) || [null, 'Bag'])[1]

export function tagsFor(p) {
  const tags = [categoryLabel(p)]
  if (p.bestseller) tags.push('Bestseller')
  tags.push('Cash on Delivery')
  return tags
}

/** First sentence(s) of the description as plain text, for the short intro under the price. */
export function intro(p, max = 190) {
  const text = (p.description || '').replace(/<\/?(p|li|ul|ol|br|div|h\d)[^>]*>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '))
  return stop > 60 ? cut.slice(0, stop + 1) : cut.replace(/\s+\S*$/, '') + '…'
}

export function benefitsFor(p) {
  const rows = []
  if (p.material) rows.push(p.material.replace(/^✓\s*/, ''))
  rows.push('Cash on Delivery across Pakistan, or pay by bank transfer')
  rows.push(`Delivered in ${DELIVERY.transitDays} business days`)
  rows.push('7-day exchange if it arrives damaged')
  return rows.slice(0, 4)
}

const range = (s) => s.split('-').map(Number)
function addBusinessDays(date, n) {
  const d = new Date(date)
  while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) n-- }
  return d
}
/** "29 Dec to 2 Jan": order today + processing days + transit days (business days, Mon to Fri). */
export function deliveryWindow(today = new Date()) {
  const [p1, p2] = range(DELIVERY.processingDays), [t1, t2] = range(DELIVERY.transitDays)
  const fmt = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  return `${fmt(addBusinessDays(today, p1 + t1))} to ${fmt(addBusinessDays(today, p2 + t2))}`
}

export function careFor(p) {
  const m = `${p.material} ${p.title}`.toLowerCase()
  if (/canvas/.test(m)) return ['Spot clean with a damp cloth and a little mild soap, then air dry.', 'Do not machine wash or tumble dry.', 'Store somewhere dry, away from direct sunlight.']
  if (/leather|croc/.test(m)) return ['Wipe with a soft, dry or slightly damp cloth. Dry straight away.', 'Keep away from water, heat and direct sunlight.', 'Store in a dust bag, lightly stuffed so it keeps its shape.']
  return ['Wipe clean with a soft, slightly damp cloth.', 'Keep away from water, heat and direct sunlight.', 'Store somewhere dry and avoid overloading it.']
}

export function faqsFor(p) {
  return [
    ['Is Cash on Delivery available?', 'Yes, on every order across Pakistan. You can also pay by bank transfer, and we ship once your payment is confirmed.'],
    ['How long will delivery take?', `We process orders in ${DELIVERY.processingDays} business days and delivery takes ${DELIVERY.transitDays} business days after that.`],
    ['How much is shipping?', `A flat ${formatPrice(SHIPPING.flatRate)}${SHIPPING.freeShippingThreshold ? `, and free on orders above ${formatPrice(SHIPPING.freeShippingThreshold)}` : ''}.`],
    ['Will it look exactly like the photos?', 'We show our bags as accurately as we can. Colours can look slightly different on different screens.'],
    ['What if my bag arrives damaged?', 'Send us photos on WhatsApp or email within 7 days and we will arrange a free exchange.'],
  ]
}
