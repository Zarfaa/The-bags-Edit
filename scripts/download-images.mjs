// Downloads every product image from the Shopify CDN into public/images/<handle>/<n>.<ext>
// and rewrites src/data/products.json to use the local paths, so the site no longer depends on Shopify.
// Usage: npm run images   (needs network access to cdn.shopify.com)
import fs from 'node:fs'
import path from 'node:path'

const FILE = 'src/data/products.json'
const products = JSON.parse(fs.readFileSync(FILE, 'utf8'))
let ok = 0, failed = 0

for (const p of products) {
  for (let i = 0; i < p.images.length; i++) {
    const img = p.images[i]
    if (!img.src.startsWith('http')) continue
    const ext = path.extname(new URL(img.src).pathname) || '.webp'
    const rel = `/images/${p.handle}/${i + 1}${ext}`
    const dest = path.join('public', rel)
    try {
      const res = await fetch(img.src)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()))
      img.src = rel
      ok++
    } catch (e) {
      failed++
      console.error(`FAILED ${p.handle} #${i + 1}: ${e.message}`)
    }
  }
}
fs.writeFileSync(FILE, JSON.stringify(products, null, 2) + '\n')
console.log(`Downloaded ${ok} images, ${failed} failed`)
