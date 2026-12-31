import { useEffect, useState } from 'react'
import { Link, Navigate, useParams, useNavigate } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import ReviewForm from '../components/ReviewForm'
import ReviewCarousel from '../components/ReviewCarousel'
import ProductGallery from '../components/ProductGallery'
import Accordion from '../components/Accordion'
import PairPicker from '../components/PairPicker'
import { DeliverySteps, TrustTiles } from '../components/Trust'
import VideoRow from '../components/VideoRow'
import { BUNDLE_DISCOUNT } from '../config'
import { bundleSaving } from '../lib/bundles'
import { kindOf, bundleDiscount, pairItems, offerOn } from '../lib/discount'
import { sizeRows, benefitsFor, careFor, categoryLabel, faqsFor, intro, tagsFor } from '../lib/productContent'
import { Stars } from '../components/Stars'
import { average, customerPhotos, fetchReviews, savedReviews } from '../lib/reviews'
import { getProduct, related, products } from '../lib/products'
import { RENAMED_HANDLES, RETIRED } from '../lib/renamedHandles'
import { thumb } from '../lib/photos'
import { formatPrice, discountPercent } from '../lib/format'
import { useCart } from '../context/CartContext'
import { useSeo } from '../lib/useSeo'
import { noindexMeta, productMeta, withReviewSchema } from '../lib/seo'
import { SITE_URL } from '../lib/site'
import { trackAddToCart, trackViewContent } from '../lib/analytics'
import { DELIVERY, SHIPPING, STORE, OFFER, MIN_ORDER, PROMO, LAST_PIECES, maxQty } from '../config'

export default function Product() {
  const { handle } = useParams()
  const product = getProduct(handle)
  const { add } = useCart()
  const nav = useNavigate()
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const [toggled, setToggled] = useState({}) // boxes the shopper has clicked in Complete the look
  const [allReviews, setAllReviews] = useState(savedReviews)
  useEffect(() => { fetchReviews().then(setAllReviews) }, [])

  useEffect(() => { setQty(1); setAdded(false); setToggled({}) }, [handle])
  const baseMeta = product ? productMeta(product, SITE_URL) : noindexMeta('Product not found')
  const reviewsForSeo = allReviews.filter((r) => product && r.productId === product.handle)
  useSeo(product ? withReviewSchema(baseMeta, reviewsForSeo) : baseMeta)
  useEffect(() => { if (product) trackViewContent(product) }, [handle]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!product && RETIRED[handle]) return <Navigate to={RETIRED[handle]} replace />
  if (!product && RENAMED_HANDLES[handle]) return <Navigate to={`/products/${RENAMED_HANDLES[handle]}`} replace />
  if (!product) return <section className="container section"><h1>Product not found</h1><Link to="/shop" className="btn btn-plum">Back to shop</Link></section>

  const reviews = allReviews.filter((r) => r.productId === product.handle)
  const photos = customerPhotos(reviews)
  const bundle = bundleSaving(product)
  const was = bundle ? (bundle.save > 0 ? bundle.separate : null) : product.compareAtPrice
  const off = discountPercent(product.price, was)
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

  const save = was ? was - product.price : 0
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
            ) : <a href="#write-review" className="muted small">Be the first to review</a>}
            {product.inStock ? <span className="stock ok">In stock</span> : <span className="stock out">Sold out</span>}
          </p>
          <p className="price big">
            <span>{formatPrice(product.price)}</span>
            {was && <s>{formatPrice(was)}</s>}
          </p>
          {save > 0 && <p className="save">You save {formatPrice(save)}{bundle ? ' vs buying separately' : ''}</p>}
          {product.promo && <p className="offer-note"><strong>{PROMO.name}:</strong> {formatPrice(product.price)}{product.promoFreeDelivery && ' with free delivery'}. Ends {PROMO.endsLabel}.</p>}
          {LAST_PIECES.includes(product.handle) && product.inStock && <p className="offer-note"><strong>Last pieces.</strong> We are not restocking this bag. One per order, and an exchange can only be for a different bag.</p>}
          {offerOn() && kindOf(product) === 'bag' && <p className="offer-note"><strong>{OFFER.name}:</strong> buy 2 or more bags, get {OFFER.two}% off{OFFER.three > OFFER.two && `. Buy 3, get ${OFFER.three}% off`}. Ends {OFFER.endsLabel}.</p>}
          {MIN_ORDER && product.price < MIN_ORDER && <p className="min-order">Minimum order is {formatPrice(MIN_ORDER)}. Pair this with another item to check out.</p>}
          {product.colorName && <p className="muted colour">Colour: <strong>{product.colorName}</strong></p>}
          <div className="buy">
            <div className="qty" aria-label="Quantity">
              <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease">−</button>
              <span>{qty}</span>
              <button onClick={() => setQty(Math.min(maxQty(product.handle), qty + 1))} aria-label="Increase">+</button>
            </div>
            <button className="btn btn-plum grow" disabled={!product.inStock || nothing} onClick={addToCart}>
              {!product.inStock ? 'Sold out' : nothing ? 'Select an item' : `${lines.length > 1 ? `Add ${lines.length} items` : 'Add to cart'} · ${formatPrice(total)}`}
            </button>
          </div>
          <p className="cod-note"><strong>Cash on Delivery.</strong> Open your parcel before you pay.</p>
          {added && (
            <p className="added">Added to cart. <Link to="/cart" className="link-arrow">View cart</Link></p>
          )}
          <button className="btn btn-outline full" disabled={!product.inStock || nothing} onClick={() => { addSelected(); nav('/cart') }}>Buy it now</button>
          {STORE.whatsapp && (
            <a className="btn btn-outline full" href={`https://wa.me/${STORE.whatsapp}?text=${waText}`} target="_blank" rel="noreferrer">Order via WhatsApp</a>
          )}
          {STORE.whatsapp && <p className="wa-help">Need advice before you order? We are happy to help on WhatsApp.</p>}
          {BUNDLE_DISCOUNT.percent > 0 && kindOf(product) === 'accessory' && <p className="deal-hint">Add any bag to your cart and this accessory is <strong>{BUNDLE_DISCOUNT.percent}% off</strong>. <Link to="/shop" className="link-arrow">Browse bags</Link></p>}
          <TrustTiles />
          {product.inStock && <DeliverySteps />}
          {photos.length > 1 && (
            <a href="#reviews" className="buyer-photos">
              <span>Photos from our customers</span>
              <span className="buyer-row">{photos.map((p) => <img key={p.src} src={thumb(p.src, 200)} alt={`Photo from ${p.name}`} loading="lazy" />)}</span>
            </a>
          )}
          <p className="intro">{intro(product)}</p>
          <ul className="benefits">
            {benefitsFor(product).map((b) => <li key={b}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="m8 12.5 2.8 2.8L16 9.5" /></svg><span>{b}</span></li>)}
          </ul>

          {extras.length > 0 && <PairPicker product={product} qty={qty} items={extras} isOn={isOn} toggle={toggle} dealOn={bagOn} />}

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
                <li>Open your parcel and check it before you pay on Cash on Delivery.</li>
                <li>Cash on Delivery on all orders, or bank transfer (we ship once payment is confirmed).</li>
                <li>Orders are processed in {DELIVERY.processingDays} business days, then delivered across Pakistan {DELIVERY.transitDays} business days after dispatch.</li>
                <li>{product.promoFreeDelivery ? `Free delivery on this bag until ${PROMO.endsLabel}. Other orders: flat` : 'Flat'} {formatPrice(SHIPPING.flatRate)} shipping{SHIPPING.freeShippingThreshold ? `, free on orders above ${formatPrice(SHIPPING.freeShippingThreshold)}` : ''}.</li>
              </ul>
              <p><Link to="/policies/shipping" className="link-arrow">Read the full shipping policy</Link></p>
            </Accordion>
            <Accordion title="Returns & Exchange">
              <p>Exchange within 7 days of delivery, unused and in original packaging. Damaged, wrong or missing items are replaced or given as a voucher. If you changed your mind, you pay the courier charges. No cash refunds.</p>
              <p><Link to="/policies/returns" className="link-arrow">Read the full policy</Link></p>
            </Accordion>
            <Accordion title="FAQs">
              <dl className="faq">{faqsFor(product).map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl>
            </Accordion>
          </div>
        </div>
      </section>

      <section className="container section" id="reviews">
        <h2 className="section-title">Customer reviews</h2>
        <ReviewCarousel reviews={reviews} />
      </section>

      <VideoRow />

      <section className="container section">
        <h2 className="section-title">You may also like</h2>
        <div className="grid">{related(product).map((p) => <ProductCard key={p.id} product={p} />)}</div>
      </section>

      {STORE.whatsapp && (
        <section className="help-band" aria-labelledby="help-title">
          <div className="container">
            <h2 id="help-title">Not sure which bag is right for you?</h2>
            <p>Tell us what you carry each day and we will recommend one on WhatsApp.</p>
            <a className="btn btn-light" href={`https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent('Hi! Can you help me choose a bag?')}`} target="_blank" rel="noreferrer">Chat with us</a>
          </div>
        </section>
      )}

      <section className="container section" aria-label="Write a review">
        <div className="box review-box" id="write-review"><ReviewForm key={product.handle} product={product} /></div>
      </section>

      {product.inStock && (
        <div className="sticky-buy show">
          <div className="sticky-buy-info"><strong>{formatPrice(total)}</strong><span>{lines.length > 1 ? `${lines.length} items` : product.title}</span></div>
          <button className="btn btn-ink" disabled={nothing} onClick={addToCart}>Add to cart</button>
        </div>
      )}
      {product.inStock && <div className="sticky-spacer" />}
    </>
  )
}
