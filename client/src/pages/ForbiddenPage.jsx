import { Link } from 'react-router-dom'

export default function ForbiddenPage() {
  return (
    <div className="text-center py-5">
      <h1 className="display-6">403</h1>
      <p className="text-secondary">You do not have permission to open this page.</p>
      <Link to="/dashboard" className="btn btn-primary">
        Back to dashboard
      </Link>
    </div>
  )
}
