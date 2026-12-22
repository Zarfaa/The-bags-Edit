# Phase 3 setup: receive orders in a Google Sheet and by email

Takes about 10 minutes. Everything is free. You need the Gmail account you want order alerts sent to.

## 1. Create the Sheet and paste the script

1. Go to <https://sheets.new> and name the spreadsheet **The Bags Edit Orders**.
2. Open **Extensions > Apps Script**.
3. Delete the sample code, then paste the whole contents of `apps-script/Code.gs`.
4. At the top of the script, check `OWNER_EMAIL` (new-order alerts go here). Optionally fill `BANK_DETAILS` (shown in bank-transfer confirmation emails to customers).
5. Click **Save** (disk icon).

## 2. Authorise it

1. In the function dropdown at the top choose **setup**, then click **Run**.
2. Google asks for permission: **Review permissions**, choose your account, **Advanced > Go to project (unsafe)**, **Allow**. (It says "unsafe" only because you wrote the script yourself and it isn't verified by Google.)
3. A test email "order alerts are set up" should arrive, and an **Orders** tab with headers appears in the Sheet.

## 3. Deploy as a web app

1. **Deploy > New deployment**, click the gear icon, choose **Web app**.
2. Description: `orders`. **Execute as: Me**. **Who has access: Anyone**.
3. **Deploy** and copy the **Web app URL** (it ends in `/exec`).

> Whenever you change `Code.gs` later, use **Deploy > Manage deployments > edit (pencil) > Version: New version > Deploy**. The URL stays the same.

## 4. Connect the website

- **Vercel:** Project > Settings > Environment Variables, add `VITE_ORDERS_API_URL` = the web app URL, for Production (and Preview), then redeploy.
- **Locally:** copy `.env.example` to `.env.local` and set the same variable, then restart `npm run dev`.

## 5. Test

1. Open the web app URL in a browser. You should see `{"ok":true,...}`.
2. Place a test order on the site (use your own phone number and email).
3. Within a minute: a row appears in **Orders**, an alert email arrives, and (because you typed an email) a customer confirmation arrives.
4. Delete the test row.

## How it works

- **Bag + accessory deal:** when an order has at least one bag and one accessory, every accessory is 10% off. The server recalculates it (`BUNDLE_DISCOUNT_PERCENT` in `Code.gs`, `BUNDLE_DISCOUNT` in `src/config.js`; keep both the same, 0 turns it off). The Orders sheet has a **Discount** column at the far right (column Q), and the order emails show a "Bag + accessory deal" line. If your Orders sheet already exists, redeploy the script and the new column heading is added automatically.
- Orders are checked on the server again (name, phone, address, items). The server **recalculates the total** from item prices and shipping rules. If the total the website sent differs, the row's **Flags** column says `TOTAL MISMATCH`, so check it before confirming the order.
- A double-click or retry within 60 seconds returns the first order instead of creating a duplicate.
- The same phone number can place at most 5 orders per hour.
- If an email fails to send (for example the daily Gmail limit), the order is still saved and the row's **Flags** column says so.
- Use the **Status** column (New, Confirmed, Shipped, Delivered, Cancelled) to track each order.

## Keep in sync

Shipping rules exist in two places: `src/config.js` (the website) and `CONFIG` at the top of `apps-script/Code.gs`. If you change `FLAT_SHIPPING` or `FREE_SHIPPING_ABOVE`, change both and redeploy the script.

## Limits

Free Gmail accounts can send about 100 emails per day through Apps Script, which is far above your order volume. Customers placing orders never see your Sheet or email address.
