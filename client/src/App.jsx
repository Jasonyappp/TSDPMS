// All routes. Pages listed in config/navigation.js get a route automatically,
// guarded by the roles in that list. When a real page is ready, add it to
// PAGES below and it replaces the "coming soon" placeholder.
import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import ProtectedRoute from './components/ProtectedRoute'
import { NAV_ITEMS } from './config/navigation'
import ComingSoonPage from './pages/ComingSoonPage'
import DashboardPage from './pages/DashboardPage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'

// path -> page component
const PAGES = {
  '/dashboard': DashboardPage,
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />

          {NAV_ITEMS.map((item) => {
            const Page = PAGES[item.path]
            return (
              <Route key={item.path} element={<ProtectedRoute roles={item.roles} department={item.department} />}>
                <Route path={item.path} element={Page ? <Page /> : <ComingSoonPage item={item} />} />
              </Route>
            )
          })}

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
