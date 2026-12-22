import { Link, useParams } from 'react-router-dom'
import { POLICIES } from '../data/policies'
import { useSeo } from '../lib/useSeo'
import { noindexMeta, staticMeta } from '../lib/seo'

export default function Policy() {
  const { slug } = useParams()
  const policy = POLICIES[slug]
  useSeo(policy ? staticMeta(`policies/${slug}`) : noindexMeta('Page not found'))
  if (!policy) return <section className="container section center"><h1 className="page-title">Page not found</h1><Link to="/" className="btn btn-plum">Back home</Link></section>
  return (
    <section className="container section narrow prose">
      <h1 className="page-title">{policy.title}</h1>
      <p className="muted small">Last updated: {policy.updated}</p>
      {policy.body}
      <nav className="policy-nav" aria-label="Other policies">
        {Object.entries(POLICIES).filter(([k]) => k !== slug).map(([k, p]) => <Link key={k} to={`/policies/${k}`}>{p.title}</Link>)}
      </nav>
    </section>
  )
}
