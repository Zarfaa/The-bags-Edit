// Copies review photos that are still hosted by Judge.me into public/images/reviews/ and rewrites
// src/data/reviews.json to use the local files, so the site keeps working if Judge.me is cancelled.
// Usage: npm run review-photos   (needs network access to review-images.judgeme.com)
import fs from 'node:fs'
import path from 'node:path'

const FILE = 'src/data/reviews.json'
const reviews = JSON.parse(fs.readFileSync(FILE, 'utf8'))
let ok = 0, failed = 0

for (const r of reviews) {
  const next = []
  for (let i = 0; i < r.photos.length; i++) {
    const p = r.photos[i]
    const url = typeof p === 'string' ? p : p.original
    if (!url || !url.startsWith('http')) { next.push(url); continue }
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const type = res.headers.get('content-type') || ''
      const ext = type.includes('png') ? '.png' : type.includes('webp') ? '.webp' : '.jpg'
      const rel = `/images/reviews/${r.id}-${i + 1}${ext}`
      fs.mkdirSync('public/images/reviews', { recursive: true })
      fs.writeFileSync(path.join('public', rel), Buffer.from(await res.arrayBuffer()))
      next.push(rel); ok++
    } catch (e) {
      failed++; next.push(url); console.error(`FAILED ${r.id} #${i + 1}: ${e.message}`)
    }
  }
  r.photos = next
}
fs.writeFileSync(FILE, JSON.stringify(reviews, null, 2) + '\n')
console.log(`Downloaded ${ok} review photos, ${failed} failed`)
