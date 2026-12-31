import { Link } from 'react-router-dom'
import { BANK_DISCOUNT, DELIVERY, FREE_DELIVERY_CODES, PROMO, SHIPPING, STORE, MIN_ORDER } from '../config'
import { promoOn } from '../lib/pricing'
import { formatPrice } from '../lib/format'

const email = <a href={`mailto:${STORE.email}`}>{STORE.email}</a>

// Shipping and returns follow the policies already published on the Shopify store.
// Privacy and terms are written for this website and should be read through by the owner.
export const POLICIES = {
  shipping: {
    title: 'Shipping Policy',
    updated: 'December 28, 2026',
    body: (
      <>
        <p>At {STORE.name}, we strive to deliver your order safely and on time.</p>
        <h2>Delivery time</h2>
        <p>Orders are processed within {DELIVERY.processingDays} business days. Delivery across Pakistan typically takes <strong>{DELIVERY.transitDays} business days after dispatch</strong>.</p>
        <h2>Shipping charges</h2>
        {PROMO.freeDelivery && promoOn(PROMO) && <p><strong>{PROMO.name}: free delivery on any order with a bag until {PROMO.endsLabel}.</strong> The usual charges below apply after that.</p>}
        <p>Shipping is a flat <strong>{formatPrice(SHIPPING.flatRate)}</strong> per order. Orders of <strong>{formatPrice(SHIPPING.freeShippingThreshold)} or more</strong> ship free, and so do orders placed with code <strong>{FREE_DELIVERY_CODES[0]}</strong>.</p>
        <p>The minimum order is <strong>{formatPrice(MIN_ORDER)}</strong>, not counting delivery.</p>
        <h2>Coverage</h2>
        <p>We ship to all cities and towns across Pakistan, including Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar and Quetta.</p>
        <h2>Payment on delivery</h2>
        <p>Cash on Delivery is available on all orders, and you can open your parcel and check it before you pay. If you choose bank transfer, {BANK_DISCOUNT.percent > 0 && <>you get <strong>{BANK_DISCOUNT.percent}% off your items</strong> (delivery not included) and </>}we dispatch your order once your payment is confirmed.</p>
        <h2>Order tracking</h2>
        <p>Once your order is dispatched, you will receive a tracking number via WhatsApp or email.</p>
        <h2>Please check your details</h2>
        <p>Make sure your delivery address and contact number are correct when you order. We are not responsible for delays caused by incorrect addresses or courier issues.</p>
        <p>Questions? <Link to="/contact">Contact us</Link>.</p>
      </>
    ),
  },
  returns: {
    title: 'Returns and Exchange Policy',
    updated: 'December 28, 2026',
    body: (
      <>
        <p>You can ask for an exchange within <strong>7 days</strong> of delivery. The product must be unused and in its original packaging.</p>
        <h2>Damaged, wrong or missing items</h2>
        <p>If your order arrives damaged, something is missing, or we sent the wrong product, choose the same product again (or the missing item), or a voucher of the same price.</p>
        <h2>Changed your mind?</h2>
        <p>You can exchange for another colour or product (paying any difference in price), or take a voucher of the same price. <strong>You pay the courier charges.</strong></p>
        <p>We do not offer cash refunds for returns.</p>
        <h2>How to request it</h2>
        <p>Send us your order number and photos of what you received on WhatsApp or at {email}.</p>
      </>
    ),
  },
  privacy: {
    title: 'Privacy Policy',
    updated: 'December 26, 2026',
    body: (
      <>
        <p>This policy explains what personal information {STORE.name} collects when you use this website, how we use it, and the choices you have.</p>
        <h2>What we collect</h2>
        <ul>
          <li><strong>When you place an order:</strong> your name, mobile number, email (optional), delivery address, city, order notes, the items you ordered and your chosen payment method.</li>
          <li><strong>If you start checkout but do not finish:</strong> the details you have typed and the items in your cart, so we can contact you to help complete the order. Ask us and we will delete them.</li>
          <li><strong>When you write a review:</strong> your name, rating, comment and any photos you upload.</li>
          <li><strong>When you browse:</strong> pages viewed, products viewed or added to cart, and basic device and browser information, through analytics and advertising tools (see below).</li>
          <li><strong>When you contact us:</strong> whatever you send us by WhatsApp, email or Instagram.</li>
        </ul>
        <p>We do not collect card numbers. We accept Cash on Delivery and bank transfer, so no card payment happens on this site.</p>
        <h2>How we use it</h2>
        <ul>
          <li>To confirm, pack, ship and deliver your order, and to contact you about it.</li>
          <li>To send you an order confirmation by email, if you gave us your email.</li>
          <li>To handle returns, exchanges and support requests.</li>
          <li>To display your review on the site after we approve it. Reviews show only your first name and the initial of your last name.</li>
          <li>To understand how the site is used and to show our ads to people who may be interested in our bags.</li>
          <li>To prevent spam and fraud.</li>
        </ul>
        <h2>Who we share it with</h2>
        <ul>
          <li><strong>Delivery partners (couriers)</strong> receive your name, phone number and address so they can deliver your parcel.</li>
          <li><strong>Google</strong> (Google Sheets, Apps Script and Gmail) stores our order and review records and sends order emails.</li>
          <li><strong>Cloudinary</strong> stores photos you upload with a review.</li>
          <li><strong>Vercel</strong> hosts this website.</li>
          <li><strong>Meta (Facebook and Instagram) and Google Analytics</strong>, when enabled, receive information about which pages and products you view, items added to cart and completed orders (product, value and order number). We do not send them your name, phone number or address.</li>
        </ul>
        <p>We do not sell your personal information.</p>
        <h2>Cookies</h2>
        <p>The analytics and advertising tools above use cookies or similar technologies. You can block or delete cookies in your browser settings, or use your Meta and Google ad settings to limit personalised ads. Your shopping cart is saved in your own browser (local storage) so it is still there when you return.</p>
        <h2>How long we keep it</h2>
        <p>We keep order records for as long as we need them to run the business, handle returns and meet legal obligations. You can ask us to delete your information at any time (see below).</p>
        <h2>Your choices</h2>
        <p>You can ask us to show you, correct or delete the personal information we hold about you, or to remove a review or photo you posted. Email {email} and we will respond within a reasonable time.</p>
        <h2>Children</h2>
        <p>This website is not intended for children, and we do not knowingly collect their personal information.</p>
        <h2>Changes</h2>
        <p>We may update this policy. The date at the top shows when it last changed.</p>
        <h2>Contact</h2>
        <p>Questions about privacy? Email {email} or message us on WhatsApp at {STORE.phoneDisplay}.</p>
      </>
    ),
  },
  terms: {
    title: 'Terms of Service',
    updated: 'December 28, 2026',
    body: (
      <>
        <p>By using this website and placing an order, you agree to these terms. {STORE.name} is the seller.</p>
        <h2>Orders</h2>
        <p>When you place an order we send you a confirmation and contact you by phone or WhatsApp to confirm the details. We may cancel or decline an order if an item is out of stock, the details are incomplete or we cannot reach you. If we cancel a paid order we will refund the payment in full.</p>
        <h2>Prices and payment</h2>
        <p>All prices are in Pakistani Rupees (PKR). We accept Cash on Delivery and bank transfer. For bank transfers, your order is dispatched after we confirm your payment. We may correct pricing mistakes; if that affects an order you have placed, we will contact you before shipping.</p>
        <h2>Delivery</h2>
        <p>Delivery is described in our <Link to="/policies/shipping">Shipping Policy</Link>. Delivery times are estimates, not guarantees.</p>
        <h2>Returns and exchanges</h2>
        <p>You can ask for an exchange within 7 days of delivery, as set out in our <Link to="/policies/returns">Returns and Exchange Policy</Link>.</p>
        <h2>Product information</h2>
        <p>We try to show our bags as accurately as possible. Colours can look slightly different on different screens, and sizes may vary a little because items are made by hand or in batches.</p>
        <h2>Customer reviews and photos</h2>
        <p>When you submit a review or photo you confirm it is your own honest experience and that you have the right to share it. You allow us to display it on this website and in our marketing, for example on Instagram. We may decline or remove reviews that are abusive, unrelated or misleading.</p>
        <h2>Acceptable use</h2>
        <p>Please do not misuse the site, including sending false orders, spam or attempting to disrupt it.</p>
        <h2>Liability</h2>
        <p>To the extent allowed by law, our liability for any order is limited to the amount you paid for it.</p>
        <h2>Governing law</h2>
        <p>These terms are governed by the laws of Pakistan.</p>
        <h2>Contact</h2>
        <p>Questions? Email {email} or WhatsApp {STORE.phoneDisplay}.</p>
      </>
    ),
  },
}
