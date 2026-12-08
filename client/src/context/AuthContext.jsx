// Keeps the logged-in user for the whole app (UC01 Login).
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api, { TOKEN_KEY, setUnauthorizedHandler } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // true until we know whether a saved token is still valid
  const [checking, setChecking] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)))

  // true when the user was logged out because the session ended (not by
  // clicking "Log out"), so the login page can return them to where they were.
  const [sessionExpired, setSessionExpired] = useState(false)

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setSessionExpired(false)
    setUser(null)
  }, [])

  const expireSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setSessionExpired(true)
    setUser(null)
  }, [])

  // On page load, turn a saved token back into a user (or drop it if expired).
  useEffect(() => {
    setUnauthorizedHandler(expireSession)
    if (!localStorage.getItem(TOKEN_KEY)) return
    api
      .get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => expireSession())
      .finally(() => setChecking(false))
  }, [expireSession])

  const login = useCallback(async (identifier, password) => {
    const { data } = await api.post('/auth/login', { identifier, password })
    localStorage.setItem(TOKEN_KEY, data.token)
    setSessionExpired(false)
    setUser(data.user)
    return data.user
  }, [])

  const value = useMemo(
    () => ({ user, checking, sessionExpired, login, logout }),
    [user, checking, sessionExpired, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
