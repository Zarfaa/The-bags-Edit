// Converts the Shopify products export into src/data/products.json
// Usage: npm run products
import fs from 'node:fs'
import { parse } from 'csv-parse/sync'

const INPUT = 'scripts/input/products_export.csv'
const OUTPUT = 'src/data/products.json'

const rows = parse(fs.readFileSync(INPUT, 'utf8'), { columns: true, skip_empty_lines: true, bom: true })

const byHandle = new Map()
for (const r of rows) {
  if (!byHandle.has(r.Handle)) byHandle.set(r.Handle, [])
  byHandle.get(r.Handle).push(r)
}

const num = (v) => (v === '' || v == null ? null : Number(v))

function collectionsFor(title, tags) {
  const t = tags.map((x) => x.toLowerCase())
  const name = title.toLowerCase()
  const has = (s) => t.includes(s)
  const out = []
  if (has('bundle') || has('bundles') || has('duo-deal') || /bundle|duo deal/.test(name)) out.push('bundles')
  if (out.length) return out // bundles live only in the bundles collection
  if (has('accessories')) out.push('accessories')
  if (has('tote bag') || /tote/.test(name)) out.push('tote-bags')
  if (has('hand bag') || /handbag/.test(name)) out.push('handbags')
  if (has('shoulder bag') || has('crossbody bag') || /shoulder|crossbody/.test(name)) out.push('shoulder-bags')
  return out
}

const products = []
for (const [handle, group] of byHandle) {
  const main = group.find((r) => r.Title) || group[0]
  const tags = (main.Tags || '').split(',').map((s) => s.trim()).filter(Boolean)

  const images = group
    .filter((r) => r['Image Src'])
    .sort((a, b) => Number(a['Image Position'] || 0) - Number(b['Image Position'] || 0))
    .map((r) => ({ src: r['Image Src'], alt: r['Image Alt Text'] || main.Title }))

  const variants = group
    .filter((r) => r['Variant Price'])
    .map((r) => {
      const tracked = !!r['Variant Inventory Tracker']
      const qty = Number(r['Variant Inventory Qty'] || 0)
      const oversell = r['Variant Inventory Policy'] === 'continue'
      return {
        sku: r['Variant SKU'] || null,
        name: [r['Option1 Value'], r['Option2 Value'], r['Option3 Value']].filter((v) => v && v !== 'Default Title').join(' / ') || null,
        price: num(r['Variant Price']),
        compareAtPrice: num(r['Variant Compare At Price']),
        inStock: !tracked || oversell || qty > 0,
        qty: tracked ? qty : null,
      }
    })

  const v0 = variants[0] || { price: 0, compareAtPrice: null, inStock: false }
  const material = main['Material (product.metafields.custom.material)'] || ''

  products.push({
    id: handle,
    handle,
    title: main.Title,
    description: main['Body (HTML)'] || '',
    material,
    price: v0.price,
    compareAtPrice: v0.compareAtPrice && v0.compareAtPrice > v0.price ? v0.compareAtPrice : null,
    collections: collectionsFor(main.Title, tags),
    bestseller: tags.some((t) => t.toLowerCase() === 'bestseller'),
    tags,
    colorName: main['Option1 Name']?.toLowerCase() === 'color' ? main['Option1 Value'] : null,
    images,
    variants,
    inStock: variants.some((v) => v.inStock),
    seoTitle: main['SEO Title'] || '',
    seoDescription: main['SEO Description'] || '',
    // The Duo Deal is a draft in Shopify but the owner asked for it to be live on this site.
    liveOverride: main.Status !== 'active',
  })
}

fs.mkdirSync('src/data', { recursive: true })
fs.writeFileSync(OUTPUT, JSON.stringify(products, null, 2) + '\n')
console.log(`Wrote ${products.length} products to ${OUTPUT}`)
console.log(`  without images: ${products.filter((p) => !p.images.length).map((p) => p.handle).join(', ') || 'none'}`)
console.log(`  out of stock:   ${products.filter((p) => !p.inStock).map((p) => p.handle).join(', ') || 'none'}`)
