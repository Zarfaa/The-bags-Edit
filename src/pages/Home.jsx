import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchReviews, savedReviews } from '../lib/reviews'
import { thumb } from '../lib/photos'
import { TrustTiles } from '../components/Trust'
import ProductShot from '../components/ProductShot'
import { useSeo } from '../lib/useSeo'
import { homeMeta } from '../lib/seo'
import { SITE_URL } from '../lib/site'
import { formatPrice } from '../lib/format'
import ProductCard from '../components/ProductCard'
import VideoRow from '../components/VideoRow'
import { bestSellers, getProduct, inCollection, products } from '../lib/products'
import { COLLECTIONS, STORE } from '../config'

const REVIEWS = [
  { name: 'Sidra Naeem', city: 'Islamabad', product: 'Black Croc Bag', text: 'I loved the colour and the quality of the bag.' },
  { name: 'Wajeeha', city: 'Pakistan', product: 'Brown Aira Tote Bag', text: 'Received within 2 days as requested. Love the quality and detailing. Satisfied with my purchase!' },
  { name: 'Ayesha', city: 'Pakistan', product: 'Brown Aira Tote Bag', text: 'I love this bag. Product finishing is good, the stitching, the look wise. I would give them 10/10.' },
]

// The home page shows reviews written in English; every review, in any language, stays on the reviews page.
const ROMAN_URDU = /\b(bht|bohat|bahut|acha|achi|achha|hai|hain|mujhe|mera|meri|bilkul|jaisi|waisi|wesa|kya|nahi|aur|bhi|ka|ki|ko)\b/i

export default function Home() {
  useSeo(homeMeta(SITE_URL))
  const [live, setLive] = useState(savedReviews)
  useEffect(() => { fetchReviews().then(setLive) }, [])
  // three reviews for the home page: photo reviews first, one per product, comments long enough to say something
  const pickable = live.filter((r) => r.comment.length >= 40 && !ROMAN_URDU.test(r.comment))
  const byPhoto = [...pickable.filter((r) => r.photos.length), ...pickable.filter((r) => !r.photos.length)]
  const seenProducts = new Set()
  const shown = (byPhoto.length
    ? byPhoto.filter((r) => !seenProducts.has(r.productId) && seenProducts.add(r.productId)).slice(0, 3).map((r) => ({ key: r.id, name: r.name, city: '', product: r.product, text: r.comment, photo: r.photos[0], handle: r.productId, rating: r.rating }))
    : REVIEWS.map((r) => ({ key: r.name + r.text, ...r, rating: 5 })))
  const hero = getProduct('uni-to-outing-bundle') || products[0]
  const bundles = inCollection('bundles').filter((p) => p.images.length).slice(0, 3)
  const best = bestSellers().filter((p) => !p.collections.includes('bundles')).slice(0, 8)
  const cats = COLLECTIONS.filter((c) => c.word && c.handle !== 'bundles')

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1>Carry beautifully.<br />Stay organised.</h1>
            <p className="lead">Structured totes that hold a laptop and a full day, and compact crossbody bags for the hours after.</p>
            <div className="hero-actions">
              <Link to="/shop" className="btn btn-plum">Shop all bags</Link>
              <Link to="/collections/bundles" className="link-arrow">View the pairs</Link>
            </div>
          </div>
          <Link to={`/products/${hero.handle}`} className="hero-shot">
            <img src="/images/hero-uni-to-outing.webp" alt="Beige Windsor Tote beside the smaller Brown Nora Crossbody Bag, shown at their relative sizes" width="1500" height="960" fetchPriority="high" />
            <p><span>Windsor and Nora</span>, together for {formatPrice(hero.price)}</p>
          </Link>
        </div>
      </section>

      <section className="container home-trust"><TrustTiles /></section>

      {bundles.length > 0 && (
        <section className="section container">
          <h2 className="section-title">Bags that pair well</h2>
          <div className="grid bundle-row">{bundles.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}

      <section className="section container">
        <h2 className="section-title">Our best sellers</h2>
        <div className="grid">{best.map((p, i) => <ProductCard key={p.id} product={p} eager={i < 4} />)}</div>
        <p className="center"><Link to="/shop" className="btn btn-outline">View all bags</Link></p>
      </section>

      <section className="section container">
        <h2 className="section-title">Shop by category</h2>
        <div className="grid cats">
          {cats.map((c) => {
            const rep = inCollection(c.handle).find((p) => p.images.length)
            return (
              <Link key={c.handle} to={`/collections/${c.handle}`} className="cat">
                <div className="cat-media">
                  <img src={`/images/categories/${c.handle}.webp`} alt={rep ? rep.images[0].alt : c.title} loading="lazy" decoding="async" />
                </div>
                <span>{c.title}</span>
              </Link>
            )
          })}
        </div>
      </section>

      <VideoRow />

      <section className="section reviews">
        <div className="container">
          <h2 className="section-title plum">In our customers’ words</h2>
          <p className="center muted">Reviews and photos from across Pakistan</p>
          <div className="grid grid-3 review-grid">
            {shown.map((r) => (
              <figure key={r.key} className="review">
                {!r.photo && <ProductShot handle={r.handle} className="review-shot" />}
                {r.photo && <img className="review-photo" src={thumb(r.photo, 500)} alt={`Photo from ${r.name}`} loading="lazy" />}
                <div className="stars" aria-label={`${r.rating} out of 5 stars`}>{'★'.repeat(r.rating)}</div>
                <blockquote>“{r.text}”</blockquote>
                <figcaption><strong>{r.name}</strong><span>{[r.city, r.product].filter(Boolean).join(', ')}</span></figcaption>
              </figure>
            ))}
          </div>
          <p className="center"><Link to="/reviews" className="btn btn-light">Read all reviews</Link></p>
        </div>
      </section>

      <section className="follow">
        <h2>Follow {STORE.name}</h2>
        <p>See new arrivals and customer photos on Instagram.</p>
        <div className="follow-links">
          <a href={STORE.instagram} target="_blank" rel="noreferrer" className="btn btn-light">Instagram {STORE.instagramHandle}</a>
          {STORE.facebook && <a href={STORE.facebook} target="_blank" rel="noreferrer" className="btn btn-ghost">Facebook</a>}
        </div>
      </section>
    </>
  )
}
