// UC01 Login (wireframe: Figure 4.42). One login page for every role.
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage } from '../api/client'
import { canOpen } from '../config/navigation'

// Return to the page the user was on before the session ended, if this user
// is allowed to open it; otherwise go to the dashboard.
function targetFor(user, from) {
  return from && canOpen(user, from) ? from : '/dashboard'
}

export default function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const from = location.state?.from?.pathname
  const expired = Boolean(location.state?.expired)

  if (user) return <Navigate to={targetFor(user, from)} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (!identifier.trim() || !password) {
      setError('Please enter your email or ID and your password.')
      return
    }
    setSubmitting(true)
    try {
      const loggedIn = await login(identifier.trim(), password)
      navigate(targetFor(loggedIn, from), { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="login-page d-flex align-items-center justify-content-center min-vh-100 p-3">
      <div className="card shadow-sm login-card">
        <div className="card-body p-4 p-sm-5">
          <div className="text-center mb-4">
            <img src="/favicon.svg" alt="" width="56" height="56" className="mb-3" />
            <h1 className="h4 mb-1">TSDPMS</h1>
            <p className="text-secondary small mb-0">TARUMT Student Discipline and Penalty Management System</p>
          </div>

          {expired && !error && (
            <div className="alert alert-warning py-2 small" role="status">
              Your session has ended. Please log in again.
            </div>
          )}

          {error && (
            <div className="alert alert-danger py-2 small" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label htmlFor="identifier" className="form-label">
                Email or ID
              </label>
              <input
                id="identifier"
                className="form-control"
                autoComplete="username"
                placeholder="Student ID, staff ID or email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoFocus
              />
            </div>

            <div className="mb-4">
              <label htmlFor="password" className="form-label">
                Password
              </label>
              <div className="input-group">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setShowPassword((show) => !show)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary w-100" disabled={submitting}>
              {submitting ? 'Logging in…' : 'Log in'}
            </button>
          </form>

          <p className="text-secondary small text-center mt-4 mb-0">
            Forgot your password? Please contact the administrator to reset it.
          </p>
        </div>
      </div>
    </div>
  )
}
