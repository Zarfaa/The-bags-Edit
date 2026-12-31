import { Link } from 'react-router-dom'
import ProductImage from './ProductImage'
import { formatPrice } from '../lib/format'
import { saleBadge } from '../lib/badge'
import { bundleSaving } from '../lib/bundles'

export default function ProductCard({ product, eager }) {
  const bundle = bundleSaving(product)
  const was = bundle ? (bundle.save > 0 ? bundle.separate : null) : product.compareAtPrice
  const badge = saleBadge(product)
  return (
    <Link to={`/products/${product.handle}`} className="card">
      <div className="card-media">
        <ProductImage product={product} eager={eager} />
        {!product.inStock ? <span className="badge badge-dark">Sold out</span> : badge && <span className="badge badge-sale">{badge}</span>}
      </div>
      <div className="card-body">
        <h3>{product.title}</h3>
        <p className="price">
          <span>{formatPrice(product.price)}</span>
          {was && <s>{formatPrice(was)}</s>}
        </p>
        {bundle?.save > 0 && <p className="save">Save {formatPrice(bundle.save)} vs buying separately</p>}
      </div>
    </Link>
  )
}
