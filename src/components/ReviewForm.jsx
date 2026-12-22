import { useRef, useState } from 'react'
import { StarInput } from './Stars'
import { MAX_PHOTOS, compressImage, photosEnabled, uploadPhoto } from '../lib/photos'
import { submitReview } from '../lib/reviews'
import { products } from '../lib/products'

// `product` fixes the product (product page); without it the customer picks one (Reviews page).
export default function ReviewForm({ product }) {
  const [productId, setProductId] = useState(product?.handle || '')
  const [name, setName] = useState('')
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [hp, setHp] = useState('')
  const [photos, setPhotos] = useState([]) // { id, blob, preview }
  const [errors, setErrors] = useState({})
  const [photoError, setPhotoError] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('') // '' | 'uploading' | 'sending'
  const [done, setDone] = useState(false)
  const [failed, setFailed] = useState('')
  const fileRef = useRef(null)

  const onFiles = async (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    setPhotoError('')
    for (const file of files.slice(0, MAX_PHOTOS - photos.length)) {
      try {
        const blob = await compressImage(file)
        setPhotos((cur) => (cur.length >= MAX_PHOTOS ? cur : [...cur, { id: crypto.randomUUID(), blob, preview: URL.createObjectURL(blob) }]))
      } catch (err) {
        setPhotoError(err.message)
      }
    }
    if (files.length > MAX_PHOTOS - photos.length) setPhotoError(`You can add up to ${MAX_PHOTOS} photos.`)
  }
  const removePhoto = (id) => setPhotos((cur) => cur.filter((p) => { if (p.id === id) URL.revokeObjectURL(p.preview); return p.id !== id }))

  const onSubmit = async (e) => {
    e.preventDefault()
    if (busy) return
    const errs = {}
    if (!productId) errs.product = 'Please choose the bag you are reviewing.'
    if (name.trim().length < 2) errs.name = 'Please enter your name.'
    if (!rating) errs.rating = 'Please choose a star rating.'
    if (comment.trim().length < 10) errs.comment = 'Please write at least a sentence about the bag.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    if (hp) return // honeypot
    const chosen = products.find((p) => p.handle === productId)
    setBusy(true); setFailed('')
    try {
      let urls = []
      if (photos.length) {
        setStatus('uploading')
        urls = await Promise.all(photos.map((p) => uploadPhoto(p.blob)))
      }
      setStatus('sending')
      await submitReview({ productId, productTitle: chosen.title, name: name.trim(), rating, comment: comment.trim(), photos: urls, website: hp })
      photos.forEach((p) => URL.revokeObjectURL(p.preview))
      setDone(true)
    } catch (err) {
      setFailed(`${err.message || 'Something went wrong'}. Please try again.`)
    } finally {
      setBusy(false); setStatus('')
    }
  }

  if (done)
    return (
      <div className="box review-thanks" role="status">
        <h3>Thank you for your review!</h3>
        <p>We read every review. Yours will appear on the site once we have approved it.</p>
      </div>
    )

  return (
    <form className="review-form" onSubmit={onSubmit} noValidate>
      <h3>Write a review</h3>
      {!product && (
        <div className="field">
          <label htmlFor="rv-product">Which bag did you buy?</label>
          <select id="rv-product" value={productId} onChange={(e) => setProductId(e.target.value)} aria-invalid={!!errors.product}>
            <option value="">Choose a product…</option>
            {products.map((p) => <option key={p.handle} value={p.handle}>{p.title}</option>)}
          </select>
          {errors.product && <p className="err" role="alert">{errors.product}</p>}
        </div>
      )}
      <div className="field">
        <label id="rv-rating-label">Your rating</label>
        <StarInput value={rating} onChange={setRating} id="rv-rating" />
        {errors.rating && <p className="err" role="alert">{errors.rating}</p>}
      </div>
      <div className="field">
        <label htmlFor="rv-name">Your name</label>
        <input id="rv-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-invalid={!!errors.name} />
        <p className="hint">Shown publicly as first name and last initial, e.g. “Ayesha K.”</p>
        {errors.name && <p className="err" role="alert">{errors.name}</p>}
      </div>
      <div className="field">
        <label htmlFor="rv-comment">Your review</label>
        <textarea id="rv-comment" rows="4" maxLength="1000" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="How is the quality, size and finish? Would you recommend it?" aria-invalid={!!errors.comment} />
        {errors.comment && <p className="err" role="alert">{errors.comment}</p>}
      </div>

      {photosEnabled && (
        <div className="field">
          <label>Add photos of your bag (optional, up to {MAX_PHOTOS})</label>
          <div className="photo-row">
            {photos.map((p) => (
              <div key={p.id} className="photo-thumb">
                <img src={p.preview} alt="Selected photo preview" />
                <button type="button" aria-label="Remove photo" onClick={() => removePhoto(p.id)}>×</button>
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <button type="button" className="photo-add" onClick={() => fileRef.current?.click()}>+<span>Add photo</span></button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={onFiles} />
          {photoError && <p className="err" role="alert">{photoError}</p>}
        </div>
      )}

      <div className="hp" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} /></label></div>
      {failed && <p className="err banner" role="alert">{failed}</p>}
      <button className="btn btn-plum" type="submit" disabled={busy}>
        {status === 'uploading' ? 'Uploading photos…' : status === 'sending' ? 'Sending…' : 'Submit review'}
      </button>
    </form>
  )
}
