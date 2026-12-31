import { formatPrice } from './format'
import { bundleSaving } from './bundles'

const MIN_AMOUNT = 150 // a smaller saving looks weak, so those bags show "Free delivery" instead

/** Offer badge for a product: "Rs. 300 off", "Free delivery", or '' when there is nothing worth showing. */
export function saleBadge(product) {
  const bundle = bundleSaving(product)
  const off = bundle ? bundle.save : Math.max(0, (product.compareAtPrice || 0) - product.price)
  if (off >= MIN_AMOUNT) return `${formatPrice(off)} off`
  return product.promoFreeDelivery ? 'Free delivery' : ''
}
