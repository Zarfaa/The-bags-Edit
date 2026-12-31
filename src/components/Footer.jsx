import { Link } from 'react-router-dom'
import { PROMO, SHIPPING, STORE } from '../config'
import { promoOn } from '../lib/pricing'
import { formatPrice } from '../lib/format'

const Icon = ({ d }) => (
  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
)

export function Badges() {
  return (
    <section className="badges" aria-label="Our promise">
      <div className="container badges-row">
        <div>
          <Icon d={<><path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" /><path d="m4 7 8 4 8-4M12 11v10" /></>} />
          <h4>Free delivery</h4>
          {PROMO.freeDelivery && promoOn(PROMO) && <p><strong>On all bags until {PROMO.endsLabel}</strong></p>}
          <p>{SHIPPING.freeShippingThreshold ? `${PROMO.freeDelivery && promoOn(PROMO) ? 'Always free on orders' : 'Orders'} above ${formatPrice(SHIPPING.freeShippingThreshold)} across Pakistan` : `Flat ${formatPrice(SHIPPING.flatRate)} across Pakistan`}</p>
        </div>
        <div>
          <Icon d={<><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>} />
          <h4>7-day exchange</h4>
          <p>Within 7 days of delivery. <Link to="/policies/returns">See how it works</Link></p>
        </div>
        <div>
          <Icon d={<path d="M4 5h16v11H9l-5 4V5Z" />} />
          <h4>Personal help</h4>
          <p>On WhatsApp, before and after you order</p>
        </div>
      </div>
    </section>
  )
}

export default function Footer() {
  return (
    <>
      <Badges />
      <footer className="footer">
        <div className="container footer-row">
          <div>
            <strong>{STORE.name}</strong>
            <p>{STORE.tagline}</p>
            <address className="footer-contact">
              {STORE.whatsapp && <a href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noreferrer">WhatsApp: {STORE.phoneDisplay}</a>}
              <a href={`mailto:${STORE.email}`}>{STORE.email}</a>
              <span>{STORE.hours}</span>
            </address>
          </div>
          <div className="footer-links">
            <Link to="/shop">Shop</Link>
            <Link to="/collections/bundles">Bundles</Link>
            <Link to="/reviews">Reviews</Link>
            <Link to="/about">About</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/policies/shipping">Shipping</Link>
            <Link to="/policies/returns">Returns</Link>
            <Link to="/policies/privacy">Privacy</Link>
            <Link to="/policies/terms">Terms</Link>
            <a href={STORE.instagram} target="_blank" rel="noreferrer">Instagram</a>
            {STORE.facebook && <a href={STORE.facebook} target="_blank" rel="noreferrer">Facebook</a>}
          </div>
        </div>
        <div className="container copyright">© {new Date().getFullYear()} {STORE.name}</div>
      </footer>
    </>
  )
}
