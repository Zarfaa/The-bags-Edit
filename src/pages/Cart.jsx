import { Link } from 'react-router-dom'
import { useSeo } from '../lib/useSeo'
import { noindexMeta } from '../lib/seo'
import { useCart } from '../context/CartContext'
import ProductImage from '../components/ProductImage'
import { formatPrice } from '../lib/format'
import PromoCode from '../components/PromoCode'
import { BANK_DISCOUNT, MIN_ORDER } from '../config'
import { amountToMinimum } from '../lib/shipping'
import { bankDiscount, discountHint, kindOf } from '../lib/discount'

export default function Cart() {
  const { items, subtotal, discount, discountLabel, payable, shipping, toFreeShipping, setQty, remove } = useCart()
  useSeo({ ...noindexMeta('Your cart'), path: '/cart' })
  if (!items.length)
    return <section className="container section center"><h1 className="page-title">Your cart is empty</h1><Link to="/shop" className="btn btn-plum">Continue shopping</Link></section>
  return (
    <section className="container section">
      <h1 className="page-title">Your cart</h1>
      <ul className="cart-list">
        {items.map(({ product, qty }) => (
          <li key={product.handle}>
            <div className="cart-img"><ProductImage product={product} /></div>
            <div className="grow">
              <Link to={`/products/${product.handle}`}><strong>{product.title}</strong></Link>
              <p className="muted">{formatPrice(product.price)}</p>
              <div className="qty small">
                <button onClick={() => setQty(product.handle, qty - 1)} aria-label="Decrease">−</button>
                <span>{qty}</span>
                <button onClick={() => setQty(product.handle, qty + 1)} aria-label="Increase">+</button>
              </div>
            </div>
            <div className="right">
              <strong>{formatPrice(product.price * qty)}</strong>
              <button className="link-arrow" onClick={() => remove(product.handle)}>Remove</button>
            </div>
          </li>
        ))}
      </ul>
      <div className="cart-foot">
        {(() => { const h = discountHint(items.map((l) => ({ kind: kindOf(l.product), price: l.product.price, qty: l.qty }))); return h && <p className="deal-hint">🎁 {h.text} <Link to={h.missing === 'bag' ? '/shop' : '/collections/accessories'} className="link-arrow">Browse {h.missing === 'bag' ? 'bags' : 'accessories'} →</Link></p> })()}
        {amountToMinimum(payable) > 0 && <p className="min-order" role="status">Minimum order is {formatPrice(MIN_ORDER)}. Add {formatPrice(amountToMinimum(payable))} more to check out. <Link to="/shop" className="link-arrow">Browse bags →</Link> <Link to="/collections/accessories" className="link-arrow">Accessories →</Link></p>}
        {amountToMinimum(payable) === 0 && toFreeShipping > 0 && <p className="free-ship">Add {formatPrice(toFreeShipping)} more for free shipping!</p>}
        <p className="cart-total">Subtotal <strong>{formatPrice(subtotal)}</strong></p>
        {discount > 0 && <p className="cart-total deal">{discountLabel} <strong>−{formatPrice(discount)}</strong></p>}
        <PromoCode />
        <p className="muted">Shipping: {shipping ? formatPrice(shipping) : 'Free'} · Total <strong>{formatPrice(payable + shipping)}</strong></p>
        {BANK_DISCOUNT.percent > 0 && <p className="bank-save">Pay by bank transfer: <strong>{formatPrice(payable - bankDiscount(payable) + shipping)}</strong> ({BANK_DISCOUNT.percent}% off your whole cart)</p>}
        {amountToMinimum(payable) > 0
          ? <button className="btn btn-plum" disabled>Checkout</button>
          : <Link to="/checkout" className="btn btn-plum">Checkout</Link>}
      </div>
    </section>
  )
}
