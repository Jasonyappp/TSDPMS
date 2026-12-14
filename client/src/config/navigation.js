// The side menu for each role, following the access matrix (Table 4.3).
// App.jsx also builds the routes from this list, so a page only has to be
// added here once. `sprint` marks pages that are still placeholders.
import { ROLES } from '../constants/roles'
import { SECURITY_DEPARTMENT } from '../constants/organisation'

const { ADMIN, STAFF, GUARD, STUDENT } = ROLES

export const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: '🏠', roles: [ADMIN, STAFF, GUARD, STUDENT] },

  // Administrator
  { path: '/admin/users', label: 'User Accounts', icon: '👥', roles: [ADMIN], useCase: 'UC02' },
  { path: '/admin/categories', label: 'Offence Categories', icon: '🗂️', roles: [ADMIN], useCase: 'UC03' },

  // Staff and guards
  { path: '/offences/new', label: 'Record Offence', icon: '📝', roles: [STAFF, GUARD], useCase: 'UC06' },
  { path: '/offences', label: 'Offence Records', icon: '📋', roles: [ADMIN, STAFF, GUARD], useCase: 'UC04' },
  { path: '/clamped', label: 'Clamped Vehicles', icon: '🚗', roles: [GUARD], sprint: 3, useCase: 'UC10' },
  { path: '/appeals', label: 'Review Appeals', icon: '⚖️', roles: [STAFF], sprint: 3, useCase: 'UC12' },
  { path: '/vehicles/review', label: 'Vehicle Registrations', icon: '🪪', roles: [STAFF], department: SECURITY_DEPARTMENT, sprint: 3, useCase: 'UC18' },
  { path: '/history', label: 'Student History', icon: '🔎', roles: [ADMIN, STAFF], sprint: 4, useCase: 'UC14' },
  { path: '/reports', label: 'Reports', icon: '📊', roles: [ADMIN, STAFF], sprint: 4, useCase: 'UC19' },

  // Student
  { path: '/me/offences', label: 'My Records', icon: '📋', roles: [STUDENT], sprint: 3, useCase: 'UC05' },
  { path: '/me/payments', label: 'Payments & Receipts', icon: '💳', roles: [STUDENT], sprint: 3, useCase: 'UC13' },
  { path: '/me/vehicles', label: 'My Vehicles', icon: '🚗', roles: [STUDENT], sprint: 3, useCase: 'UC17' },
  { path: '/me/notifications', label: 'Notifications', icon: '🔔', roles: [STUDENT], sprint: 3, useCase: 'UC16' },
]

// Whether the given user may open a page path.
export function canOpen(user, path) {
  return navItemsFor(user).some((item) => item.path === path)
}

// Menu items the given user may see (role, and department where needed).
export function navItemsFor(user) {
  if (!user) return []
  return NAV_ITEMS.filter(
    (item) => item.roles.includes(user.role) && (!item.department || item.department === user.department),
  )
}
