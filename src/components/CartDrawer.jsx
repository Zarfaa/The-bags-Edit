import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import ProductImage from './ProductImage'
import { formatPrice } from '../lib/format'
import { bankDiscount, discountHint, kindOf } from '../lib/discount'
import { BANK_DISCOUNT } from '../config'
import { amountToMinimum } from '../lib/shipping'

/** Slides in after "Add to cart" so the shopper can go straight to checkout. */
export default function CartDrawer() {
  const { items, subtotal, discount, discountLabel, payable, shipping, toFreeShipping: toFree, drawerOpen, closeDrawer } = useCart()
  const { pathname } = useLocation()
  const panel = useRef(null)
  const open = drawerOpen && items.length > 0

  useEffect(() => { closeDrawer() }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return
    const before = document.activeElement
    panel.current?.focus()
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') closeDrawer()
      if (e.key !== 'Tab') return
      const f = panel.current.querySelectorAll('a[href], button:not([disabled])')
      const first = f[0], last = f[f.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; before?.focus?.() }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) return null
  const hint = discountHint(items.map((l) => ({ kind: kindOf(l.product), price: l.product.price, qty: l.qty })))
  const short = amountToMinimum(payable)

  return (
    <div className="drawer-back" onClick={closeDrawer}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Added to cart" tabIndex={-1} ref={panel} onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <h2>Added to your cart</h2>
          <button className="drawer-x" onClick={closeDrawer} aria-label="Close">×</button>
        </div>
        <ul className="drawer-list">
          {items.map(({ product, qty }) => (
            <li key={product.handle}>
              <div className="cart-img"><ProductImage product={product} eager /></div>
              <span className="grow"><strong>{product.title}</strong><br /><span className="muted small">Qty {qty}</span></span>
              <strong>{formatPrice(product.price * qty)}</strong>
            </li>
          ))}
        </ul>
        <div className="drawer-foot">
          {short > 0 ? <p className="min-order">Add {formatPrice(short)} more to reach the minimum order.</p>
            : toFree > 0 ? <p className="free-ship">Add {formatPrice(toFree)} more for free delivery</p>
            : <p className="free-ship">You have free delivery</p>}
          {hint && <p className="small">{hint.text}</p>}
          {discount > 0 && <p className="drawer-row"><span>{discountLabel}</span><span>−{formatPrice(discount)}</span></p>}
          <p className="drawer-row"><span>Delivery</span><span>{shipping ? formatPrice(shipping) : 'Free'}</span></p>
          <p className="drawer-row total"><span>Total</span><span>{formatPrice(subtotal - discount + shipping)}</span></p>
          {BANK_DISCOUNT.percent > 0 && short === 0 && <p className="small bank-save">Pay by bank transfer and save {formatPrice(bankDiscount(payable))}</p>}
          {short > 0
            ? <Link to="/shop" className="btn btn-plum full" onClick={closeDrawer}>Keep shopping</Link>
            : <Link to="/checkout" className="btn btn-plum full" onClick={closeDrawer}>Checkout</Link>}
          <Link to="/cart" className="btn btn-outline full" onClick={closeDrawer}>View cart</Link>
          <p className="muted small center">Cash on Delivery. Open your parcel before you pay.</p>
        </div>
      </aside>
    </div>
  )
}
