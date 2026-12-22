import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import ProductImage from '../components/ProductImage'
import ProductCard from '../components/ProductCard'
import ReviewForm from '../components/ReviewForm'
import ReviewList from '../components/ReviewList'
import { Stars } from '../components/Stars'
import { average, fetchReviews } from '../lib/reviews'
import { getProduct, related } from '../lib/products'
import { formatPrice, discountPercent } from '../lib/format'
import { useCart } from '../context/CartContext'
import { SHIPPING, STORE } from '../config'

export default function Product() {
  const { handle } = useParams()
  const product = getProduct(handle)
  const { add } = useCart()
  const nav = useNavigate()
  const [active, setActive] = useState(0)
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const [allReviews, setAllReviews] = useState([])
  useEffect(() => { fetchReviews().then(setAllReviews) }, [])

  useEffect(() => { setActive(0); setQty(1); setAdded(false) }, [handle])
  useEffect(() => { if (product) document.title = `${product.seoTitle || product.title} | ${STORE.name}` }, [product])

  if (!product) return <section className="container section"><h1>Product not found</h1><Link to="/shop" className="btn btn-plum">Back to shop</Link></section>

  const reviews = allReviews.filter((r) => r.productId === product.handle)
  const off = discountPercent(product.price, product.compareAtPrice)
  const addToCart = () => { add(product.handle, qty); setAdded(true) }
  const waText = encodeURIComponent(`Hi! I'd like to order: ${product.title} (${formatPrice(product.price)})`)

  return (
    <>
      <section className="container section pdp">
        <div className="gallery">
          <div className="gallery-main"><ProductImage product={product} index={active} eager /></div>
          {product.images.length > 1 && (
            <div className="thumbs">
              {product.images.map((im, i) => (
                <button key={im.src} className={i === active ? 'on' : ''} onClick={() => setActive(i)} aria-label={`Show photo ${i + 1}`}>
                  <img src={im.src} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pdp-info">
          {product.inStock ? <p className="stock ok">● In stock</p> : <p className="stock out">● Sold out</p>}
          <h1>{product.title}</h1>
          {reviews.length > 0 && (
            <a href="#reviews" className="rating-link"><Stars value={average(reviews)} /> <span>{reviews.length} review{reviews.length === 1 ? '' : 's'}</span></a>
          )}
          <p className="price big">
            <span>{formatPrice(product.price)}</span>
            {product.compareAtPrice && <s>{formatPrice(product.compareAtPrice)}</s>}
            {off > 0 && <span className="off">{off}% off</span>}
          </p>
          {product.colorName && <p className="muted">Colour: <strong>{product.colorName}</strong></p>}
          <div className="desc" dangerouslySetInnerHTML={{ __html: product.description }} />
          {product.material && <p className="pill">{product.material}</p>}

          <div className="buy">
            <div className="qty" aria-label="Quantity">
              <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease">−</button>
              <span>{qty}</span>
              <button onClick={() => setQty(qty + 1)} aria-label="Increase">+</button>
            </div>
            <button className="btn btn-ink grow" disabled={!product.inStock} onClick={addToCart}>
              {product.inStock ? 'Add to cart' : 'Sold out'}
            </button>
          </div>
          {added && (
            <p className="added">Added to cart. <Link to="/cart" className="link-arrow">View cart →</Link></p>
          )}
          <button className="btn btn-outline full" disabled={!product.inStock} onClick={() => { add(product.handle, qty); nav('/cart') }}>Buy it now</button>
          {STORE.whatsapp && (
            <a className="btn btn-outline full" href={`https://wa.me/${STORE.whatsapp}?text=${waText}`} target="_blank" rel="noreferrer">Order via WhatsApp</a>
          )}

          <ul className="trust">
            <li>Cash on Delivery available</li>
            <li>Bank transfer accepted</li>
            <li>7-day exchange on damaged items</li>
            <li>Flat {formatPrice(SHIPPING.flatRate)} shipping{SHIPPING.freeShippingThreshold ? `, free above ${formatPrice(SHIPPING.freeShippingThreshold)}` : ''}</li>
          </ul>
        </div>
      </section>

      <section className="container section" id="reviews">
        <h2 className="section-title left">Customer reviews</h2>
        <div className="reviews-layout">
          <div>
            {reviews.length > 0 && <p className="rating-summary"><Stars value={average(reviews)} /> <strong>{average(reviews).toFixed(1)}</strong> from {reviews.length} review{reviews.length === 1 ? '' : 's'}</p>}
            {reviews.length ? <ReviewList reviews={reviews} /> : <p className="muted">No reviews yet. Bought this bag? Be the first to share a photo.</p>}
          </div>
          <div className="box"><ReviewForm key={product.handle} product={product} /></div>
        </div>
      </section>

      <section className="container section">
        <h2 className="section-title left">You may also like</h2>
        <div className="grid">{related(product).map((p) => <ProductCard key={p.id} product={p} />)}</div>
      </section>
    </>
  )
}
