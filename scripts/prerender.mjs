// Runs after `vite build`. For every page it writes dist/<route>/index.html with that page's own title,
// description, canonical link, social-share tags (Open Graph / Twitter) and structured data, because
// WhatsApp, Facebook, Instagram and some crawlers do not run JavaScript. Also writes sitemap.xml and robots.txt.
import fs from 'node:fs'
import path from 'node:path'
import { collectionMeta, homeMeta, productMeta, renderHead, staticMeta, STATIC_PAGES, withReviewSchema } from '../src/lib/seo.js'
import { COLLECTIONS, PROMO, SALE } from '../src/config.js'
import { priced } from '../src/lib/pricing.js'
import { metaFeed } from './meta-feed.mjs'

const SITE = (process.env.VITE_SITE_URL || 'https://thebagsedit.shop').replace(/\/$/, '') // keep in sync with src/lib/site.js
const DIST = 'dist'
const template = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8')
const products = priced(JSON.parse(fs.readFileSync('src/data/products.json', 'utf8')), SALE.live, PROMO)

const pages = [homeMeta(SITE)]
for (const c of COLLECTIONS) pages.push(collectionMeta(c.handle, SITE, c.handle === 'all' ? products : products.filter((p) => p.collections.includes(c.handle))))
const importedReviews = JSON.parse(fs.readFileSync('src/data/reviews.json', 'utf8'))
for (const p of products) pages.push(withReviewSchema(productMeta(p, SITE), importedReviews.filter((r) => r.productId === p.handle)))
for (const key of Object.keys(STATIC_PAGES)) pages.push(staticMeta(key))

const write = (file, html) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, html) }
const block = /<!--seo:start-->[\s\S]*<!--seo:end-->/

for (const meta of pages) {
  const html = template.replace(block, `<!--seo:start-->\n    ${renderHead(meta, SITE)}\n    <!--seo:end-->`)
  write(meta.path === '/' ? path.join(DIST, 'index.html') : path.join(DIST, meta.path, 'index.html'), html)
}

const today = new Date().toISOString().slice(0, 10)
const priority = (p) => (p === '/' ? '1.0' : p.startsWith('/products/') ? '0.8' : p.startsWith('/policies/') ? '0.3' : '0.6')
const urls = pages.map((m) => `  <url><loc>${SITE}${m.path === '/' ? '/' : m.path}</loc><lastmod>${today}</lastmod><priority>${priority(m.path)}</priority></url>`)
write(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`)
write(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /cart\nDisallow: /checkout\nDisallow: /order-success\n\nSitemap: ${SITE}/sitemap.xml\n`)

write(path.join(DIST, 'meta-feed.csv'), metaFeed(products, SITE, PROMO)) // product feed for Meta ads

console.log(`Prerendered ${pages.length} pages for ${SITE}, wrote sitemap.xml, robots.txt and meta-feed.csv`)
