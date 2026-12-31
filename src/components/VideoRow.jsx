import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { VIDEOS } from '../data/videos'
import { getProduct } from '../lib/products'

/** Influencer videos in a swipeable row. Nothing downloads until a video is tapped, and only one plays at a time. */
export default function VideoRow({ title = 'They all love The Bags Edit' }) {
  const [playing, setPlaying] = useState(null)
  const refs = useRef({})

  const toggle = (handle) => {
    const video = refs.current[handle]
    if (!video) return
    if (!video.paused) { video.pause(); return }
    Object.values(refs.current).forEach((v) => { if (v && v !== video) v.pause() })
    video.play().catch(() => setPlaying(null))
  }

  return (
    <section className="container section" aria-label="Videos of our bags">
      <h2 className="section-title">{title}</h2>
      <ul className="vrow">
        {VIDEOS.map(({ handle, src, poster }) => {
          const product = getProduct(handle)
          const name = product?.title || 'our bag'
          const on = playing === handle
          return (
            <li key={handle} className="vcard">
              <div className="vcard-media">
                <video
                  ref={(el) => { refs.current[handle] = el }}
                  src={src} poster={poster} preload="none" loop playsInline
                  onPlay={() => setPlaying(handle)}
                  onPause={() => setPlaying((p) => (p === handle ? null : p))}
                />
                <button className={`vcard-play${on ? ' on' : ''}`} onClick={() => toggle(handle)} aria-label={`${on ? 'Pause' : 'Play'} video of ${name}`}>
                  <span aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z" /></svg></span>
                </button>
              </div>
              {product && <Link to={`/products/${handle}`}>{name}</Link>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
