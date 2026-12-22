// Adds reviews from a Judge.me export to src/data/reviews.json (existing reviews are kept, duplicates skipped).
// Judge.me admin: Reviews > Export > CSV. Save the file, then:
//   node scripts/import-judgeme-csv.mjs path/to/judgeme_reviews.csv && npm run review-photos
import fs from 'node:fs'
import crypto from 'node:crypto'
import { parse } from 'csv-parse/sync'

const [, , file] = process.argv
if (!file) { console.error('Usage: node scripts/import-judgeme-csv.mjs <judgeme-export.csv>'); process.exit(1) }
const products = JSON.parse(fs.readFileSync('src/data/products.json', 'utf8'))
import { RENAMED_HANDLES as RENAMED } from '../src/lib/renamedHandles.js'
const OUT = 'src/data/reviews.json'
const existing = JSON.parse(fs.readFileSync(OUT, 'utf8'))
const fp = (r) => `${r.productId}|${r.name}|${r.comment.slice(0, 40)}`
const seen = new Set(existing.map(fp))

const rows = parse(fs.readFileSync(file, 'utf8'), { columns: true, skip_empty_lines: true, bom: true, relax_column_count: true })
const pick = (row, ...keys) => { for (const k of keys) if (row[k] != null && row[k] !== '') return row[k]; return '' }
const shortName = (n) => {
  n = (n || '').trim()
  if (!n || /^anonymous$/i.test(n)) return 'Customer'
  const [f, ...rest] = n.split(/\s+/)
  const first = f[0].toUpperCase() + f.slice(1)
  return rest.length ? `${first} ${rest[rest.length - 1][0].toUpperCase()}.` : first
}

let added = 0, skipped = 0
for (const row of rows) {
  const handle = RENAMED[pick(row, 'product_handle')] || pick(row, 'product_handle')
  const product = products.find((p) => p.handle === handle)
  const rating = Number(pick(row, 'rating'))
  const body = pick(row, 'body', 'review_content').trim()
  const title = pick(row, 'title').trim()
  if (!product || !(rating >= 1 && rating <= 5) || !body) { skipped++; continue }
  const review = {
    id: '', date: String(pick(row, 'review_date', 'created_at')).slice(0, 10), productId: product.handle, product: product.title,
    name: shortName(pick(row, 'reviewer_name', 'name')), rating,
    comment: title && !body.startsWith(title) ? `${title}. ${body}` : body,
    photos: pick(row, 'picture_urls', 'pictures').split(/[,\s]+/).filter((u) => u.startsWith('http')),
  }
  if (seen.has(fp(review))) { skipped++; continue }
  review.id = 'jm-' + crypto.createHash('sha1').update(fp(review)).digest('hex').slice(0, 8)
  seen.add(fp(review)); existing.push(review); added++
}
existing.sort((a, b) => String(b.date).localeCompare(String(a.date)))
fs.writeFileSync(OUT, JSON.stringify(existing, null, 2) + '\n')
console.log(`Added ${added} reviews, skipped ${skipped} (duplicates, unknown products or empty). Total ${existing.length}.`)
