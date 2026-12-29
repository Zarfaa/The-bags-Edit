import { useEffect, useState } from 'react'
import { DELIVERY, STORE } from '../config'
import { deliverySteps } from '../lib/productContent'

// Trust messages shown on the home page, product pages and checkout.
// Every line here is a real store policy (src/data/policies.jsx). Do not add a promise the store does not keep.
const icon = (d) => <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
const ITEMS = [
  { title: 'Check before you pay', text: 'Open your parcel first', art: icon(<><path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" /><path d="m4 7 8 4 8-4M12 11v10" /></>) },
  { title: 'Cash on Delivery', text: 'All over Pakistan', art: icon(<><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></>) },
  { title: '7-day exchange', text: 'Unused, in original packaging', art: icon(<path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2M20 4v5h-5M4 20v-5h5" />) },
  { title: 'We confirm your order', text: 'By call or WhatsApp', art: icon(<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1Z" />) },
]

export function TrustTiles({ className = '' }) {
  return (
    <ul className={`trust-tiles ${className}`} aria-label="Why it is safe to order">
      {ITEMS.map((i) => <li key={i.title}>{i.art}<span><strong>{i.title}</strong>{i.text}</span></li>)}
    </ul>
  )
}

/** Ordered, dispatched, delivered: with dates worked out from the store's delivery times. */
export function DeliverySteps() {
  const [steps, setSteps] = useState(null) // dates depend on today, so they are added in the browser
  useEffect(() => { setSteps(deliverySteps()) }, [])
  if (!steps) return null
  return (
    <ol className="steps" aria-label="Estimated delivery">
      {steps.map((s) => <li key={s.label}><span className="dot" aria-hidden="true" /><strong>{s.date}</strong>{s.label}</li>)}
    </ol>
  )
}

export function WhatNext() {
  return (
    <div className="what-next">
      <h3>What happens next</h3>
      <ol>
        <li>We call or WhatsApp you to confirm your order.</li>
        <li>We ship in {DELIVERY.processingDays} business days and send your tracking number.</li>
        <li>With Cash on Delivery, open the parcel and check your bag, then pay.</li>
      </ol>
      {STORE.whatsapp && <p className="small">Need help? <a href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noreferrer">WhatsApp {STORE.phoneDisplay}</a></p>}
    </div>
  )
}
