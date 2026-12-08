// Page frame after login: top bar, and a side menu that only lists the pages
// of the user's role. On phones the menu folds into a toggle.
import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { navItemsFor } from '../config/navigation'
import { ROLE_LABEL } from '../constants/roles'

export default function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const items = navItemsFor(user)

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell">
      <header className="app-topbar navbar navbar-dark px-3">
        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-sm btn-outline-light d-lg-none"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            ☰
          </button>
          <span className="navbar-brand mb-0 fw-semibold">TSDPMS</span>
        </div>
        <div className="d-flex align-items-center gap-3 text-white">
          <div className="text-end lh-sm d-none d-sm-block">
            <div className="fw-semibold">{user.full_name}</div>
            <small className="opacity-75">
              {ROLE_LABEL[user.role]}
              {user.department ? ` · ${user.department}` : ''}
            </small>
          </div>
          <button type="button" className="btn btn-sm btn-light" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </header>

      <div className="app-body">
        <nav className={`app-sidebar ${menuOpen ? 'open' : ''}`} aria-label="Main menu">
          <ul className="nav flex-column p-2">
            {items.map((item) => (
              <li className="nav-item" key={item.path}>
                <NavLink
                  to={item.path}
                  end
                  className="nav-link"
                  onClick={() => setMenuOpen(false)}
                >
                  <span className="me-2" aria-hidden="true">{item.icon}</span>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
