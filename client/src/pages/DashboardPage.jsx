// Landing page after login. Each role sees its own shortcuts; the real
// dashboards (e.g. Student Dashboard, Figure 4.48) are built in later sprints.
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { navItemsFor } from '../config/navigation'
import { ROLE_LABEL } from '../constants/roles'

export default function DashboardPage() {
  const { user } = useAuth()
  const shortcuts = navItemsFor(user).filter((item) => item.path !== '/dashboard')

  return (
    <>
      <h1 className="h3 mb-1">Welcome, {user.full_name}</h1>
      <p className="text-secondary mb-4">
        Logged in as {ROLE_LABEL[user.role]}
        {user.student_id && ` · ${user.student_id}`}
        {user.staff_id && ` · ${user.staff_id}`}
        {user.department && ` · ${user.department}`}
      </p>

      <div className="row g-3">
        {shortcuts.map((item) => (
          <div className="col-12 col-sm-6 col-xl-4" key={item.path}>
            <Link to={item.path} className="card h-100 text-decoration-none shortcut-card">
              <div className="card-body d-flex align-items-center gap-3">
                <span className="fs-3" aria-hidden="true">{item.icon}</span>
                <div>
                  <div className="fw-semibold text-body">{item.label}</div>
                  {item.sprint && <small className="text-secondary">Coming in Sprint {item.sprint}</small>}
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </>
  )
}
