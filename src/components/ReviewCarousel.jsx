import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Stars } from './Stars'
import Lightbox from './Lightbox'
import ProductShot from './ProductShot'
import { average, monthYear } from '../lib/reviews'
import { thumb } from '../lib/photos'

export function Summary({ reviews }) {
  const avg = average(reviews)
  const counts = [5, 4, 3, 2, 1].map((s) => reviews.filter((r) => r.rating === s).length)
  return (
    <div className="rsum">
      <div className="rsum-score"><strong>{avg.toFixed(1)}</strong><Stars value={avg} /><span className="muted small">Based on {reviews.length} review{reviews.length === 1 ? '' : 's'}</span></div>
      <ul className="rsum-bars" aria-label="Rating breakdown">
        {counts.map((c, i) => (
          <li key={i}><span>{5 - i}★</span><div className="bar"><i style={{ width: `${(c / reviews.length) * 100}%` }} /></div><span className="muted small">{c}</span></li>
        ))}
      </ul>
      <a className="btn btn-plum" href="#write-review">Write a review</a>
    </div>
  )
}

export default function ReviewCarousel({ reviews }) {
  const track = useRef(null)
  const [open, setOpen] = useState(null)
  const scroll = (d) => track.current?.scrollBy({ left: d * (track.current.clientWidth * 0.8), behavior: 'smooth' })
  if (!reviews.length) {
    return (
      <div className="rsum rsum-empty">
        <p className="muted">No reviews yet. Bought this bag? Be the first to share a photo.</p>
        <a className="btn btn-plum" href="#write-review">Write a review</a>
      </div>
    )
  }
  return (
    <>
      <Summary reviews={reviews} />
      <div className="rcar">
        <button className="rcar-arrow prev" aria-label="Previous reviews" onClick={() => scroll(-1)}>‹</button>
        <ul className="rcar-track" ref={track}>
          {reviews.map((r) => (
            <li key={r.id} className="rcard">
              {!r.photos[0] && <ProductShot handle={r.productId} className="rcard-shot" />}
              {r.photos[0] && <button className="rcard-photo" onClick={() => setOpen(r.photos[0])} aria-label="View customer photo larger"><img src={thumb(r.photos[0], 520)} alt={`Photo from ${r.name}'s review of ${r.product}`} loading="lazy" /></button>}
              <div className="rcard-body">
                <Stars value={r.rating} />
                <p className="rcard-text">{r.comment}</p>
                <p className="rcard-by"><strong>{r.name}</strong><span className="muted small">{monthYear(r.date)}</span></p>
              </div>
            </li>
          ))}
        </ul>
        <button className="rcar-arrow next" aria-label="Next reviews" onClick={() => scroll(1)}>›</button>
      </div>
      <p className="center"><Link to="/reviews" className="btn btn-outline">Read all reviews</Link></p>
      {open && <Lightbox src={open} onClose={() => setOpen(null)} label="Customer photo" alt="Customer photo, enlarged" />}
    </>
  )
}
