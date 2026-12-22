import { useMemo } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { inCollection } from '../lib/products'
import { noindexMeta } from '../lib/seo'
import { COLLECTIONS } from '../config'
import { useSeo } from '../lib/useSeo'
import { collectionMeta } from '../lib/seo'
import { SITE_URL } from '../lib/site'

export default function Shop() {
  const { handle = 'all' } = useParams()
  const [params, setParams] = useSearchParams()
  const q = (params.get('q') || '').trim().toLowerCase()
  const sort = params.get('sort') || 'featured'
  const col = COLLECTIONS.find((c) => c.handle === handle)
  const meta = collectionMeta(handle, SITE_URL, inCollection(handle))
  useSeo(q && meta ? { ...meta, noindex: true } : meta || { ...noindexMeta('Collection not found'), path: '/shop' })

  const list = useMemo(() => {
    let items = inCollection(handle).filter((p) => !q || `${p.title} ${p.tags.join(' ')}`.toLowerCase().includes(q))
    items = [...items]
    if (sort === 'low') items.sort((a, b) => a.price - b.price)
    else if (sort === 'high') items.sort((a, b) => b.price - a.price)
    else items.sort((a, b) => Number(b.bestseller) - Number(a.bestseller) || Number(b.inStock) - Number(a.inStock))
    return items
  }, [handle, q, sort])

  if (!col) return <section className="container section"><h1>Collection not found</h1><Link to="/shop" className="btn btn-plum">Shop all</Link></section>

  const set = (k, v) => { const n = new URLSearchParams(params); v ? n.set(k, v) : n.delete(k); setParams(n, { replace: true }) }

  return (
    <section className="container section">
      <h1 className="page-title">{q ? `Results for “${params.get('q')}”` : col.title}</h1>
      <div className="chips" role="tablist" aria-label="Collections">
        {COLLECTIONS.map((c) => (
          <Link key={c.handle} to={c.handle === 'all' ? '/shop' : `/collections/${c.handle}`} className={`chip ${c.handle === handle ? 'on' : ''}`}>{c.title.replace(' & Accessories', '')}</Link>
        ))}
      </div>
      <div className="toolbar">
        <span className="muted">{list.length} product{list.length === 1 ? '' : 's'}</span>
        <label>
          <span className="sr">Sort by</span>
          <select value={sort} onChange={(e) => set('sort', e.target.value === 'featured' ? '' : e.target.value)}>
            <option value="featured">Featured</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </label>
      </div>
      {list.length ? (
        <div className="grid">{list.map((p, i) => <ProductCard key={p.id} product={p} eager={i < 4} />)}</div>
      ) : (
        <p className="center muted">No products found. <Link to="/shop" className="link-arrow">Clear search</Link></p>
      )}
    </section>
  )
}
