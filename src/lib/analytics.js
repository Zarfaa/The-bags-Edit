// Meta Pixel + Google Analytics 4. Both load only when their ID is set (VITE_META_PIXEL_ID, VITE_GA_ID).
// No personal data (name, phone, address) is ever sent: only product ids, values and order ids.
// Same Meta Pixel as the Shopify store (a Pixel ID is public: it is visible in any page's source).
// Set VITE_META_PIXEL_ID to override it, or to the word off to turn the Pixel off.
import { excluded } from './track'

const DEFAULT_PIXEL = '1046501735014199'
const PIXEL_ENV = import.meta.env.VITE_META_PIXEL_ID
const PIXEL = PIXEL_ENV === 'off' ? '' : PIXEL_ENV || DEFAULT_PIXEL
const GA = import.meta.env.VITE_GA_ID
const CURRENCY = 'PKR'

let started = false
export function initAnalytics() {
  if (started || typeof window === 'undefined') return
  started = true
  if (excluded()) return // the owner's own test visits and orders must not count
  if (PIXEL) {
    /* eslint-disable */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq('init', PIXEL)
  }
  if (GA) {
    window.dataLayer = window.dataLayer || []
    window.gtag = function () { window.dataLayer.push(arguments) }
    window.gtag('js', new Date())
    window.gtag('config', GA, { send_page_view: false })
    const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA)}`
    document.head.appendChild(s)
  }
}

const fb = (...a) => { if (PIXEL && window.fbq) window.fbq(...a) }
const ga = (...a) => { if (GA && window.gtag) window.gtag(...a) }
const gaItems = (items) => items.map((i) => ({ item_id: i.handle, item_name: i.title, price: i.price, quantity: i.qty || 1 }))

export const trackPageView = (path) => { fb('track', 'PageView'); ga('event', 'page_view', { page_path: path, page_location: window.location.href, page_title: document.title }) }

export function trackViewContent(p) {
  fb('track', 'ViewContent', { content_ids: [p.handle], content_name: p.title, content_type: 'product', value: p.price, currency: CURRENCY })
  ga('event', 'view_item', { currency: CURRENCY, value: p.price, items: gaItems([{ ...p }]) })
}
export function trackAddToCart(p, qty) {
  fb('track', 'AddToCart', { content_ids: [p.handle], content_name: p.title, content_type: 'product', value: p.price * qty, currency: CURRENCY })
  ga('event', 'add_to_cart', { currency: CURRENCY, value: p.price * qty, items: gaItems([{ ...p, qty }]) })
}
export function trackInitiateCheckout(items, value) {
  fb('track', 'InitiateCheckout', { content_ids: items.map((i) => i.handle), content_type: 'product', num_items: items.reduce((n, i) => n + i.qty, 0), value, currency: CURRENCY })
  ga('event', 'begin_checkout', { currency: CURRENCY, value, items: gaItems(items) })
}
export function trackPurchase(order) {
  // eventID lets Meta de-duplicate if a server-side event is ever added later
  fb('track', 'Purchase', { content_ids: order.items.map((i) => i.handle), content_type: 'product', num_items: order.items.reduce((n, i) => n + i.qty, 0), value: order.total, currency: CURRENCY }, { eventID: order.orderId })
  ga('event', 'purchase', { transaction_id: order.orderId, currency: CURRENCY, value: order.total, shipping: order.shipping, items: gaItems(order.items) })
}
