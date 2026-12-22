import { Link } from 'react-router-dom'
import { useSeo } from '../lib/useSeo'
import { noindexMeta } from '../lib/seo'
import { useCart } from '../context/CartContext'
import ProductImage from '../components/ProductImage'
import { formatPrice } from '../lib/format'
import { amountToFreeShipping, shippingFor } from '../lib/shipping'

export default function Cart() {
  const { items, subtotal, setQty, remove } = useCart()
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
        {amountToFreeShipping(subtotal) > 0 && <p className="free-ship">Add {formatPrice(amountToFreeShipping(subtotal))} more for free shipping!</p>}
        <p className="cart-total">Subtotal <strong>{formatPrice(subtotal)}</strong></p>
        <p className="muted">Shipping: {shippingFor(subtotal) ? formatPrice(shippingFor(subtotal)) : 'Free'} · Total <strong>{formatPrice(subtotal + shippingFor(subtotal))}</strong></p>
        <Link to="/checkout" className="btn btn-plum">Checkout</Link>
      </div>
    </section>
  )
}
