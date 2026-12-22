import { BUNDLE_DISCOUNT } from '../config'

/** 'bag' | 'accessory' | 'bundle' for a product. Bundles are already discounted so they never get a second discount. */
export const kindOf = (p) => (p.collections.includes('bundles') ? 'bundle' : p.collections.includes('accessories') ? 'accessory' : 'bag')

/**
 * Bag + accessory discount. `items` are { kind, price, qty }.
 * Returns the Rs amount off (0 unless the cart holds at least one bag AND one accessory).
 * Keep the same rule in apps-script/Code.gs, which recalculates it on the server.
 */
export function bundleDiscount(items) {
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
  if (!percent || !items.length || bundleDiscount(items) > 0) return null
  const hasBag = items.some((i) => i.kind === 'bag'), hasAcc = items.some((i) => i.kind === 'accessory')
  if (hasBag && !hasAcc) return { missing: 'accessory', text: `Add any accessory and get ${percent}% off it.` }
  if (hasAcc && !hasBag) return { missing: 'bag', text: `Add any bag and get ${percent}% off your accessories.` }
  return null
}
