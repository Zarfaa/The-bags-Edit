import { useSeo } from '../lib/useSeo'
import { staticMeta } from '../lib/seo'
import { STORE } from '../config'

export default function Contact() {
  useSeo(staticMeta('contact'))
  const wa = `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent('Hi! I have a question about The Bags Edit.')}`
  return (
    <section className="container section narrow">
      <h1 className="page-title center">Get in touch</h1>
      <p className="lead center" style={{ margin: '0 auto 32px' }}>Questions about a bag, your order or delivery? We would love to hear from you.</p>
      <div className="contact-grid">
        {STORE.whatsapp && (
          <a className="contact-card" href={wa} target="_blank" rel="noreferrer">
            <strong>WhatsApp</strong><span>{STORE.phoneDisplay}</span><small>Fastest way to reach us</small>
          </a>
        )}
        <a className="contact-card" href={`mailto:${STORE.email}`}><strong>Email</strong><span>{STORE.email}</span><small>For orders, returns and anything else</small></a>
        <a className="contact-card" href={STORE.instagram} target="_blank" rel="noreferrer"><strong>Instagram</strong><span>{STORE.instagramHandle}</span><small>New arrivals and customer photos</small></a>
        {STORE.facebook && <a className="contact-card" href={STORE.facebook} target="_blank" rel="noreferrer"><strong>Facebook</strong><span>The Bags Edit</span><small>Follow us for updates</small></a>}
      </div>
      <p className="center muted" style={{ marginTop: 28 }}>{STORE.hours}. {STORE.replyTime}</p>
    </section>
  )
}
