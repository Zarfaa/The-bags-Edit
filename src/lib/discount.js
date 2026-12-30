import { BANK_DISCOUNT, BUNDLE_DISCOUNT, OFFER, SALE } from '../config'

export const offerOn = () => !SALE.live && Date.now() <= Date.parse(OFFER.endsAt)

const bagCount = (items) => items.reduce((n, i) => n + (i.kind === 'bag' ? i.qty : 0), 0)

/** Year End Offer part of the discount, rounded per bag. */
export function offerDiscount(items) {
  const count = bagCount(items)
  if (!offerOn() || count < 2) return 0
  const percent = count >= 3 ? OFFER.three : OFFER.two
  return items.filter((i) => i.kind === 'bag').reduce((n, i) => n + Math.round((i.price * percent) / 100) * i.qty, 0)
}

/** Rs off for paying by bank transfer: a % of all items after the other discounts, delivery not counted. */
export const bankDiscount = (payable) => Math.round((payable * BANK_DISCOUNT.percent) / 100)

export function dealLabel(items) {
  if (!offerDiscount(items)) return 'Bag + accessory deal'
  return accessoryDiscount(items) ? `${OFFER.name} + accessory deal` : OFFER.name
}

/** 'bag' | 'accessory' | 'bundle' for a product. Bundles are already discounted so they never get a second discount. */
export const kindOf = (p) => (p.collections.includes('bundles') ? 'bundle' : p.collections.includes('accessories') ? 'accessory' : 'bag')

/**
 * Bag + accessory discount. `items` are { kind, price, qty }.
 * Returns the Rs amount off (0 unless the cart holds at least one bag AND one accessory).
 * Keep the same rule in apps-script/Code.gs, which recalculates it on the server.
 */
export const bundleDiscount = (items) => offerDiscount(items) + accessoryDiscount(items)

function accessoryDiscount(items) {
  const { percent } = BUNDLE_DISCOUNT
  if (!percent) return 0
  const hasBag = items.some((i) => i.kind === 'bag')
  const accessories = items.filter((i) => i.kind === 'accessory')
  if (!hasBag || !accessories.length) return 0
  return accessories.reduce((n, i) => n + unitDiscount(i.price) * i.qty, 0)
}

/** Rs off ONE accessory (rounded per item, so the prices shown add up to the total). */
export const unitDiscount = (price) => Math.round((price * BUNDLE_DISCOUNT.percent) / 100)

/** Accessories offered next to a bag's buy button (in stock, with a photo). Empty for accessories and bundles. */
export function pairItems(product, all, n = 3) {
  if (!product || kindOf(product) !== 'bag') return []
  return all.filter((p) => kindOf(p) === 'accessory' && p.inStock && p.images.length).slice(0, n)
}

/** Nudge shown in the cart: what the customer would get by adding the missing piece. */
export function discountHint(items) {
  const { percent } = BUNDLE_DISCOUNT
  const bags = bagCount(items)
  if (offerOn() && bags === 1) return { missing: 'bag', text: `${OFFER.name}: add one more bag and get ${OFFER.two}% off both, with free delivery.` }
  if (offerOn() && bags === 2 && OFFER.three > OFFER.two) return { missing: 'bag', text: `${OFFER.name}: add a third bag and get ${OFFER.three}% off all three.` }
  if (!percent || !items.length || bundleDiscount(items) > 0) return null
  const hasBag = items.some((i) => i.kind === 'bag'), hasAcc = items.some((i) => i.kind === 'accessory')
  if (hasBag && !hasAcc) return { missing: 'accessory', text: `Add any accessory and get ${percent}% off it.` }
  if (hasAcc && !hasBag) return { missing: 'bag', text: `Add any bag and get ${percent}% off your accessories.` }
  return null
}
