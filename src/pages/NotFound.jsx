import { Link } from 'react-router-dom'
export default function NotFound() {
  return <section className="container section center"><h1 className="page-title">Page not found</h1><Link to="/" className="btn btn-plum">Back home</Link></section>
}
