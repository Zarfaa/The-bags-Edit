# Phase 5 setup: tracking, Google and social previews

Everything below is optional but recommended before you run ads. Nothing here costs money.

## 1. Meta Pixel (Facebook and Instagram ads)

1. In **Meta Business Suite > Events Manager**, open your Pixel (or create one) and copy the **Pixel ID** (a long number).
2. (Already done: the site uses your Shopify store's Pixel, 1046501735014199, by default.) Only to use a different one, add it on Vercel (Project > Settings > Environment Variables): `VITE_META_PIXEL_ID` = that number. Redeploy.
3. Check it with the **Meta Pixel Helper** Chrome extension: visit a product, add to cart, and place a test order. You should see `PageView`, `ViewContent`, `AddToCart`, `InitiateCheckout` and `Purchase`.

The site sends only product ids, order value and order number. It never sends names, phone numbers or addresses.

## 2. Google Analytics 4

1. At <https://analytics.google.com> create a property and a **Web data stream**. Copy the **Measurement ID** (starts with `G-`).
2. Add `VITE_GA_ID` on Vercel with that value and redeploy.
3. Open **Reports > Realtime** and browse your site to confirm visits appear.

## 3. Your site address

Canonical links, the sitemap and social previews need the real public address.

- Set `VITE_SITE_URL` on Vercel (for example `https://thebagsedit.shop`, no trailing slash) and redeploy.
- Until your custom domain points to Vercel, set it to the `*.vercel.app` address instead, otherwise search engines are told the pages live somewhere that does not show them yet.
- To use `thebagsedit.shop`: in Vercel go to Project > Settings > Domains, add the domain, and change the DNS records at your domain provider as Vercel instructs. Do this only when you are ready to move away from Shopify's site, because the domain can point to only one of them.

## 4. Google Search Console (get found on Google)

1. Go to <https://search.google.com/search-console>, add your site address as a property and verify it (the DNS method is easiest for a domain).
2. Open **Sitemaps** and submit `sitemap.xml`. The site generates it automatically on every build with every product, collection and page.
3. Optional: use **URL inspection** on your home page and top products and click **Request indexing**.

## 5. Meta domain verification (needed for ads that send people to your site)

In **Meta Business Settings > Brand safety > Domains**, add your domain and verify it. Meta offers a DNS record or a meta-tag method.

## 6. Check how links look when shared

Paste a product link into WhatsApp (to yourself) or Facebook's **Sharing Debugger** (<https://developers.facebook.com/tools/debug/>). Each product shows its own photo, name and price. Other pages show the branded `og-image.jpg`.

## 7. Things for you to confirm

- **Facebook page:** `STORE.facebook` in `src/config.js` is empty, so Facebook links are hidden. Paste your page URL there to show them.
- **Policy pages:** Shipping and Returns copy your Shopify store's published policies. **Privacy** and **Terms** were written for this website (they mention Google Sheets, Cloudinary, Vercel, Meta Pixel and Google Analytics). Read them through and change anything that does not match how you work; consider having them checked by a legal professional.
- **About page:** the text in `src/pages/About.jsx` is built only from facts already on your store. Add your own founder story there if you want one.
- **Brand assets:** the favicon and app icons (`favicon.ico`, `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`) are made from your real logo (the "B" monogram from the Shopify store logo). `public/og-image.jpg`, the picture shown when you share a link on WhatsApp, Instagram or Facebook, is made from your logo on your plum brand colour (1200x630; keep that size if you replace it). Social apps cache the old picture, so a new one can take a while to show; Facebook's Sharing Debugger can refresh it.

## How the SEO works

- `npm run build` creates a separate page file for every product, collection and content page (43 pages), each with its own title, description, canonical link, social preview and structured data (Product, Offer with shipping and returns, Breadcrumbs, Organization). This matters because WhatsApp, Facebook and Instagram do not run JavaScript when they build a link preview.
- The cart, checkout, order confirmation, search results and unknown pages are marked `noindex`, and `/cart`, `/checkout` and `/order-success` are blocked in `robots.txt`.
- Product pages add star ratings to Google results automatically once a product has approved reviews.
