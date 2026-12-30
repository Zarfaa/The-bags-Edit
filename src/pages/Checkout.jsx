import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { WhatNext } from '../components/Trust'
import ProductImage from '../components/ProductImage'
import { formatPrice } from '../lib/format'
import PromoCode from '../components/PromoCode'
import { bankDiscount as bankDiscountFor, kindOf } from '../lib/discount'
import { amountToMinimum } from '../lib/shipping'
import { CITIES, normalizePkPhone, validateCheckout } from '../lib/validate'
import { newOrderId, submitOrder } from '../lib/api'
import { BANK_DISCOUNT, PAYMENTS } from '../config'
import { useSeo } from '../lib/useSeo'
import { noindexMeta } from '../lib/seo'
import { trackInitiateCheckout, trackPurchase } from '../lib/analytics'
import { track, visitorId } from '../lib/track'

const empty = { name: '', phone: '', email: '', address: '', city: '', notes: '', website: '' }

function Field({ id, label, hint, error, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <p className="err" id={`${id}-err`} role="alert">{error}</p> : hint && <p className="hint">{hint}</p>}
    </div>
  )
}

export default function Checkout() {
  const { items, subtotal, discount, discountLabel, payable, shipping, code, clear } = useCart()
  const nav = useNavigate()
  const [f, setF] = useState(empty)
  const [payment, setPayment] = useState('cod')
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState('')
  const placed = useRef(false)
  useSeo({ ...noindexMeta('Checkout'), path: '/checkout' })
  const started = useRef(false)
  useEffect(() => {
    if (!started.current && items.length && !amountToMinimum(payable)) { started.current = true; trackInitiateCheckout(items.map((l) => ({ handle: l.handle, title: l.product.title, price: l.product.price, qty: l.qty })), payable) }
  }, [items.length]) // eslint-disable-line react-hooks/exhaustive-deps

  // Save what has been typed so an unfinished checkout can be followed up
  const contactTimer = useRef(null)
  useEffect(() => {
    if (!items.length || placed.current || sending) return
    const contact = { name: f.name.trim(), phone: f.phone.trim(), email: f.email.trim(), address: f.address.trim(), city: f.city.trim() }
    contactTimer.current = setTimeout(() => {
      track('contact', { stage: 'checkout', contact, items: items.map((l) => ({ title: l.product.title, price: l.product.price, qty: l.qty, kind: kindOf(l.product) })) })
    }, 2000)
    return () => clearTimeout(contactTimer.current)
  }, [f.name, f.phone, f.email, f.address, f.city, items.length, sending]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!placed.current && (!items.length || amountToMinimum(payable) > 0)) return <Navigate to="/cart" replace />

  const bankOff = bankDiscountFor(payable) // what paying by bank transfer saves
  const bankDiscount = payment === 'bank' ? bankOff : 0
  const total = payable - bankDiscount + shipping
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); if (errors[k]) setErrors({ ...errors, [k]: undefined }) }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (sending) return
    const errs = validateCheckout(f)
    setErrors(errs)
    if (Object.keys(errs).length) {
      document.getElementById(Object.keys(errs)[0])?.focus()
      return
    }
    if (f.website) return // honeypot: bots fill hidden fields
    const order = {
      orderId: newOrderId(),
      createdAt: new Date().toISOString(),
      customer: { name: f.name.trim(), phone: normalizePkPhone(f.phone), email: f.email.trim(), address: f.address.trim(), city: f.city.trim(), notes: f.notes.trim() },
      items: items.map((l) => ({ handle: l.handle, title: l.product.title, price: l.product.price, qty: l.qty, kind: kindOf(l.product) })),
      subtotal, discount, discountLabel, bankDiscount, code, shipping, total, paymentMethod: payment,
      website: f.website,
      visitorId: visitorId(),
    }
    clearTimeout(contactTimer.current)
    setSending(true); setFailed('')
    try {
      const res = await submitOrder(order)
      sessionStorage.setItem('tbe-last-order', JSON.stringify({ ...order, orderId: res.orderId }))
      placed.current = true
      trackPurchase({ ...order, orderId: res.orderId })
      nav('/order-success', { replace: true })
      clear()
    } catch (err) {
      setFailed('Sorry, we could not place your order. Please try again, or contact us on WhatsApp or email.')
      setSending(false)
    }
  }

  const aria = (id) => ({ id, 'aria-invalid': !!errors[id], 'aria-describedby': errors[id] ? `${id}-err` : undefined })

  return (
    <section className="container section">
      <h1 className="page-title">Checkout</h1>
      <form className="checkout" onSubmit={onSubmit} noValidate>
        <div className="checkout-form">
          <h2>Delivery details</h2>
          <Field id="name" error={errors.name} label="Full name"><input {...aria('name')} value={f.name} onChange={set('name')} autoComplete="name" /></Field>
          <Field id="phone" error={errors.phone} label="Mobile number" hint="We'll call or WhatsApp to confirm your order."><input {...aria('phone')} type="tel" inputMode="tel" value={f.phone} onChange={set('phone')} placeholder="0300 1234567" autoComplete="tel" /></Field>
          <Field id="email" error={errors.email} label="Email (optional)" hint="For your order confirmation."><input {...aria('email')} type="email" value={f.email} onChange={set('email')} autoComplete="email" /></Field>
          <Field id="address" error={errors.address} label="Full address"><textarea {...aria('address')} rows="3" value={f.address} onChange={set('address')} placeholder="House / flat no., street, area" autoComplete="street-address" /></Field>
          <Field id="city" error={errors.city} label="City">
            <input {...aria('city')} list="cities" value={f.city} onChange={set('city')} autoComplete="address-level2" />
            <datalist id="cities">{CITIES.map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
          <Field id="notes" label="Order notes (optional)"><textarea id="notes" rows="2" value={f.notes} onChange={set('notes')} /></Field>
          <div className="hp" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={set('website')} /></label></div>

          <p className="hint">We save the details you type here so we can help you finish your order. <Link to="/policies/privacy">Privacy Policy</Link></p>

          <h2>Payment</h2>
          <div className="pay-options" role="radiogroup" aria-label="Payment method">
            {PAYMENTS.map((p) => (
              <label key={p.id} className={`pay ${payment === p.id ? 'on' : ''} ${p.id === 'bank' && bankOff > 0 ? 'pay-bank' : ''}`}>
                {p.id === 'bank' && bankOff > 0 && (
                  // key: the message pops in again when it changes
                  <span key={payment} className={`bank-pop ${payment === 'bank' ? 'done' : ''}`} aria-live="polite">
                    {payment === 'bank'
                      ? <><strong>You have saved {formatPrice(bankOff)}</strong><small>Your total is now {formatPrice(payable - bankOff + shipping)} instead of {formatPrice(payable + shipping)}.</small></>
                      : <><strong>Save {formatPrice(bankOff)} when you pay by bank</strong><small>Your total becomes {formatPrice(payable - bankOff + shipping)}. Applied automatically, no code needed.</small></>}
                  </span>
                )}
                <input type="radio" name="payment" value={p.id} checked={payment === p.id} onChange={() => setPayment(p.id)} />
                <span><strong>{p.label}{p.id === 'bank' && BANK_DISCOUNT.percent > 0 && <em className="pay-off">{BANK_DISCOUNT.percent}% off</em>}</strong><small>{p.hint}</small></span>
              </label>
            ))}
          </div>
        </div>

        <aside className="summary">
          <h2>Order summary</h2>
          <ul>
            {items.map(({ product, qty }) => (
              <li key={product.handle}>
                <div className="cart-img sm"><ProductImage product={product} /><span className="q">{qty}</span></div>
                <span className="grow">{product.title}</span>
                <span>{formatPrice(product.price * qty)}</span>
              </li>
            ))}
          </ul>
          <PromoCode />
          <dl>
            <div><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
            {discount > 0 && <div className="deal"><dt>{discountLabel}</dt><dd>−{formatPrice(discount)}</dd></div>}
            {bankDiscount > 0 && <div className="deal"><dt>Bank transfer {BANK_DISCOUNT.percent}% off</dt><dd>−{formatPrice(bankDiscount)}</dd></div>}
            <div><dt>Shipping</dt><dd>{shipping ? formatPrice(shipping) : 'Free'}</dd></div>
            <div className="total"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
          </dl>
          {failed && <p className="err banner" role="alert">{failed}</p>}
          <button className="btn btn-plum full" type="submit" disabled={sending}>{sending ? 'Placing order…' : `Place order · ${formatPrice(total)}`}</button>
          <p className="muted small center">{payment === 'cod' ? 'Open your parcel and check it, then pay in cash. 7-day exchange.' : 'Bank details are shown after you place the order.'}</p>
          <WhatNext />
          <p className="center"><Link to="/cart" className="link-arrow">Back to cart</Link></p>
        </aside>
      </form>
    </section>
  )
}
