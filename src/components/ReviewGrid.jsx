import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Stars } from './Stars'
import Lightbox from './Lightbox'
import ProductShot from './ProductShot'
import { monthYear } from '../lib/reviews'
import { thumb } from '../lib/photos'

const PAGE = 9

/** Photo-first review cards in a responsive grid, with "show more". Same card look as the product page. */
export default function ReviewGrid({ reviews }) {
  const [shown, setShown] = useState(PAGE)
  const [open, setOpen] = useState(null)
  if (!reviews.length) return <p className="muted center">No reviews match this filter yet.</p>
  return (
    <>
      <ul className="rgrid">
        {reviews.slice(0, shown).map((r) => (
          <li key={r.id} className="rcard">
            {!r.photos[0] && <ProductShot handle={r.productId} className="rcard-shot" />}
            {r.photos[0] && (
              <button className="rcard-photo" onClick={() => setOpen(r.photos[0])} aria-label={`View ${r.name}'s photo larger`}>
                <img src={thumb(r.photos[0], 520)} alt={`Photo from ${r.name}'s review of ${r.product}`} loading="lazy" />
                {r.photos.length > 1 && <span className="rcard-more">+{r.photos.length - 1}</span>}
              </button>
            )}
            <div className="rcard-body">
              <Stars value={r.rating} />
              <p className="rcard-text full">{r.comment}</p>
              <p className="rcard-by"><strong>{r.name}</strong><span className="muted small">{monthYear(r.date)}</span></p>
              <p className="rcard-product small">{r.productId ? <Link to={`/products/${r.productId}`}>{r.product}</Link> : r.product}</p>
            </div>
          </li>
        ))}
      </ul>
      {shown < reviews.length && <p className="center"><button className="btn btn-outline" onClick={() => setShown(shown + PAGE)}>Show more reviews ({reviews.length - shown} left)</button></p>}
      {open && <Lightbox src={open} onClose={() => setOpen(null)} label="Customer photo" alt="Customer photo, enlarged" />}
    </>
  )
}
