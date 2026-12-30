# The Bags Edit: Design Guide

Derived from the live Shopify store **thebagsedit.shop** (theme "Copy of Tinker" with custom `tbe-*` sections).
The React site should look like the same brand. Shoppers moving from Instagram or the old store should see no break.

## 0. Current look (December 2026). This overrides anything older below.

- One accent only: wine `#5b1a2d` (deep `#3c0f1d` for the top bar and footer). Everything else is ink `#231c1d` on white or stone `#e9e7e6`, the backdrop of the studio photos. No pink, gradients, shadows, emoji or rounded boxes.
- Site copy is plain, confident English. No Roman Urdu in the store's own words; customer reviews are never edited.
- Pair photos show both bags at their true relative sizes.
- Motion only answers the shopper (cart, bank transfer saving), once, with no looping.

---

## 1. Brand

- **Name:** The Bags Edit. **Tagline:** "Carry beautifully. Stay organised."
- **Positioning:** thoughtfully designed, affordable bags for **university girls and working women in Pakistan**: stylish, functional, everyday.
- **Tone:** warm, feminine, polished but friendly. Short sentences. Italic serif accent on one key word ("*beautifully*").
- **Trust signals the store already uses (keep them):** Cash on Delivery, free shipping above Rs 3,999, 7-day exchange on damaged items, 24/7 support, verified customer reviews, customer videos and photos.

## 2. Color palette

Colors observed in the store's custom sections (usage counts in the theme code show which dominate).

| Token | Hex | Use |
|---|---|---|
| `--plum` (primary) | `#7B1E3A` | Primary buttons, headings accent, review card, social-follow band, links |
| `--plum-deep` | `#3A0A1A` | Dark text on pink, hover/pressed states |
| `--blush` | `#FDDDE8` | Hero background, info pills, offer boxes |
| `--blush-soft` | `#FFF0F6` / `#FFF6FC` | Section backgrounds, category tiles |
| `--rose` | `#F4ADC3` | Feature-badge strip (Free Shipping / Exchange / Support), accents |
| `--rose-light` | `#F9B8CC` | Secondary fills, selected states |
| `--cream` | `#FDF8F5` | Warm page alternate background |
| `--sand` | `#EDE0D7` / `#F5E6DC` | Card and image backgrounds, dividers |
| `--tan` | `#9B6B4A` | Leather/bag-related accents, small details |
| `--ink` | `#1A1A1A` | Body text, "Add to cart" button, announcement bar (black) |
| `--white` | `#FFFFFF` | Page background, product-image surfaces |
| `--star` | `#F5A623` | Rating stars |

**Rules**
- Page background is white. Pink/blush bands separate sections. Plum is used for emphasis, not as a full-page color.
- Primary CTA ("Shop Now"): plum background, white text. Product-page "Add to cart": black (`--ink`) pill with white text.
- Keep text contrast at WCAG AA or better: plum on white and white on plum both pass. Avoid rose text on blush.

## 3. Typography

| Role | Font | Notes |
|---|---|---|
| Headings, hero, section titles | **Cormorant Garamond** (serif) | Large and airy. Italic plum for the accent word. Fallback Georgia. |
| Body, UI, prices, buttons, nav | **DM Sans** (the theme body font is Archivo) | 14 px body, small tracking on labels |
| Prices | Same as body, with strikethrough compare-at price in a lighter tone | |

**Scale (desktop):** H1 72 px, H2 48 px, H3 32 px, H4 24 px, H5 18 px, body 14 px.
**Mobile:** scale H1 to about 40–44 px, H2 to about 30 px, H3 to about 24 px; body stays 14–15 px.

Load both families from Google Fonts with `display=swap`. Self-host later if performance needs it.

## 4. Shape, spacing, effects

- **Corner radius:** cards and product images 10 px; popovers 14 px; inputs 4 px; variant swatches and pills fully round (100 px); buttons are pill or softly rounded.
- **Spacing:** generous vertical rhythm, sections separated by about 64–96 px on desktop (about 40–56 px on mobile). Page content max-width about 1280 px with 24 px side gutters on desktop and 16 px on mobile.
- **Hero effects:** soft blush gradient, large faded watermark text behind the product card, glassy rose card holding the featured bag.
- **Shadows:** minimal and soft. Borders are 1 px in `--sand` or `--blush`.
- **Badges:** "Sale" (small white pill on product images), "Cash on Delivery" (plum dot + text in the hero corner), "Bestseller".

## 5. Layout and page patterns

### Global
1. **Announcement bar:** black, white small text, carousel arrows. e.g. "On purchase above Rs 3999 get a free Cherry Charm!"
2. **Header:** logo left ("The Bags Edit" wordmark), nav centered (Home, Shop, Contact, Reviews), search and cart icons right. White, sticky.
3. **Promo ticker (product pages):** pink scrolling strip, e.g. "12.12 Sale is live! Cash on Delivery available · Create your own bundle & get 15% OFF, use code BUNDLE15".
4. **Footer:** feature badges strip in `--rose` (Free Shipping, Free Exchange, Support Online), then a thin black bar with social icons, copyright and "Terms and Policies".

### Home page, in order
1. **Hero (blush gradient):** small eyebrow "NEW ARRIVALS", H1 "Carry *beautifully*. Stay organised.", one-line subcopy, two actions ("Shop Now" plum button, "View Collection →" text link), featured product in a rose glass card on the right.
2. **Bundle Offers:** product grid (e.g. Bag Charm Bundle, Day & Night Bundle).
3. **Best Selling:** 4-column product grid, 2 rows.
4. **Shop by category:** 4 tiles on a blush background with a big watermark word (TOTE, HAND, SHOULDER, ACCESSORIES) behind a cut-out bag photo.
5. **"Real Bags, Real People":** plum review card with star rating, quote, name, city and the product; a customer photo on the right; dot pagination.
6. **"They All Love The Bags Edit":** horizontal carousel of customer videos or photos (portrait 9:16, play button).
7. **Follow along:** plum band with Instagram and Facebook icons and the handle.
8. **Feature badges** (see footer).

### Collection page
Title, filter and sort row, 4-column grid (2 on mobile), product cards as below.

### Product card
- Square-ish image on a light grey/sand surface, 10 px radius, "Sale" badge top-left.
- Below: name, star rating with review count, price with strikethrough compare-at price, small round color swatch.
- Hover or tap: quick add to cart (optional).

### Product page
- **Left:** gallery grid (large hero image, then a 2-column grid with details and video thumbnails).
- **Right (sticky):** stock note ("7 left"), sale note, H1 name, rating, price + compare-at, color swatch, short description, blush pills with specs ("Fits up to a 17-inch laptop", "Height 11 in × Weight 18 in", "High quality leather material"), trust icons (Secure Payment, Cash on Delivery, Easy Return), estimated delivery pill, quantity stepper + black "Add to cart" pill, "Buy it now".
- **Below:** "Frequently bought together" blush card (wallet, charm, keychain with checkboxes and "Add selected to cart"), accordion for Description and Shipping & Returns, offers box (discount codes), "You may also like", customer videos, **Customer Reviews** (average rating, "Write a review", filter, sort, reviews with Verified badge and photos).

### Cart
Slide-out drawer (white background, 1 px border), line items, subtotal, free-shipping progress hint, "Checkout" button.

## 6. Imagery

- Bags on a clean light-grey studio background, front view first, then side, inside, detail and in-hand shots.
- Customer photos and videos are a core part of the brand: show them on the home page, on product pages and in reviews.
- Format: WebP, about 1000–1400 px on the long edge, lazy-loaded. Hero and first-row images are eager.
- Always add alt text such as "Brown Aira Tote Bag front view".

## 7. Content snapshot (for the catalog import)

- **Currency:** PKR, shown as `Rs.3,299.00` (the React site may drop the `.00`).
- **Collections:** All Bags, New Arrivals, Tote Bags, Handbags, Shoulder Bags, Best Seller, Duo Deals, Accessories.
- **Products (29 in the export; check the status column, some are drafts):** canvas totes, leather totes (Windsor, Aira, Cyme), croc-leather handbags, shoulder bags (Bloom, Sienna, plain colors), Nora crossbody, accessories (wallet, heart charm, cherry keychain), bundles (Bag Charm Bundle, Day & Night, Office to Weekend, Duo Deal).
- **Price range:** bags Rs 2,599 – 3,299; bundles Rs 1,399 – 4,999; accessories Rs 245 – 495.
- **Variants:** one color option per product (each color is its own product), no sizes.
- **Offers in use:** WELCOME10 (10% off above Rs 3,499), BUNDLE15 (15% off bundles), bank-transfer discount with free charm, free Cherry Charm above Rs 3,999.

## 8. Design tokens (copy into the React app)

```css
:root {
  --plum: #7b1e3a;
  --plum-deep: #3a0a1a;
  --blush: #fddde8;
  --blush-soft: #fff0f6;
  --rose: #f4adc3;
  --rose-light: #f9b8cc;
  --cream: #fdf8f5;
  --sand: #ede0d7;
  --tan: #9b6b4a;
  --ink: #1a1a1a;
  --white: #ffffff;
  --star: #f5a623;

  --font-heading: 'Cormorant Garamond', Georgia, serif;
  --font-body: 'DM Sans', system-ui, sans-serif;

  --radius-card: 10px;
  --radius-popover: 14px;
  --radius-input: 4px;
  --radius-pill: 100px;

  --container: 1280px;
  --section-gap: clamp(48px, 7vw, 96px);
}
```

## 9. What to improve on the React version

Things visible on the current Shopify store that the rebuild should do better:

- **Empty "You may also like" row** on product pages (blank gray boxes): render real related products.
- **Mobile screenshot of the home page was unavailable in this review.** Check the mobile layout of the hero, product grids and sticky add-to-cart on real phones before launch.
- **Hero watermark text ("The Bags")** is cut off behind the product card: fix its position or size.
- **Category tiles:** watermark words ("SHOULDER", "ACCESSORIES") overflow or clip in the 4-tile row: shrink the type or wrap.
- **Bundle Offers row** shows a single card with a lot of empty space: use a 2–3 item row, or a full-width banner.
- **Bundle products have no image** in Shopify (Day & Night, Office to Weekend, Duo Deal): create bundle visuals before launch.
- **Product-page spec pills** have uneven heights and spacing: make them one consistent component.
- **Section headings:** "Best Selling Articles" reads oddly: "Best Sellers" is clearer.
