import { useEffect, useState } from 'react'
import ReviewForm from '../components/ReviewForm'
import ReviewList from '../components/ReviewList'
import { Stars } from '../components/Stars'
import { average, fetchReviews } from '../lib/reviews'
import { thumb } from '../lib/photos'
import { useSeo } from '../lib/useSeo'
import { staticMeta } from '../lib/seo'

export default function Reviews() {
  const [reviews, setReviews] = useState(null)
  useSeo(staticMeta('reviews'))
  useEffect(() => { fetchReviews().then(setReviews) }, [])
  const list = reviews || []
  const withPhotos = list.filter((r) => r.photos.length)

  return (
    <section className="container section">
      <h1 className="page-title">Customer Reviews</h1>
      {list.length > 0 && (
        <p className="rating-summary"><Stars value={average(list)} /> <strong>{average(list).toFixed(1)}</strong> from {list.length} review{list.length === 1 ? '' : 's'}</p>
      )}

      {withPhotos.length > 0 && (
        <div className="photo-wall" aria-label="Photos from customers">
          {withPhotos.flatMap((r) => r.photos.map((u) => <img key={u} src={thumb(u, 400)} alt={`${r.name}'s ${r.product}`} loading="lazy" />)).slice(0, 12)}
        </div>
      )}

      <div className="reviews-layout">
        <div>
          {reviews === null ? <p className="muted">Loading reviews…</p> : list.length ? <ReviewList reviews={list} showProduct /> : <p className="muted">No reviews yet. Be the first to share your bag!</p>}
        </div>
        <div className="box"><ReviewForm /></div>
      </div>
    </section>
  )
}
