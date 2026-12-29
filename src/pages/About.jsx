import { Link } from 'react-router-dom'
import { useSeo } from '../lib/useSeo'
import { staticMeta } from '../lib/seo'
import { getProduct } from '../lib/products'
import ProductImage from '../components/ProductImage'
import { DELIVERY, SHIPPING, STORE } from '../config'
import { formatPrice } from '../lib/format'

// Brand story. Edit the wording here; it only uses facts already on the store (products, policies, promises).
export default function About() {
  useSeo(staticMeta('about'))
  const a = getProduct('brown-aira-tote-bag')
  const b = getProduct('red-nora-crossbody-bag')
  return (
    <>
      <section className="hero about-hero">
        <div className="container narrow center">
          <p className="eyebrow">Our story</p>
          <h1>Carry <em>beautifully.</em><br />Stay organised.</h1>
          <p className="lead" style={{ margin: '18px auto 0' }}>{STORE.name} is a Pakistani bag brand for university girls and working women who want one bag that looks good and works hard.</p>
        </div>
      </section>

      <section className="section container narrow prose">
        <h2>Bags that keep up with your day</h2>
        <p>Between classes, the office, errands and everything in between, a bag has to do more than look pretty. That is the idea behind {STORE.name}: stylish bags with the practical details you actually use. Roomy totes that fit your laptop, shoulder bags for lighter days, handbags for when you want something polished, and small accessories to make a bag your own.</p>
        <div className="about-pics">
          {a && <Link to={`/products/${a.handle}`}><ProductImage product={a} /><span>{a.title}</span></Link>}
          {b && <Link to={`/products/${b.handle}`}><ProductImage product={b} /><span>{b.title}</span></Link>}
        </div>
        <h2>Made for everyday life in Pakistan</h2>
        <p>We know how shopping online works here, so we keep it simple. You can pay with <strong>Cash on Delivery</strong> or bank transfer. We deliver across Pakistan {DELIVERY.transitDays} business days after dispatch, with flat {formatPrice(SHIPPING.flatRate)} shipping and free shipping on orders above {formatPrice(SHIPPING.freeShippingThreshold)}. You can open your parcel before paying on delivery, and our <Link to="/policies/returns">7-day exchange policy</Link> has you covered.</p>
        <h2>Real bags, real people</h2>
        <p>Our customers are the best part of the brand. Their photos and reviews are on our <Link to="/reviews">reviews page</Link>, and we would love to see yours too.</p>
        <p className="center"><Link to="/shop" className="btn btn-plum">Shop the collection</Link></p>
      </section>
    </>
  )
}
