// Fixes known typos and inconsistencies in src/data/products.json that come from the Shopify export.
// Safe to run repeatedly. `npm run products` runs it automatically after the CSV converter.
import fs from 'node:fs'

const FILE = 'src/data/products.json'
const products = JSON.parse(fs.readFileSync(FILE, 'utf8'))

// URL slugs that should change: [old handle, new handle]
import { RENAMED_HANDLES } from '../src/lib/renamedHandles.js'
const RENAMES = Object.entries(RENAMED_HANDLES)

// Literal text fixes applied to descriptions (HTML text)
const TEXT_FIXES = [
  // the Shopify editor split some words across tags, so match around the tags
  [/<\/strong>d<span>esigned/g, '</strong><span>designed'],
  [/>B<b><\/b>right, cheerful/g, '>Bright, cheerful'],
  [/<\/strong> a compact, hands-free/g, '</strong>, a compact, hands-free'],
  [/Handbag<\/strong> make a statement/g, 'Handbag</strong> makes a statement'],
  [/Cyme Tote Bag d esigned/g, 'Cyme Tote Bag designed'],
  [/>B right, cheerful/g, '>Bright, cheerful'],
  [/Red Nora Crossbody Bag a compact/g, 'Red Nora Crossbody Bag, a compact'],
  [/Green Croc Leather Handbag make a statement/g, 'Green Croc Leather Handbag makes a statement'],
  [/>A clean, minimal and understated\./g, '>Clean, minimal and understated.'],
  [/to add statement look/g, 'to add a statement look'],
  [/A Solid black heart/g, 'A solid black heart'],
  [/Brown Nora Bag ,/g, 'Brown Nora Bag,'],
]

const MATERIAL_FIXES = new Map([
  ['Free Product Delivery', ''],
  ['Comes with long Adjustable Strap', 'Long adjustable strap included'],
])

// Every leather-look bag is synthetic (owner confirmed 29 Dec 2026), so no text may claim real leather.
// The three croc bags are named without "Leather" (owner, 29 Dec 2026). Their URLs keep the old slug so links still work.
const syntheticMaterial = (m) => m
  .replace(/^(✓\s*)?High Quality Croc(?:odile|-Textured) Leather$/i, '$1Croc-textured, leather-look PU (faux leather)')
  .replace(/^(✓\s*)?High Quality Grain Leather$/i, '$1Grain-textured PU (faux leather)')
  .replace(/^(✓\s*)?(?:High Quality|Genuine) Leather$/i, '$1PU (faux leather)')
const syntheticText = (t) => t
  .replace(/Croc Leather (Bag|Handbag)/g, 'Croc $1')
  .replace(/high-grade leather/g, 'faux leather').replace(/High-grade leather/g, 'Faux leather')
  .replace(/(?<![Ff]aux[- ]|vegan |look of |price tag of |-)\bleather\b(?!-)/g, 'faux leather')

let changes = 0
const note = (h, what) => { changes++; console.log(`  ${h}: ${what}`) }

for (const p of products) {
  let d = p.description || ''
  const before = d
  for (const [re, to] of TEXT_FIXES) d = d.replace(re, to)
  d = d.replace(/([A-Za-z0-9])[ \u00a0]+([.,])(?=\s|<|$)/g, '$1$2') // stray space before . or ,
  d = d.replace(/<p>(\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, '').trim()      // empty paragraphs
  if (d !== before) { p.description = d; note(p.handle, 'description text') }

  // material pill: no "Material" suffix, no leading tick (the page draws the tick), friendlier labels
  if (p.material) {
    let m = p.material.replace(/^✓\s*/, '').trim()
    m = MATERIAL_FIXES.has(m) ? MATERIAL_FIXES.get(m) : m.replace(/\s+Material$/i, '')
    let out = m ? `✓ ${m}` : ''
    if (['skin-shoulder-bag', 'olive-shoulder-bag'].includes(p.handle)) out = out.replace('Faux Leather', 'Vegan Leather') // owner's wording
    if (out !== p.material) { p.material = out; note(p.handle, `material -> "${out}"`) }
  }

  if (p.material) { const m = syntheticMaterial(p.material); if (m !== p.material) { p.material = m; note(p.handle, `material -> "${m}"`) } }
  for (const k of ['title', 'description', 'seoTitle', 'seoDescription']) if (p[k]) { const t = syntheticText(p[k]); if (t !== p[k]) { p[k] = t; note(p.handle, `${k}: faux leather`) } }
  for (const img of p.images) if (img.alt) { const t = syntheticText(img.alt); if (t !== img.alt) { img.alt = t; note(p.handle, 'alt: faux leather') } }

  // SEO text must not quote an out-of-date price
  if (p.seoDescription) {
    const fixed = p.seoDescription.replace(/(?<!over |above )Rs\.?\s?[\d,]+/gi, `Rs. ${p.price.toLocaleString('en-US')}`)
    if (fixed !== p.seoDescription) { p.seoDescription = fixed; note(p.handle, 'seo price') }
  }
}

for (const [from, to] of RENAMES) {
  const p = products.find((x) => x.handle === from)
  if (!p || products.some((x) => x.handle === to)) continue
  p.handle = to; p.id = to
  for (const img of p.images) img.src = img.src.replace(`/images/${from}/`, `/images/${to}/`)
  if (fs.existsSync(`public/images/${from}`)) fs.renameSync(`public/images/${from}`, `public/images/${to}`)
  note(from, `renamed to ${to}`)
}

// the same renames in the other files that are keyed by handle
for (const [file, fix] of [
  ['src/data/specs.json', (o) => { for (const [from, to] of RENAMES) if (o[from] && !o[to]) { o[to] = o[from]; delete o[from] }; for (const s of Object.values(o)) if (s.material) s.material = syntheticMaterial(s.material) }],
  ['src/data/reviews.json', (a) => { for (const r of a) r.productId = RENAMED_HANDLES[r.productId] || r.productId }],
]) {
  if (!fs.existsSync(file)) continue
  const data = JSON.parse(fs.readFileSync(file, 'utf8')); fix(data); fs.writeFileSync(file, JSON.stringify(data, null, file.endsWith('specs.json') ? 1 : 2) + '\n')
}

fs.writeFileSync(FILE, JSON.stringify(products, null, 2) + '\n')
console.log(`clean-products: ${changes} fixes`)
