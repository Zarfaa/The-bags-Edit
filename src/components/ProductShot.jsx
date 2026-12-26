import { getProduct } from '../lib/products'

/** Stand-in for a review with no customer photo. Always labelled, so it is never read as the customer's own picture. */
export default function ProductShot({ handle, className = '' }) {
  const img = getProduct(handle)?.images[0]
  if (!img) return null
  return (
    <div className={`product-shot ${className}`}>
      <img src={img.src} alt={img.alt} loading="lazy" decoding="async" />
      <span>Product photo</span>
    </div>
  )
}
