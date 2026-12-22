# The Bags Edit

Low-cost React storefront for The Bags Edit (women's bags, Pakistan). See `DEVELOPMENT_PLAN.md` for the roadmap and `DESIGN.md` for the visual guide.

## Run locally

```bash
npm install
npm run dev
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build into `dist/` |
| `npm run products` | Rebuild `src/data/products.json` from `scripts/input/products_export.csv` (a fresh Shopify export)  Also runs `scripts/clean-products.mjs` (typo fixes) |
| `node scripts/test-apps-script.mjs` | Test the order script (apps-script/Code.gs) against mocked Google services |
| `npm run images` | Download product images from the Shopify CDN into `public/images/` and point `products.json` at them (run with network access to `cdn.shopify.com`) |

## Settings

Shipping (flat Rs 199, free above Rs 3,999), payment methods, WhatsApp number and social links live in `src/config.js`.

## Status

- [x] Phase 1: catalog, shop, product pages, cart state
- [x] Phase 2: checkout (COD + bank transfer). Orders are simulated until Phase 3 connects the Google Sheet
- [x] Phase 3: order intake and emails (code ready; follow `docs/PHASE3_SETUP.md` to deploy)
- [x] Phase 4: photo reviews (code ready; follow `docs/PHASE4_SETUP.md` for Cloudinary)
- [x] Phase 5: brand pages, policies, SEO, Meta Pixel and GA4 (see `docs/PHASE5_SETUP.md`)
- [ ] Phase 6: launch on Vercel (follow `docs/PHASE6_LAUNCH.md`)

## Reviews

- **Imported from Judge.me:** `src/data/reviews.json` (24 reviews, photos copied to `public/images/reviews/`). They always show, even when the Google Sheet is unreachable.
- **New reviews:** submitted on the site, stored in the Google Sheet, shown once you tick Approved.
- **Import more later:** export CSV from Judge.me (Reviews > Export), run `node scripts/import-judgeme-csv.mjs file.csv && npm run review-photos`.
