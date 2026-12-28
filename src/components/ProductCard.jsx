import { Link } from 'react-router-dom'
import { SALE } from '../config'
import ProductImage from './ProductImage'
import { formatPrice, discountPercent } from '../lib/format'
import { bundleSaving } from '../lib/bundles'

export default function ProductCard({ product, eager }) {
  const off = discountPercent(product.price, product.compareAtPrice)
  const bundle = bundleSaving(product)
  const was = bundle ? (bundle.save > 0 ? bundle.separate : null) : product.compareAtPrice
  return (
    <Link to={`/products/${product.handle}`} className="card">
      <div className="card-media">
        <ProductImage product={product} eager={eager} />
        {!product.inStock ? <span className="badge badge-dark">Sold out</span> : SALE.live && off > 0 && <span className="badge">Sale</span>}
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
