// Builds the product feed that Meta (Facebook/Instagram ads) reads: dist/meta-feed.csv, live at /meta-feed.csv.
// It uses the same product data and prices as the website, so ads always show the website's prices.
// Item ids are the product handles, because the Meta Pixel (src/lib/analytics.js) sends handles as content_ids.
// Accessories are left out: most cost less than MIN_ORDER, so nobody could buy them on their own from an ad.
const LEFT_OUT = ['bag-charm-bundle'] // more products to keep out of ads: add their handles here

const text = (html) =>
  String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()

const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
const money = (n) => `${Number(n).toFixed(2)} PKR`

export const COLUMNS = ['id', 'title', 'description', 'availability', 'condition', 'price', 'sale_price', 'sale_price_effective_date', 'link', 'image_link', 'additional_image_link', 'brand', 'color', 'product_type', 'custom_label_0']

export function feedRows(products, site, promo) {
  return products
    .filter((p) => !p.collections.includes('accessories') && !LEFT_OUT.includes(p.handle) && p.images.length)
    .map((p) => {
      const onOffer = p.compareAtPrice > p.price
      return {
        id: p.handle,
        title: p.title,
        description: (text(p.description) || p.seoDescription || p.title).slice(0, 4900),
        availability: p.inStock ? 'in stock' : 'out of stock',
        condition: 'new',
        price: money(onOffer ? p.compareAtPrice : p.price),
        sale_price: onOffer ? money(p.price) : '',
        // tells Meta to stop showing the offer price by itself when the offer ends
        sale_price_effective_date: p.promo ? `2026-12-30T00:00+05:00/${promo.endsAt.slice(0, 16)}+05:00` : '',
        link: `${site}/products/${p.handle}?utm_source=facebook&utm_medium=catalog`,
        image_link: site + p.images[0].src,
        additional_image_link: p.images.slice(1, 10).map((i) => site + i.src).join(','),
        brand: 'The Bags Edit',
        color: p.colorName || '',
        product_type: p.collections[0] || '',
        custom_label_0: p.collections.includes('bundles') ? 'bundle' : 'bag',
      }
    })
}

export const metaFeed = (products, site, promo) =>
  [COLUMNS.join(','), ...feedRows(products, site, promo).map((r) => COLUMNS.map((c) => cell(r[c])).join(','))].join('\n') + '\n'
