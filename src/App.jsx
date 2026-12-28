import { Routes, Route, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import Header from './components/Header'
import CartDrawer from './components/CartDrawer'
import Footer from './components/Footer'
import Home from './pages/Home'
import Shop from './pages/Shop'
import Product from './pages/Product'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Reviews from './pages/Reviews'
import OrderSuccess from './pages/OrderSuccess'
import NotFound from './pages/NotFound'
import About from './pages/About'
import Contact from './pages/Contact'
import Policy from './pages/Policy'
import { trackPageView } from './lib/analytics'
import { track } from './lib/track'
import { STORE } from './config'

function WhatsAppFloat() {
  const { pathname } = useLocation()
  if (!STORE.whatsapp || pathname.startsWith('/checkout') || pathname.startsWith('/order-success')) return null
  const text = encodeURIComponent(`Hi ${STORE.name}! I have a question.`)
  return (
    <a className={`wa-float ${pathname.startsWith('/products/') ? 'above-bar' : ''}`} href={`https://wa.me/${STORE.whatsapp}?text=${text}`} target="_blank" rel="noreferrer" aria-label="Chat with us on WhatsApp">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3a.5.5 0 0 0 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.3 5.3 0 0 0 1.1 2.8 12 12 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.6-.3Z" /></svg>
    </a>
  )
}

function VisitTracker() {
  const { pathname } = useLocation()
  useEffect(() => {
    const product = pathname.startsWith('/products/') ? pathname.split('/')[2] : undefined
    const t = setTimeout(() => track('page', { product, stage: pathname === '/checkout' ? 'checkout' : undefined }), 300)
    return () => clearTimeout(t)
  }, [pathname])
  useEffect(() => {
    const onClick = (e) => { if (e.target.closest?.('a[href*="wa.me/"]')) track('whatsapp') }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
  return null
}

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1))
    target ? target.scrollIntoView() : window.scrollTo(0, 0)
  }, [pathname, hash])
  // One page view per navigation. The timeout lets the page set its own title first.
  useEffect(() => { const t = setTimeout(() => trackPageView(pathname), 60); return () => clearTimeout(t) }, [pathname])
  return null
}

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <ScrollToTop />
      <VisitTracker />
      <Header />
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/collections/:handle" element={<Shop />} />
          <Route path="/products/:handle" element={<Product />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/policies/:slug" element={<Policy />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order-success" element={<OrderSuccess />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <WhatsAppFloat />
      <CartDrawer />
    </>
  )
}
