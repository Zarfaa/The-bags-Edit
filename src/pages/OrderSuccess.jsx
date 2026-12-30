import { Link, Navigate } from 'react-router-dom'
import { useSeo } from '../lib/useSeo'
import { noindexMeta } from '../lib/seo'
import { BANK, PAYMENTS, STORE } from '../config'
import { formatPrice } from '../lib/format'

export default function OrderSuccess() {
  useSeo({ ...noindexMeta('Order received'), path: '/order-success' })
  let order = null
  try { order = JSON.parse(sessionStorage.getItem('tbe-last-order')) } catch {}
  if (!order) return <Navigate to="/" replace />

  const bank = order.paymentMethod === 'bank'
  const hasBank = BANK.accountNumber || BANK.wallets.length
  const waText = encodeURIComponent(`Hi! My order number is ${order.orderId}. ${bank ? "I've made the payment, here is the screenshot." : 'Please confirm my order.'}`)

  return (
    <section className="container section success">
      <p className="check" aria-hidden="true">✓</p>
      <h1 className="page-title">Thank you, {order.customer.name.split(' ')[0]}!</h1>
      <p className="lead center">Your order <strong>{order.orderId}</strong> has been received. We'll contact you on {order.customer.phone} to confirm it.</p>

      {bank && (
        <div className="box">
          <h2>Pay by bank transfer</h2>
          {hasBank ? (
            <>
              {BANK.accountNumber && <p><strong>{BANK.bankName}</strong><br />Account title: {BANK.accountTitle}<br />Account / IBAN: {BANK.accountNumber}</p>}
              {BANK.wallets.map((w) => <p key={w.name}><strong>{w.name}</strong>: {w.number} ({w.title})</p>)}
              <p>Transfer <strong>{formatPrice(order.total)}</strong> and send us the screenshot with your order number. We ship once payment is confirmed.</p>
            </>
          ) : (
            <p>We'll send you our bank and wallet details shortly by WhatsApp or email. Transfer <strong>{formatPrice(order.total)}</strong> and send us the screenshot to confirm your order.</p>
          )}
        </div>
      )}

      <div className="box">
        <h2>Order details</h2>
        <ul className="plain">
          {order.items.map((i) => <li key={i.handle}><span>{i.qty} × {i.title}</span><span>{formatPrice(i.price * i.qty)}</span></li>)}
          {order.discount > 0 && <li className="deal"><span>{order.discountLabel || 'Discount'}</span><span>−{formatPrice(order.discount)}</span></li>}
          {order.bankDiscount > 0 && <li className="deal"><span>Bank transfer discount</span><span>−{formatPrice(order.bankDiscount)}</span></li>}
          <li><span>Shipping</span><span>{order.shipping ? formatPrice(order.shipping) : 'Free'}</span></li>
          <li className="total"><span>Total ({PAYMENTS.find((p) => p.id === order.paymentMethod)?.label})</span><span>{formatPrice(order.total)}</span></li>
        </ul>
        <p className="muted small">Deliver to: {order.customer.address}, {order.customer.city}</p>
      </div>

      <p className="center actions">
        {STORE.whatsapp && <a className="btn btn-ink" href={`https://wa.me/${STORE.whatsapp}?text=${waText}`} target="_blank" rel="noreferrer">{bank ? 'Send payment screenshot on WhatsApp' : 'Confirm on WhatsApp'}</a>}
        <Link to="/shop" className="btn btn-outline">Continue shopping</Link>
      </p>
    </section>
  )
}
