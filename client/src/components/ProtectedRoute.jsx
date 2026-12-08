// Guards a group of routes: sends guests to /login and blocks other roles.
// The server checks permissions again on every request; this only hides pages.
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ForbiddenPage from '../pages/ForbiddenPage'
import LoadingScreen from './LoadingScreen'

export default function ProtectedRoute({ roles, department }) {
  const { user, checking, sessionExpired } = useAuth()
  const location = useLocation()

  if (checking) return <LoadingScreen />
  if (!user) {
    // Remember the page only when the session ran out, not after "Log out",
    // so the next person to log in does not land on the last user's page.
    const state = sessionExpired ? { from: location, expired: true } : undefined
    return <Navigate to="/login" replace state={state} />
  }
  if (roles && !roles.includes(user.role)) return <ForbiddenPage />
  if (department && user.department !== department) return <ForbiddenPage />

  return <Outlet />
}
