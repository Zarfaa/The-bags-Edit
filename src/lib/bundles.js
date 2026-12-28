import { getProduct } from './products'
import { kindOf, offerDiscount } from './discount'

/**
 * What a bundle's bags would cost bought separately today (current prices, including any running offer),
 * and how much the bundle saves. Returns null for products without an "includes" list.
 */
export function bundleSaving(product) {
  const parts = (product.includes || []).map(getProduct).filter(Boolean)
  if (!parts.length || parts.length !== product.includes.length) return null
  const lines = parts.map((p) => ({ kind: kindOf(p), price: p.price, qty: 1 }))
  const separate = lines.reduce((n, l) => n + l.price, 0) - offerDiscount(lines)
  return { separate, save: Math.max(0, separate - product.price) }
}
