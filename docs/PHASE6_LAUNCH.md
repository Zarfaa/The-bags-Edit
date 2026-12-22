# Phase 6: Launch checklist (Vercel)

Do the steps in order. Each one says what you should see when it worked. Total time: about 1 to 2 hours.

## A. Before you deploy (one-off set-up)

1. **Apps Script:** follow `docs/PHASE3_SETUP.md`. Result: you have a web app URL ending in `/exec`.
2. **Cloudinary:** done (cloud name `gnzhexro`, preset `tbe_reviews`, unsigned).
3. **Bank details:** open `src/config.js`, fill in the `BANK` block (bank name, account title, account number/IBAN, and any JazzCash/Easypaisa number). Commit it. Until then bank transfer shows nothing for customers to pay into.
4. **Facebook page link (optional):** paste it into `STORE.facebook` in `src/config.js`.

## B. Deploy on Vercel (free Hobby plan)

1. Go to <https://vercel.com>, sign up with **Continue with GitHub**.
2. **Add New > Project**, pick `Zarfaa/The-bags-Edit`, click **Import**.
3. Framework Preset should say **Vite**. Leave Build Command (`npm run build`) and Output Directory (`dist`) as they are.
4. Open **Environment Variables** and add these (names exact):

| Name | Value |
| --- | --- |
| `VITE_ORDERS_API_URL` | your Apps Script `/exec` URL |
| `VITE_CLOUDINARY_CLOUD_NAME` | `gnzhexro` |
| `VITE_CLOUDINARY_PRESET` | `tbe_reviews` |
| `VITE_SITE_URL` | your Vercel address for now, e.g. `https://the-bags-edit.vercel.app` (no trailing slash) |
| `VITE_META_PIXEL_ID` | optional |
| `VITE_GA_ID` | optional |

5. Click **Deploy**. Result: a green "Congratulations" page and a `*.vercel.app` link. Open it.
6. Whenever you change an environment variable, go to **Deployments > the latest > Redeploy**; values are baked in at build time.

Every push to `main` on GitHub now redeploys automatically.

## C. Test before anyone else sees it

On the `*.vercel.app` link, **on your own phone** (Android Chrome or iPhone Safari), ideally on mobile data:

- [ ] Home, Shop and a product page load quickly; photos appear; the menu works.
- [ ] Add 2 bags to the cart, check the total and the free-shipping message (free above Rs 3,999).
- [ ] Place a **Cash on Delivery** test order with your own phone number. Result: success page with an order number **and** an email to thebagsedit0@gmail.com **and** a new row in the Google Sheet "Orders" tab. Check the Gmail Spam folder too and mark it "Not spam" if it landed there.
- [ ] Place a **Bank transfer** test order. The success page should show your bank details.
- [ ] Post a **test review with a photo** (take a photo with the phone camera). Result: a row in the "Reviews" tab with an Approved checkbox unticked and a photo link. Tick Approved, wait about 2 minutes, refresh the product page: the review and photo appear.
- [ ] Share a product link to yourself on WhatsApp. It should show the bag photo, name and price.
- [ ] Open `/sitemap.xml` and `/robots.txt`.
- [ ] If you added Pixel/GA: check the Meta Pixel Helper and GA Realtime.

After testing: **delete the test rows** in the Sheet (or set their Status to Cancelled) so your numbers stay clean.

## D. Use your own domain (thebagsedit.shop)

A domain can only point to one site. Do this only after section C passes and you are ready for customers to land on the new site.

1. Vercel project > **Settings > Domains > Add** `thebagsedit.shop` (and `www.thebagsedit.shop`).
2. Vercel shows DNS records. At wherever your domain's DNS is managed, add them (typically an `A` record `76.76.21.21` for the root and a `CNAME` for `www` to the value Vercel shows. Always use the values Vercel displays). If the domain was bought through Shopify, change its DNS in Shopify admin > Settings > Domains.
3. Wait for Vercel to show a green tick (minutes to a few hours). HTTPS is automatic.
4. Change `VITE_SITE_URL` on Vercel to `https://thebagsedit.shop` and **Redeploy**.
5. Add the site in Google Search Console and submit `sitemap.xml` (see `docs/PHASE5_SETUP.md`).

## E. Tell people

- [ ] Instagram bio link, Facebook page button/link, WhatsApp Business profile: point to the new site.
- [ ] Meta ads (if any): update destination URLs; keep the Pixel running.
- [ ] Post once: "New website, same bags, Cash on Delivery across Pakistan."

## F. What to do with Shopify (decide after 2 to 4 weeks)

Do not cancel on launch day.

1. Run the new site for a couple of weeks with real orders and watch for problems.
2. Before changing anything, export your data from Shopify admin: products, customers, orders (Export buttons on each list). Keep the files safe.
3. Check Shopify's current plan options in Admin > Settings > Plan: they may offer a pause or cheaper plan. Choose pause/downgrade rather than delete so you can come back.
4. If your domain was bought through Shopify, keep it active or transfer it out first, otherwise the website address goes with it.

## G. Weekly routine (5 minutes)

- Open the Google Sheet: check new orders, update Status, tick Approved on good reviews.
- Run out of a bag? Set `inStock` off in the product data, or tell me and I will update it.

## If something goes wrong

| Problem | Likely cause |
| --- | --- |
| "Order simulated" or no email | `VITE_ORDERS_API_URL` empty or wrong, or you forgot to Redeploy after adding it |
| Apps Script says you must authorise | Run `setup()` once in the Apps Script editor and approve the permissions |
| Photo upload fails | Preset not unsigned, name differs from `VITE_CLOUDINARY_PRESET`, or cloud name wrong |
| Page shows 404 on refresh | `vercel.json` missing from the repo (it is included) |
| Old prices after editing products | Re-run `npm run products`, commit and push; Vercel redeploys |
