import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams, useNavigate } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import ReviewForm from '../components/ReviewForm'
import ReviewCarousel from '../components/ReviewCarousel'
import ProductGallery from '../components/ProductGallery'
import Accordion from '../components/Accordion'
import PairPicker from '../components/PairPicker'
import { BUNDLE_DISCOUNT } from '../config'
import { kindOf, bundleDiscount, pairItems, offerOn } from '../lib/discount'
import { sizeRows, benefitsFor, careFor, categoryLabel, deliveryWindow, faqsFor, intro, tagsFor } from '../lib/productContent'
import { Stars } from '../components/Stars'
import { average, fetchReviews } from '../lib/reviews'
import { getProduct, related, products } from '../lib/products'
import { RENAMED_HANDLES } from '../lib/renamedHandles'
import { formatPrice, discountPercent } from '../lib/format'
import { useCart } from '../context/CartContext'
import { useSeo } from '../lib/useSeo'
import { noindexMeta, productMeta, withReviewSchema } from '../lib/seo'
import { SITE_URL } from '../lib/site'
import { trackAddToCart, trackViewContent } from '../lib/analytics'
import { DELIVERY, SHIPPING, STORE, OFFER, MIN_ORDER } from '../config'

export default function Product() {
  const { handle } = useParams()
  const product = getProduct(handle)
  const { add } = useCart()
  const nav = useNavigate()
  const [eta, setEta] = useState('')
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const [toggled, setToggled] = useState({}) // boxes the shopper has clicked in Complete the look
  const [allReviews, setAllReviews] = useState([])
  const buyRef = useRef(null)
  const [barOn, setBarOn] = useState(false)
  useEffect(() => { fetchReviews().then(setAllReviews) }, [])

  useEffect(() => { setQty(1); setAdded(false); setToggled({}); setEta(deliveryWindow()) }, [handle])
  // phone only: show a sticky "Add to cart" bar once the main buttons have scrolled out of view
  useEffect(() => {
    let raf = 0
    const check = () => { raf = 0; const el = buyRef.current; if (el) setBarOn(el.getBoundingClientRect().bottom < 0) }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check) }
    check()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); if (raf) cancelAnimationFrame(raf) }
  }, [handle, product])
  const baseMeta = product ? productMeta(product, SITE_URL) : noindexMeta('Product not found')
  const reviewsForSeo = allReviews.filter((r) => product && r.productId === product.handle)
  useSeo(product ? withReviewSchema(baseMeta, reviewsForSeo) : baseMeta)
  useEffect(() => { if (product) trackViewContent(product) }, [handle]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!product && RENAMED_HANDLES[handle]) return <Navigate to={`/products/${RENAMED_HANDLES[handle]}`} replace />
  if (!product) return <section className="container section"><h1>Product not found</h1><Link to="/shop" className="btn btn-plum">Back to shop</Link></section>

  const reviews = allReviews.filter((r) => r.productId === product.handle)
  const off = discountPercent(product.price, product.compareAtPrice)
  const extras = pairItems(product, products)
  // the bag starts ticked, accessories start unticked
  const isOn = (h) => (h === '__self' ? !toggled[h] : !!toggled[h])
  const toggle = (h) => setToggled((t) => ({ ...t, [h]: !t[h] }))
  const bagOn = extras.length === 0 || isOn('__self')
  const chosen = extras.filter((x) => isOn(x.handle))
  const lines = [...(bagOn ? [{ kind: kindOf(product), price: product.price, qty }] : []), ...chosen.map((x) => ({ kind: 'accessory', price: x.price, qty: 1 }))]
  const dealOff = bundleDiscount(lines)
  const total = lines.reduce((n, l) => n + l.price * l.qty, 0) - dealOff
  const nothing = lines.length === 0
  const addSelected = () => {
    if (bagOn) { add(product.handle, qty); trackAddToCart(product, qty) }
    chosen.forEach((x) => { add(x.handle, 1); trackAddToCart(x, 1) })
  }
  const addToCart = () => { addSelected(); setAdded(true) }
  const waText = encodeURIComponent(`Hi! I'd like to order: ${product.title} (${formatPrice(product.price)})`)

  const save = product.compareAtPrice ? product.compareAtPrice - product.price : 0
  const careTips = careFor(product)

  return (
    <>
      <section className="container section pdp">
        <ProductGallery key={product.handle} product={product} badge={off > 0 ? `${off}% off` : categoryLabel(product)} />

        <div className="pdp-info">
          <ul className="tag-pills" aria-label="Product highlights">
            {tagsFor(product).map((t, i) => <li key={t} className={`tag tag-${i % 3}`}>{t}</li>)}
          </ul>
          <h1>{product.title}</h1>
          <p className="rating-row">
            {reviews.length > 0 ? (
              <a href="#reviews" className="rating-link"><Stars value={average(reviews)} /> <strong>{average(reviews).toFixed(1)}</strong> <span>| {reviews.length} review{reviews.length === 1 ? '' : 's'}</span></a>
            ) : <span className="muted small">New arrival</span>}
            {product.inStock ? <span className="stock ok">● In stock</span> : <span className="stock out">● Sold out</span>}
          </p>
          <p className="price big">
            <span>{formatPrice(product.price)}</span>
            {product.compareAtPrice && <s>{formatPrice(product.compareAtPrice)}</s>}
            {off > 0 && <span className="off">{off}% off</span>}
          </p>
          {save > 0 && <p className="save">You save {formatPrice(save)}</p>}
          {offerOn() && kindOf(product) === 'bag' && <p className="offer-note"><strong>{OFFER.name}:</strong> buy 2 bags, get {OFFER.two}% off. Buy 3, get {OFFER.three}% off. Ends {OFFER.endsLabel}.</p>}
          {MIN_ORDER && product.price < MIN_ORDER && <p className="min-order">Minimum order is {formatPrice(MIN_ORDER)}. Pair this with another item to check out.</p>}
          {product.colorName && <p className="muted colour">Colour: <strong>{product.colorName}</strong></p>}
          <p className="intro">{intro(product)}</p>
          <ul className="benefits">
            {benefitsFor(product).map((b) => <li key={b}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="m8 12.5 2.8 2.8L16 9.5" /></svg><span>{b}</span></li>)}
          </ul>

          {extras.length > 0 && <PairPicker product={product} qty={qty} items={extras} isOn={isOn} toggle={toggle} dealOn={bagOn} />}
          <div className="buy" ref={buyRef}>
            <div className="qty" aria-label="Quantity">
              <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease">−</button>
              <span>{qty}</span>
              <button onClick={() => setQty(qty + 1)} aria-label="Increase">+</button>
            </div>
            <button className="btn btn-plum grow" disabled={!product.inStock || nothing} onClick={addToCart}>
              {!product.inStock ? 'Sold out' : nothing ? 'Select an item' : `${lines.length > 1 ? `Add ${lines.length} items` : 'Add to cart'} · ${formatPrice(total)}`}
            </button>
          </div>
          {added && (
            <p className="added">Added to cart. <Link to="/cart" className="link-arrow">View cart →</Link></p>
          )}
          <button className="btn btn-outline full" disabled={!product.inStock || nothing} onClick={() => { addSelected(); nav('/cart') }}>Buy it now</button>
          {STORE.whatsapp && (
            <a className="btn btn-outline full" href={`https://wa.me/${STORE.whatsapp}?text=${waText}`} target="_blank" rel="noreferrer">Order via WhatsApp</a>
          )}
          {BUNDLE_DISCOUNT.percent > 0 && kindOf(product) === 'accessory' && <p className="deal-hint">🎁 Add any bag to your cart and this accessory is <strong>{BUNDLE_DISCOUNT.percent}% off</strong>. <Link to="/shop" className="link-arrow">Browse bags →</Link></p>}
          {eta && <p className="eta">Estimated delivery: <strong>{eta}</strong></p>}
          <ul className="trust-icons">
            <li><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" /><circle cx="7" cy="17.5" r="1.5" /><circle cx="17" cy="17.5" r="1.5" /></svg><span><strong>{SHIPPING.freeShippingThreshold ? `Free above ${formatPrice(SHIPPING.freeShippingThreshold)}` : 'Fast delivery'}</strong>Flat {formatPrice(SHIPPING.flatRate)} otherwise</span></li>
            <li><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></svg><span><strong>Cash on Delivery</strong>Pay when it arrives</span></li>
            <li><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2M20 4v5h-5M4 20v-5h5" /></svg><span><strong>Exchange</strong>Damaged, wrong or missing only</span></li>
          </ul>

          <div className="accs">
            {sizeRows(product).length > 0 && (
              <Accordion title="Size & Fit" open>
                <table className="size-table"><tbody>{sizeRows(product).map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody></table>
              </Accordion>
            )}
            <Accordion title="Details & Features" open={sizeRows(product).length === 0}>
              <div className="desc" dangerouslySetInnerHTML={{ __html: product.description.replace(/<p>(\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, '').trim() }} />
              {product.material && <p className="pill">{product.material}</p>}
            </Accordion>
            <Accordion title="Care Guide"><ul className="plain-list">{careTips.map((t) => <li key={t}>{t}</li>)}</ul></Accordion>
            <Accordion title="Delivery & Payment">
              <ul className="plain-list">
                <li>Cash on Delivery on all orders, or bank transfer (we ship once payment is confirmed).</li>
                <li>Orders are processed in {DELIVERY.processingDays} business days, then delivered in {DELIVERY.transitDays} business days across Pakistan.</li>
                <li>Flat {formatPrice(SHIPPING.flatRate)} shipping{SHIPPING.freeShippingThreshold ? `, free on orders above ${formatPrice(SHIPPING.freeShippingThreshold)}` : ''}.</li>
              </ul>
              <p><Link to="/policies/shipping" className="link-arrow">Read the full shipping policy →</Link></p>
            </Accordion>
            <Accordion title="Returns & Exchange">
              <p>Returns and exchanges are only possible if your product arrives damaged, something is missing, or we sent the wrong product. No returns or exchanges if you simply do not like it or its quality. Send us photos on WhatsApp or email within 7 days, and choose the same product or a voucher of the same price.</p>
              <p><Link to="/policies/returns" className="link-arrow">Read the full policy →</Link></p>
            </Accordion>
            <Accordion title="FAQs">
              <dl className="faq">{faqsFor(product).map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl>
            </Accordion>
          </div>
        </div>
      </section>

      <section className="container section" id="reviews">
        <h2 className="section-title">See what people are saying</h2>
        <ReviewCarousel reviews={reviews} />
      </section>

      <section className="container section">
        <h2 className="section-title">You may also like</h2>
        <div className="grid">{related(product).map((p) => <ProductCard key={p.id} product={p} />)}</div>
      </section>

      {STORE.whatsapp && (
        <section className="help-band" aria-labelledby="help-title">
          <div className="container">
            <h2 id="help-title">Not sure which bag is right for you?</h2>
            <p>Tell us what you carry every day and we will help you choose, on WhatsApp.</p>
            <a className="btn btn-light" href={`https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent('Hi! Can you help me choose a bag?')}`} target="_blank" rel="noreferrer">Chat with us</a>
          </div>
        </section>
      )}

      <section className="container section" aria-label="Write a review">
        <div className="box review-box" id="write-review"><ReviewForm key={product.handle} product={product} /></div>
      </section>

      {product.inStock && (
        <div className={`sticky-buy ${barOn ? 'show' : ''}`} aria-hidden={!barOn}>
          <div className="sticky-buy-info"><strong>{formatPrice(total)}</strong><span>{lines.length > 1 ? `${lines.length} items` : product.title}</span></div>
          <button className="btn btn-ink" tabIndex={barOn ? 0 : -1} disabled={nothing} onClick={addToCart}>Add to cart</button>
        </div>
      )}
      {product.inStock && <div className="sticky-spacer" />}
    </>
  )
}
