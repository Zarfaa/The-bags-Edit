import { useRef, useState } from 'react'
import ProductImage from './ProductImage'
import Lightbox from './Lightbox'

export default function ProductGallery({ product, badge }) {
  const [active, setActive] = useState(0)
  const [zoom, setZoom] = useState(false)
  const touch = useRef(null)
  const n = product.images.length
  const go = (d) => setActive((a) => (a + d + n) % n)
  const onTouchEnd = (e) => {
    if (touch.current == null) return
    const dx = e.changedTouches[0].clientX - touch.current
    touch.current = null
    if (Math.abs(dx) > 45 && n > 1) go(dx < 0 ? 1 : -1)
  }
  return (
    <div className="gallery">
      <div className="gallery-main" onTouchStart={(e) => { touch.current = e.touches[0].clientX }} onTouchEnd={onTouchEnd}>
        <ProductImage product={product} index={active} eager />
        {badge && <span className="gallery-badge">{badge}</span>}
        {n > 1 && (
          <>
            <button className="g-arrow prev" aria-label="Previous photo" onClick={() => go(-1)}>‹</button>
            <button className="g-arrow next" aria-label="Next photo" onClick={() => go(1)}>›</button>
          </>
        )}
        {n > 0 && (
          <button className="g-zoom" aria-label="Zoom photo" onClick={() => setZoom(true)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5M11 8v6M8 11h6" /></svg>
          </button>
        )}
      </div>
      {n > 1 && (
        <div className="thumbs">
          {product.images.map((im, i) => (
            <button key={im.src} className={i === active ? 'on' : ''} onClick={() => setActive(i)} aria-label={`Show photo ${i + 1}`}>
              <img src={im.src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
      {zoom && <Lightbox src={product.images[active].src} onClose={() => setZoom(false)} label="Product photo" alt={product.images[active].alt || product.title} />}
    </div>
  )
}
