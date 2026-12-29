import { currentHandle } from './renamedHandles'
// Two sources, merged and sorted newest first:
//  1. src/data/reviews.json: reviews imported from Judge.me (always available, even offline)
//  2. the Google Sheet "Reviews" tab (see apps-script/Code.gs): new reviews, only approved ones are returned
import imported from '../data/reviews.json'

const URL = import.meta.env.VITE_ORDERS_API_URL
export const reviewsEnabled = !!URL

const merge = (live) => {
  const seen = new Set()
  return [...live.map((r) => ({ ...r, productId: currentHandle(r.productId), product: String(r.product || '').replace('Croc Leather ', 'Croc ') })), ...imported].filter((r) => !seen.has(r.id) && seen.add(r.id)).sort((a, b) => String(b.date).localeCompare(String(a.date)))
}

/** The reviews shipped with the site: shown at once, while the Google Sheet ones load. */
export const savedReviews = merge([])

let cache = null
export function fetchReviews({ force = false } = {}) {
  if (cache && !force) return cache
  if (!URL) { cache = Promise.resolve(merge([])); return cache }
  cache = fetch(`${URL}?action=reviews`)
    .then((r) => r.json())
    .then((d) => merge(d.ok ? d.reviews : []))
    .catch(() => merge([]))
  return cache
}

export async function submitReview(review) {
  if (!URL) {
    await new Promise((r) => setTimeout(r, 600))
    console.info('[reviews] VITE_ORDERS_API_URL not set, review was NOT sent:', review)
    return { ok: true, simulated: true }
  }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'review', ...review }), signal: ctrl.signal })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || data.ok === false) throw new Error(data.error || 'Review could not be sent')
    return data
  } finally {
    clearTimeout(timer)
  }
}

// Reviews still waiting for the owner to match them to a delivered order. They stay in the normal review list,
// but are not picked out as customer photos. Remove an id from this list once the order is confirmed.
const UNCONFIRMED = ['jm-a0f68621', 'jm-3665d6b3', 'jm-674e1c62', 'jm-14424d60', 'jm-ed7dccaa']

/** Customer photos for the top of a product page: this product's own reviews only. */
export const customerPhotos = (list, max = 4) =>
  list.filter((r) => r.photos.length && !UNCONFIRMED.includes(r.id)).flatMap((r) => r.photos.map((src) => ({ src, name: r.name }))).slice(0, max)

export const average = (list) => (list.length ? list.reduce((n, r) => n + r.rating, 0) / list.length : 0)

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** "2026-09-18" -> "September 2026". Only the display is month + year; the stored date stays exact. */
export function monthYear(date) {
  const m = /^(\d{4})-(\d{2})/.exec(String(date || ''))
  return m ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : ''
}
