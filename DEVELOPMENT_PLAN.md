# The Bags Edit: Development Plan

A near-zero-cost React storefront that replaces the Shopify store while order volume is low.

**Business goals:** (1) generate sales, (2) build brand recognition.
**Constraints:** about Rs 0/month running cost, no server to babysit, nothing that "sleeps" during quiet months.

---

## 1. Architecture

| Need | Choice | Cost |
|---|---|---|
| Frontend | React + Vite + React Router | Free |
| Hosting | Vercel (or Netlify), auto-deploy from `main` | Free |
| Product catalog | Static `src/data/products.json` + images in `public/images` | Free |
| Cart | React Context + `localStorage` | Free |
| Order intake | Google Apps Script web app, writes to a Google Sheet | Free |
| Order email alerts | Apps Script `MailApp.sendEmail` to the owner's Gmail | Free |
| Review photo uploads | Cloudinary free tier (unsigned upload preset) | Free |
| Review storage and moderation | Second tab in the same Google Sheet (`approved` column) | Free |
| Spam protection | Honeypot field + Cloudflare Turnstile | Free |
| Analytics and ads | Meta Pixel + Google Analytics 4 | Free |
| Domain (optional) | `.pk` or `.com` | about Rs 3–5k/year |

```
Browser (React on Vercel)
   |-- reads products.json (static)
   |-- POST order  --> Apps Script --> Sheet "Orders"  + email to owner
   |-- POST review --> Apps Script --> Sheet "Reviews" (approved=FALSE) + email
   |-- upload photo --> Cloudinary --> returns image URL (sent with review)
   |-- GET approved reviews <-- Apps Script (JSON)
```

**Why this stack:** the Google Sheet never pauses from inactivity (unlike Supabase free tier, which pauses after about 7 days). The owner already knows how to use a spreadsheet, and there is no backend to maintain.

**Fallback upgrade path:** when orders grow, move to Supabase (DB + storage) and Resend (email). The order and review payloads are designed to map one-to-one to tables.

---

## 2. Repository structure

```
The-bags-Edit/
├── public/
│   └── images/                # product images (optimised, WebP)
├── src/
│   ├── components/            # Header, Footer, ProductCard, CartDrawer, ReviewForm, ...
│   ├── pages/                 # Home, Shop, Product, Cart, Checkout, OrderSuccess, Reviews, About, Contact, Policies
│   ├── context/CartContext.jsx
│   ├── data/products.json
│   ├── lib/api.js             # submitOrder, submitReview, fetchReviews, uploadPhoto
│   ├── lib/format.js          # PKR price formatting
│   └── main.jsx
├── apps-script/
│   └── Code.gs                # source of truth for the Google Apps Script (pasted into the Sheet)
├── scripts/
│   └── shopify-csv-to-json.mjs  # converts Shopify product export to products.json
├── .env.example               # VITE_ORDERS_API_URL, VITE_CLOUDINARY_CLOUD_NAME, VITE_CLOUDINARY_PRESET, VITE_TURNSTILE_SITE_KEY
├── DEVELOPMENT_PLAN.md
└── README.md
```

---

## 3. Phased plan

### Phase 0: Prep (owner, about 1 hour)
- [ ] Export products from Shopify (Products > Export > CSV) and commit it as `scripts/input/products_export.csv`.
- [ ] Download or collect the original product images.
- [ ] Create a Google Sheet "Bags Edit Orders" with tabs `Orders` and `Reviews`.
- [ ] Create a free Cloudinary account and an **unsigned** upload preset (restrict to images, max 5 MB, folder `reviews`).
- [ ] Create a free Vercel account and connect the GitHub repo.
- [ ] Decide on payments: **COD only**, or COD + manual JazzCash/Easypaisa/bank transfer. Collect the account details.
- [ ] Copy the policy text (shipping, returns, privacy) from the Shopify store.

### Phase 1: Project setup and catalog (about 1 day) — DONE
- [ ] Scaffold Vite + React; add React Router; add basic ESLint/Prettier.
- [ ] Write `shopify-csv-to-json.mjs`: group variants, map `Handle`, `Title`, `Body (HTML)`, `Variant Price`, `Image Src`, `Tags`, `Type` into `products.json`.
- [ ] Build layout (Header, Footer, mobile nav) matching the Shopify store's brand colors and fonts.
- [ ] Pages: Home (hero, featured products, Instagram link), Shop (grid, category filter, search), Product (gallery, variants, add to cart).
- [ ] Optimise images (WebP, lazy loading, `srcset`).

**Done when:** every product from Shopify is browsable on mobile and desktop.

### Phase 2: Cart and checkout (about 1 day) — DONE
- [ ] `CartContext` with add, remove, quantity and persistence in `localStorage`.
- [ ] Cart drawer and cart page with PKR totals.
- [ ] Checkout form: name, phone (PK format validation), email (optional), full address, city, notes, payment method.
- [ ] Shipping fee rules (flat rate or free above a threshold) in one config file.
- [ ] Order success page with order number and payment instructions (if manual transfer).
- [ ] WhatsApp "Order via WhatsApp" button with a prefilled cart message.

**Done when:** a test order can be filled in end to end (still posting to a mock).

### Phase 3: Order intake and email alerts (about 0.5 day) — CODE DONE, owner deploys the script
- [ ] Write `apps-script/Code.gs`: `doPost` validates the payload, generates an order ID, appends a row to `Orders`, sends an email to the owner, and returns JSON.
- [ ] Deploy as a Web app (execute as owner, access: anyone); put the URL in `VITE_ORDERS_API_URL`.
- [ ] Add a confirmation email to the customer if they provided an email.
- [ ] Add honeypot + Turnstile verification; add basic rate limiting (reject duplicate payloads within 60 seconds).
- [ ] Send the POST as `text/plain` JSON to avoid a CORS preflight against Apps Script.

**Done when:** placing a test order creates a Sheet row and an email arrives within a minute.

### Phase 4: Photo reviews (about 1 day) — CODE DONE, owner connects Cloudinary
- [ ] `ReviewForm`: name, star rating, comment, optional photos (up to 3).
- [ ] Client-side image compression (about 1 MB max) before upload.
- [ ] Direct upload to Cloudinary (unsigned preset), then submit the review with the returned URLs.
- [ ] Apps Script writes the review to `Reviews` with `approved = FALSE` and emails the owner.
- [ ] `doGet?action=reviews&product=<id>` returns **only approved** reviews; cache them client-side.
- [ ] Reviews section on the Product page plus a site-wide Reviews/Gallery page ("Customer Love").

**Moderation workflow:** the owner opens the Sheet, ticks `approved`, and the review appears on the site. Nothing is public until approved.

**Done when:** a test review with a photo appears only after approval.

### Phase 5: Brand, trust and SEO (about 1 day) — DONE
- [ ] About page and brand story; Contact page with WhatsApp, Instagram and email.
- [ ] Policy pages (shipping, returns, privacy, terms).
- [ ] Per-page titles, meta descriptions, Open Graph images (so shared links look good); `sitemap.xml` and `robots.txt`.
- [ ] Product structured data (JSON-LD) for Google.
- [ ] Meta Pixel (`PageView`, `AddToCart`, `InitiateCheckout`, `Purchase`) and GA4.
- [ ] Favicon and brand assets.

### Phase 6: Launch (about 0.5 day) — GUIDE READY, owner executes (`docs/PHASE6_LAUNCH.md`)
- [ ] Set environment variables in Vercel; deploy to production.
- [ ] Connect the custom domain (optional) and verify HTTPS.
- [ ] Test on real phones (Android Chrome and iOS Safari) over a slow connection.
- [ ] Place 2–3 real test orders and 1 test review; delete the test rows.
- [ ] Update the Instagram and Facebook bio links to the new site.
- [ ] Decide on the Shopify plan: pause, downgrade or cancel (check Shopify's current options before cancelling, and export all data first).

### Phase 7: Growth (ongoing, after launch)
- [ ] Pin a "Customer Love" post on Instagram; ask past buyers for photo reviews (a small discount code on the next order works).
- [ ] Run small Meta ad tests (about Rs 500–1,000/day) on the best 2–3 products, using the Pixel for retargeting.
- [ ] Weekly check of the Orders sheet; track orders, conversion rate and top products in a simple dashboard tab.
- [ ] Reassess the stack once orders pass about 50/month (Supabase + Resend, or back to Shopify).

---

## 4. Data models

**Order row (`Orders` tab):** `orderId, createdAt, name, phone, email, address, city, notes, items (JSON), subtotal, shipping, total, paymentMethod, status (New/Confirmed/Shipped/Delivered/Cancelled)`

**Review row (`Reviews` tab):** `reviewId, createdAt, productId, name, rating, comment, photoUrls (comma-separated), approved (TRUE/FALSE)`

**Product (`products.json`):** `id, handle, title, description, price, compareAtPrice, category, tags[], images[], variants[{name, price, inStock}], inStock`

---

## 5. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Spam or fake orders | Honeypot, Turnstile, phone validation, confirm every COD order by WhatsApp or call before shipping |
| Inappropriate review photos | Approval required before anything is shown; Cloudinary preset restricted to images with a size cap |
| Apps Script quotas (about 100 emails/day on free Gmail) | Far above current volume; the Supabase + Resend upgrade path is ready |
| No stock tracking | Manual `inStock` flag in `products.json`; mark sold-out items and redeploy |
| Customers distrust a new site | Real photos, clear policies, WhatsApp contact, visible reviews, Instagram link |
| Losing the Shopify data | Export products, customers and orders before changing the plan |
| Secrets exposed | Only public keys (Cloudinary cloud name and preset, Turnstile site key) in the frontend; no private keys in the repo |

---

## 6. Success metrics (first 90 days)
- Site live and taking real orders.
- At least 10 approved photo reviews.
- Cost per month stays at Rs 0 (excluding domain and ads).
- Instagram-to-site click-through and conversion tracked via the Pixel.

---

## 7. Open questions for the owner
1. Payment methods: COD only, or also manual JazzCash/Easypaisa/bank transfer?
2. Shipping: flat rate, per-city rate, or free above a threshold? Which courier (TCS, Leopards, Trax)?
3. Do products have size/color variants, or are they single-SKU bags?
4. Do you already have a domain, or will you launch on `*.vercel.app` first?
5. Brand colors, logo and fonts: reuse the Shopify theme's?
