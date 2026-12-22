import { useEffect, useState } from 'react'
import { Stars } from './Stars'
import { thumb } from '../lib/photos'

function Lightbox({ src, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey) }
  }, [onClose])
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="Customer photo" onClick={onClose}>
      <button className="lightbox-close" aria-label="Close" onClick={onClose}>×</button>
      <img src={thumb(src, 1400)} alt="Customer photo, enlarged" onClick={(e) => e.stopPropagation()} />
    </div>
  )
}

export default function ReviewList({ reviews, showProduct = false }) {
  const [open, setOpen] = useState(null)
  if (!reviews.length) return null
  return (
    <>
      <ul className="reviews-list">
        {reviews.map((r) => (
          <li key={r.id} className="rv">
            <div className="rv-head">
              <Stars value={r.rating} />
              <strong>{r.name}</strong>
              <span className="verified">Customer review</span>
              <span className="muted small">{r.date}</span>
            </div>
            {showProduct && <p className="muted small">on {r.product}</p>}
            <p>{r.comment}</p>
            {r.photos.length > 0 && (
              <div className="rv-photos">
                {r.photos.map((u) => (
                  <button key={u} onClick={() => setOpen(u)} aria-label="View customer photo larger"><img src={thumb(u, 300)} alt={`Photo from ${r.name}'s review of ${r.product}`} loading="lazy" /></button>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
      {open && <Lightbox src={open} onClose={() => setOpen(null)} />}
    </>
  )
}
