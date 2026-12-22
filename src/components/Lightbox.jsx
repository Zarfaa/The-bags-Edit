import { useEffect } from 'react'
import { thumb } from '../lib/photos'

export default function Lightbox({ src, onClose, label = 'Photo', alt = 'Photo, enlarged' }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey) }
  }, [onClose])
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={label} onClick={onClose}>
      <button className="lightbox-close" aria-label="Close" onClick={onClose}>×</button>
      <img src={thumb(src, 1400)} alt={alt} onClick={(e) => e.stopPropagation()} />
    </div>
  )
}
