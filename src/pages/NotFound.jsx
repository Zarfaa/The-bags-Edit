import { Link } from 'react-router-dom'
import { useSeo } from '../lib/useSeo'
import { noindexMeta } from '../lib/seo'
export default function NotFound() {
  useSeo({ ...noindexMeta('Page not found'), path: '/' })
  return <section className="container section center"><h1 className="page-title">Page not found</h1><Link to="/" className="btn btn-plum">Back home</Link></section>
}
