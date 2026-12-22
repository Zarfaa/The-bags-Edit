# Phase 4 setup: customer photo reviews

Reviews use two free services you already have from Phase 3 (Google Sheet + Apps Script) plus **Cloudinary** for the photos.

## 1. Cloudinary: an upload preset that anyone can upload to (safely)

1. Sign in at <https://console.cloudinary.com>. Your **Cloud name** is `gnzhexro` (Settings > Product environments). Note that the environment's *display name* is a different thing from the upload preset in the next step.
2. Go to **Settings (gear icon) > Product environment settings > Upload > Upload presets > Add upload preset**.
3. Fill in:
   - **Preset name:** `tbe_reviews`
   - **Signing mode:** **Unsigned**
   - **Folder:** `reviews`
   - **Allowed formats:** `jpg,jpeg,png,webp,heic`
   - Under **Upload control** set a **max file size** of 5 MB (the website already shrinks photos to about 1 MB first).
4. Save. The cloud name and preset name are **not secrets**: the browser needs them to upload. Never share your **API secret**.

## 2. Update the Apps Script

1. Open the Sheet > **Extensions > Apps Script** and replace the code with the latest `apps-script/Code.gs`, keeping your own settings (e.g. `OWNER_EMAIL`).
2. `CLOUDINARY_CLOUD_NAME` is already set to `gnzhexro` in the script, so the server only accepts photos from your Cloudinary account.
3. Choose **setup** in the function dropdown and **Run** (creates the **Reviews** tab).
4. **Deploy > Manage deployments > pencil icon > Version: New version > Deploy.** The URL stays the same.

## 3. Connect the website

Add two more environment variables on Vercel (Project > Settings > Environment Variables), then redeploy:

| Name | Value |
|---|---|
| `VITE_CLOUDINARY_CLOUD_NAME` | `gnzhexro` |
| `VITE_CLOUDINARY_PRESET` | `tbe_reviews` |

(`VITE_ORDERS_API_URL` from Phase 3 is used for reviews too.) For local testing put the same values in `.env.local`.
Without the two Cloudinary variables the review form simply has no photo option.

## 4. Approving reviews

1. A customer submits a review. You get an email "Review to approve" with their photos.
2. Open the **Reviews** tab of your Sheet and tick the **Approved** checkbox on that row.
3. Within about 2 minutes it appears on the product page, the Reviews page and the home page.
4. To hide or remove a review later, untick **Approved**.
5. Public reviews show only first name + last initial (for example "Ayesha K."). Full names stay in your Sheet.

## Safeguards

- Nothing is public until you tick **Approved**.
- The server only accepts photo links from your Cloudinary account, and only up to 3 per review.
- The site shrinks photos on the customer's phone before upload (an 11 MB photo becomes about 1 MB), so uploads are fast and your free Cloudinary storage lasts.
- Hidden spam field, duplicate-submit protection, and a cap of 20 reviews per hour across the site.
- If Cloudinary storage ever runs low, delete old images in the Cloudinary Media Library.
