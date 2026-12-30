// Page metadata shared by the browser (useSeo) and the build step (scripts/prerender.mjs).
// Pure functions only: no browser APIs and no import.meta, so Node can import this file.
import { COLLECTIONS, DELIVERY, PROMO, SHIPPING, STORE } from '../config.js'

export const DEFAULT_IMAGE = '/og-image.jpg'

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const stripHtml = (html) => String(html || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
const clip = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…')
export const abs = (url, site) => (/^https?:/.test(url) ? url : site + (url.startsWith('/') ? url : '/' + url))
const orgId = (site) => `${site}/#organization`

export const STATIC_PAGES = {
  about: { path: '/about', title: `About ${STORE.name}`, description: `${STORE.name} makes thoughtfully designed tote, shoulder and hand bags for university girls and working women in Pakistan. Stylish, functional, everyday.` },
  contact: { path: '/contact', title: `Contact ${STORE.name}`, description: `Message ${STORE.name} on WhatsApp, Instagram or email. ${STORE.hours}.` },
  reviews: { path: '/reviews', title: 'Customer Reviews and Photos', description: `Real photos and reviews from women across Pakistan who bought from ${STORE.name}.` },
  'policies/shipping': { path: '/policies/shipping', title: 'Shipping Policy', description: `Delivery across Pakistan ${DELIVERY.transitDays} business days after dispatch. Flat Rs ${SHIPPING.flatRate} shipping, free above Rs ${SHIPPING.freeShippingThreshold}. Cash on Delivery available.` },
  'policies/returns': { path: '/policies/returns', title: 'Returns and Exchange Policy', description: `${STORE.name} offers a 7-day exchange. Damaged, wrong or incomplete orders are replaced; for a change of mind you pay the courier charges.` },
  'policies/privacy': { path: '/policies/privacy', title: 'Privacy Policy', description: `How ${STORE.name} collects, uses and protects your personal information.` },
  'policies/terms': { path: '/policies/terms', title: 'Terms of Service', description: `Terms for shopping at ${STORE.name}: orders, payment, delivery, returns and reviews.` },
}

const baseOrg = (site) => ({
  '@type': 'Organization', '@id': orgId(site), name: STORE.name, url: site, logo: `${site}/icon-512.png`,
  sameAs: [STORE.instagram, STORE.facebook].filter(Boolean),
  contactPoint: [{ '@type': 'ContactPoint', telephone: `+${STORE.whatsapp}`, email: STORE.email, contactType: 'customer service', areaServed: 'PK', availableLanguage: ['English', 'Urdu'] }],
})

export function homeMeta(site) {
  return {
    title: `${STORE.name} | Stylish Women's Bags in Pakistan`,
    description: `Tote, shoulder and hand bags for university girls and working women in Pakistan. Cash on Delivery, free shipping above Rs ${SHIPPING.freeShippingThreshold}, open your parcel before paying, 7-day exchange.`,
    path: '/', image: DEFAULT_IMAGE, type: 'website',
    jsonLd: [{ '@context': 'https://schema.org', '@graph': [baseOrg(site), { '@type': 'WebSite', '@id': `${site}/#website`, url: site, name: STORE.name, publisher: { '@id': orgId(site) }, potentialAction: { '@type': 'SearchAction', target: `${site}/shop?q={search_term_string}`, 'query-input': 'required name=search_term_string' } }] }],
  }
}

export function collectionMeta(handle, site, products = []) {
  const col = COLLECTIONS.find((c) => c.handle === handle)
  if (!col) return null
  const first = products.find((p) => p.images.length)
  const all = handle === 'all'
  return {
    title: all ? `Shop All Women's Bags and Accessories | ${STORE.name}` : `${col.title} for Women in Pakistan | ${STORE.name}`,
    description: all
      ? `Browse every tote, shoulder bag, handbag and accessory from ${STORE.name}. Cash on Delivery across Pakistan.`
      : `Shop ${col.title.toLowerCase()} from ${STORE.name}. Everyday styles for university and work, delivered across Pakistan with Cash on Delivery.`,
    path: all ? '/shop' : `/collections/${handle}`, image: first ? first.images[0].src : DEFAULT_IMAGE, type: 'website',
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: site + '/' }, { '@type': 'ListItem', position: 2, name: col.title, item: site + (all ? '/shop' : `/collections/${handle}`) }] }],
  }
}

export function productMeta(p, site) {
  const url = `${site}/products/${p.handle}`
  const text = stripHtml(p.description)
  const images = p.images.map((i) => abs(i.src, site))
  const freeShip = (p.promo && PROMO.freeDelivery) || (SHIPPING.freeShippingThreshold && p.price >= SHIPPING.freeShippingThreshold)
  return {
    title: `${p.seoTitle || p.title} | ${STORE.name}`,
    description: clip(p.seoDescription || `${p.title}${p.material ? '. ' + p.material : ''}${text ? '. ' + text.replace(/\.+$/, '') : ''}. Cash on Delivery across Pakistan.`, 300),
    path: `/products/${p.handle}`, image: p.images[0]?.src || DEFAULT_IMAGE, type: 'product',
    ogExtra: { 'product:price:amount': String(p.price), 'product:price:currency': 'PKR', 'product:availability': p.inStock ? 'in stock' : 'out of stock' },
    jsonLd: [
      {
        '@context': 'https://schema.org', '@type': 'Product', name: p.title, description: text || p.title, sku: p.variants[0]?.sku || p.handle, url,
        ...(images.length ? { image: images } : {}), brand: { '@type': 'Brand', name: STORE.name }, ...(p.colorName ? { color: p.colorName } : {}), ...(p.material ? { material: p.material } : {}),
        offers: {
          '@type': 'Offer', url, price: p.price, priceCurrency: 'PKR', ...(p.promo ? { priceValidUntil: PROMO.endsAt.slice(0, 10) } : {}), itemCondition: 'https://schema.org/NewCondition',
          availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', seller: { '@id': orgId(site) },
          shippingDetails: { '@type': 'OfferShippingDetails', shippingRate: { '@type': 'MonetaryAmount', value: freeShip ? 0 : SHIPPING.flatRate, currency: 'PKR' }, shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'PK' }, deliveryTime: { '@type': 'ShippingDeliveryTime', handlingTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 2, unitCode: 'DAY' }, transitTime: { '@type': 'QuantitativeValue', minValue: 5, maxValue: 7, unitCode: 'DAY' } } },
          hasMerchantReturnPolicy: { '@type': 'MerchantReturnPolicy', applicableCountry: 'PK', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: 7, returnMethod: 'https://schema.org/ReturnByMail' },
        },
      },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: site + '/' }, { '@type': 'ListItem', position: 2, name: 'Shop', item: site + '/shop' }, { '@type': 'ListItem', position: 3, name: p.title, item: url }] },
    ],
  }
}

export function staticMeta(key) {
  const m = STATIC_PAGES[key]
  return m ? { title: `${m.title} | ${STORE.name}`, description: m.description, path: m.path, image: DEFAULT_IMAGE, type: 'website', jsonLd: [] } : null
}

export const noindexMeta = (title) => ({ title: `${title} | ${STORE.name}`, description: STORE.tagline, path: '/', image: DEFAULT_IMAGE, type: 'website', jsonLd: [], noindex: true })

/** The <head> block placed between <!--seo:start--> and <!--seo:end--> in index.html. */
export function renderHead(meta, site) {
  const url = site + (meta.path === '/' ? '/' : meta.path)
  const img = abs(meta.image, site)
  const tags = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    meta.noindex ? `<meta name="robots" content="noindex,follow" />` : '',
    `<meta property="og:site_name" content="${esc(STORE.name)}" />`,
    `<meta property="og:type" content="${esc(meta.type)}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(img)}" />`,
    `<meta property="og:locale" content="en_PK" />`,
    ...Object.entries(meta.ogExtra || {}).map(([k, v]) => `<meta property="${esc(k)}" content="${esc(v)}" />`),
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(meta.title)}" />`,
    `<meta name="twitter:description" content="${esc(meta.description)}" />`,
    `<meta name="twitter:image" content="${esc(img)}" />`,
    ...(meta.jsonLd || []).map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`),
  ]
  return tags.filter(Boolean).join('\n    ')
}

/** Adds star rating + review markup to a product's meta (used in the browser and at build time). */
export function withReviewSchema(meta, reviews) {
  if (!reviews.length) return meta
  const avg = reviews.reduce((n, r) => n + r.rating, 0) / reviews.length
  const product = {
    ...meta.jsonLd[0],
    aggregateRating: { '@type': 'AggregateRating', ratingValue: avg.toFixed(1), reviewCount: reviews.length },
    review: reviews.slice(0, 5).map((r) => ({ '@type': 'Review', author: { '@type': 'Person', name: r.name }, reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: 5 }, reviewBody: r.comment, datePublished: r.date })),
  }
  return { ...meta, jsonLd: [product, ...meta.jsonLd.slice(1)] }
}
