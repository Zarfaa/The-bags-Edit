import { useState } from 'react'
import { Link } from 'react-router-dom'
import ProductImage from './ProductImage'
import { inCollection } from '../lib/products'
import { formatPrice } from '../lib/format'
import { useCart } from '../context/CartContext'
import { trackAddToCart } from '../lib/analytics'

export default function PairWith({ product }) {
  const { add } = useCart()
  const [done, setDone] = useState({})
  if (product.collections.some((c) => c === 'accessories' || c === 'bundles')) return null
  const items = inCollection('accessories').filter((p) => p.inStock && p.images.length).slice(0, 3)
  if (!items.length) return null
  return (
    <section className="container section" aria-labelledby="pair-title">
      <h2 className="section-title" id="pair-title">Pair it with</h2>
      <ul className="pair-grid">
        {items.map((p) => (
          <li key={p.id} className="pair-card">
            <Link to={`/products/${p.handle}`} className="pair-img"><ProductImage product={p} /></Link>
            <div className="pair-info">
              <Link to={`/products/${p.handle}`}><h3>{p.title}</h3></Link>
              <p className="price"><span>{formatPrice(p.price)}</span>{p.compareAtPrice && <s>{formatPrice(p.compareAtPrice)}</s>}</p>
              <button className="btn btn-outline" onClick={() => { add(p.handle, 1); trackAddToCart(p, 1); setDone((d) => ({ ...d, [p.id]: true })) }}>{done[p.id] ? 'Added ✓' : 'Add to cart'}</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
