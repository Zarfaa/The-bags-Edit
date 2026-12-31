// Copy and small calculations for the product page. Everything here comes from the store's real policies (config.js).
import { BANK_DISCOUNT, DELIVERY, FREE_DELIVERY_CODES, PROMO, SHIPPING, MIN_ORDER } from '../config'
import { formatPrice } from './format'
import specs from '../data/specs.json'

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

/** Real measurements and specs from the Shopify product fields (src/data/specs.json). Missing data stays missing, never guessed. */
export const specsFor = (p) => specs[p.handle] || {}

export function sizeRows(p) {
  const s = specsFor(p), rows = []
  const cm = (n) => `${n}" (${Math.round(n * 2.54 * 10) / 10} cm)`
  if (s.height && s.width) {
    if (s.length) rows.push(['Length', cm(s.length)])
    rows.push(['Width', cm(s.width)], ['Height', cm(s.height)])
    if (!s.length) rows.reverse() // two measurements: keep Height first, then Width
  }
  const laptop = (s.specs || []).find((x) => /laptop/i.test(x))
  if (laptop) rows.push(['Laptop', laptop.replace(/^Fits up to an? /i, 'Up to a ').replace(/^Up to a (\d+)/i, 'Up to $1"').replace(/-inch laptop/i, ' laptop')])
  if (s.material || p.material) rows.push(['Material', s.material || p.material])
  return rows
}

export function benefitsFor(p) {
  const s = specsFor(p), rows = []
  if (s.height && s.width) rows.push(s.length ? `Size: ${s.length}" L × ${s.width}" W × ${s.height}" H` : `Size: ${s.height}" tall × ${s.width}" wide`)
  ;(s.specs || []).forEach((x) => rows.push(x))
  const mat = s.material || p.material
  if (mat && rows.length < 3) rows.push(mat.replace(/^✓\s*/, ''))
  rows.push(`Cash on Delivery, delivered ${DELIVERY.transitDays} business days after dispatch`)
  if (rows.length < 4) rows.push('7-day exchange')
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

/** The same estimate as three steps for the product page timeline. */
export function deliverySteps(today = new Date()) {
  const [p1, p2] = range(DELIVERY.processingDays)
  const fmt = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  return [
    { label: 'Order today', date: fmt(today) },
    { label: 'Dispatched', date: `${fmt(addBusinessDays(today, p1))} to ${fmt(addBusinessDays(today, p2))}` },
    { label: 'Delivered', date: deliveryWindow(today) },
  ]
}

export function careFor(p) {
  const m = `${p.material} ${p.title}`.toLowerCase()
  if (/canvas/.test(m)) return ['Spot clean with a damp cloth and a little mild soap, then air dry.', 'Do not machine wash or tumble dry.', 'Store somewhere dry, away from direct sunlight.']
  if (/leather|croc/.test(m)) return ['Wipe with a soft, dry or slightly damp cloth. Dry straight away.', 'Keep away from water, heat and direct sunlight.', 'Store in a dust bag, lightly stuffed so it keeps its shape.']
  return ['Wipe clean with a soft, slightly damp cloth.', 'Keep away from water, heat and direct sunlight.', 'Store somewhere dry and avoid overloading it.']
}

export function faqsFor(p) {
  return [
    ['Is Cash on Delivery available?', `Yes, on every order across Pakistan. You can also pay by bank transfer${BANK_DISCOUNT.percent > 0 ? ` and get ${BANK_DISCOUNT.percent}% off your whole cart` : ''}. We ship once your payment is confirmed.`],
    ['How long will delivery take?', `We process orders in ${DELIVERY.processingDays} business days and delivery takes ${DELIVERY.transitDays} business days after that.`],
    ['How much is shipping?', p.promoFreeDelivery ? `Free on this bag until ${PROMO.endsLabel}.` : `A flat ${formatPrice(SHIPPING.flatRate)}${SHIPPING.freeShippingThreshold ? `, and free on orders above ${formatPrice(SHIPPING.freeShippingThreshold)}` : ''}. Use code ${FREE_DELIVERY_CODES[0]} for free delivery.`],
    ['Is there a minimum order?', `Yes, ${formatPrice(MIN_ORDER)} before delivery charges.`],
    ['Will it look exactly like the photos?', 'We show our bags as accurately as we can. Colours can look slightly different on different screens.'],
    ['Can I return or exchange my order?', 'Yes, you can ask for an exchange within 7 days of delivery. The item must be unused and in its original packaging. If you changed your mind, you pay the courier charges. No cash refunds.'],
    ['Can I check the parcel before paying?', 'Yes. With Cash on Delivery you can open the parcel and check it before you pay.'],
  ]
}
