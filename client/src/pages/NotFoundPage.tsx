import { Link } from 'react-router-dom'
import { LogoMark } from '../components/Logo'

export function NotFoundPage() {
  return (
    <div className="not-found">
      <LogoMark size={64} />
      <h1>This page is missing</h1>
      <p className="muted">It may have been torn out of the journal, or the link is wrong.</p>
      <Link to="/home" className="btn btn-primary">
        Back to my journal
      </Link>
    </div>
  )
}
