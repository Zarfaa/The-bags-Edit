import { Link } from 'react-router-dom'
import ProductImage from './ProductImage'
import { formatPrice } from '../lib/format'
import { BUNDLE_DISCOUNT } from '../config'
import { unitDiscount } from '../lib/discount'

/**
 * "Complete the look" box above Add to cart. The bag and its accessories start ticked;
 * untick anything you don't want. The parent owns the selection and the maths.
 */
export default function PairPicker({ product, qty, items, isOn, toggle, dealOn }) {
  const pct = BUNDLE_DISCOUNT.percent
  return (
    <fieldset className="picker">
      <legend>Complete the look{pct > 0 && <span className="picker-save">Save {pct}% on accessories</span>}</legend>
      <label className={`pick ${isOn('__self') ? 'on' : ''}`}>
        <input type="checkbox" checked={isOn('__self')} onChange={() => toggle('__self')} />
        <span className="pick-img"><ProductImage product={product} /></span>
        <span className="pick-info"><strong>{product.title}</strong><span className="muted small">This bag{qty > 1 ? ` × ${qty}` : ''}</span></span>
        <span className="pick-price"><b>{formatPrice(product.price * qty)}</b></span>
      </label>
      {items.map((p) => {
        const sale = dealOn && pct > 0 ? p.price - unitDiscount(p.price) : p.price
        return (
          <label key={p.handle} className={`pick ${isOn(p.handle) ? 'on' : ''}`}>
            <input type="checkbox" checked={isOn(p.handle)} onChange={() => toggle(p.handle)} />
            <span className="pick-img"><ProductImage product={p} /></span>
            <span className="pick-info"><strong>{p.title}</strong><Link to={`/products/${p.handle}`} className="muted small" onClick={(e) => e.stopPropagation()}>View details</Link></span>
            <span className="pick-price"><b>{formatPrice(sale)}</b>{sale < p.price && <s>{formatPrice(p.price)}</s>}</span>
          </label>
        )
      })}
    </fieldset>
  )
}
