import { useEffect, useMemo, useState } from 'react'
import ReviewForm from '../components/ReviewForm'
import ReviewGrid from '../components/ReviewGrid'
import { Summary } from '../components/ReviewCarousel'
import { fetchReviews } from '../lib/reviews'
import { useSeo } from '../lib/useSeo'
import { staticMeta } from '../lib/seo'

export default function Reviews() {
  const [reviews, setReviews] = useState(null)
  const [product, setProduct] = useState('all')
  const [photosOnly, setPhotosOnly] = useState(false)
  useSeo(staticMeta('reviews'))
  useEffect(() => { fetchReviews().then(setReviews) }, [])
  const list = reviews || []

  const products = useMemo(() => {
    const m = new Map()
    list.forEach((r) => m.set(r.productId, { title: r.product, n: (m.get(r.productId)?.n || 0) + 1 }))
    return [...m.entries()].sort((a, b) => b[1].n - a[1].n)
  }, [list])
  const shown = list.filter((r) => (product === 'all' || r.productId === product) && (!photosOnly || r.photos.length))

  return (
    <>
      <section className="container section reviews-page">
        <h1 className="page-title center">Customer Reviews</h1>
        <p className="lead center">Real words and real photos from women across Pakistan who carry our bags every day.</p>
        {reviews === null ? <p className="muted center">Loading reviews…</p> : <Summary reviews={list} />}

        {list.length > 0 && (
          <div className="rfilters" role="group" aria-label="Filter reviews">
            <label className="visually-hidden" htmlFor="rf-product">Show reviews for</label>
            <select id="rf-product" value={product} onChange={(e) => setProduct(e.target.value)}>
              <option value="all">All bags ({list.length})</option>
              {products.map(([id, p]) => <option key={id} value={id}>{p.title} ({p.n})</option>)}
            </select>
            <button className={photosOnly ? 'chip on photo' : 'chip photo'} aria-pressed={photosOnly} onClick={() => setPhotosOnly(!photosOnly)}>📷 With photos</button>
            <span className="muted small" aria-live="polite">{shown.length} review{shown.length === 1 ? '' : 's'}</span>
          </div>
        )}
        {reviews !== null && <ReviewGrid key={product + photosOnly} reviews={shown} />}
      </section>

      <section className="container section" aria-label="Write a review">
        <div className="box review-box" id="write-review"><ReviewForm /></div>
      </section>
    </>
  )
}
