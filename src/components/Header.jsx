import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { BANK_DISCOUNT, FREE_DELIVERY_CODES, OFFER, PROMO, STORE } from '../config'
import { offerOn } from '../lib/discount'
import { promoOn } from '../lib/pricing'

export default function Header() {
  const { count } = useCart()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [searching, setSearching] = useState(false)
  const nav = useNavigate()
  const close = () => setOpen(false)

  const onSearch = (e) => {
    e.preventDefault()
    nav(`/shop?q=${encodeURIComponent(q.trim())}`)
    setSearching(false)
    close()
  }

  return (
    <>
      <div className="announce">
        {PROMO.freeDelivery && promoOn(PROMO) && <span>{PROMO.name}: ends {PROMO.endsLabel}</span>}
        {BANK_DISCOUNT.percent > 0 && <span>{BANK_DISCOUNT.percent}% off with bank transfer</span>}
        <span>{PROMO.freeDelivery && promoOn(PROMO) ? `Free delivery on all bags until ${PROMO.endsLabel}` : `Free delivery with code ${FREE_DELIVERY_CODES[0]}`}</span>
        {offerOn() && <span>{OFFER.two}% off two or more bags until {OFFER.endsLabel}</span>}
      </div>
      <header className="header">
        <div className="container header-row">
          <button className="icon-btn menu-btn" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 6h18M3 12h18M3 18h18" /></svg>
          </button>
          <Link to="/" className="logo" onClick={close}>{STORE.name}</Link>
          <nav className={`nav ${open ? 'open' : ''}`} aria-label="Main">
            <NavLink to="/" end onClick={close}>Home</NavLink>
            <NavLink to="/shop" onClick={close}>Shop</NavLink>
            <NavLink to="/collections/bundles" onClick={close}>Bundles</NavLink>
            <NavLink to="/collections/accessories" onClick={close}>Accessories</NavLink>
            <NavLink to="/reviews" onClick={close}>Reviews</NavLink>
          </nav>
          <div className="header-actions">
            <button className="icon-btn" aria-label="Search" onClick={() => setSearching(!searching)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            </button>
            <Link to="/cart" className="icon-btn cart-link" aria-label={`Cart, ${count} items`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8a3 3 0 0 1 6 0" /></svg>
              {count > 0 && <span className="cart-count">{count}</span>}
            </Link>
          </div>
        </div>
        {searching && (
          <form className="container search-row" onSubmit={onSearch} role="search">
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by bag or colour" aria-label="Search products" />
            <button className="btn btn-plum" type="submit">Search</button>
          </form>
        )}
      </header>
    </>
  )
}
