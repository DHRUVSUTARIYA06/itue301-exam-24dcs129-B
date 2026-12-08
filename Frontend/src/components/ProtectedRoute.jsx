import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/auth-context.js'

function homeForRole(role) {
  if (role === 'doctor') return '/doctor'
  if (role === 'admin') return '/admin'
  return '/book'
}

export default function ProtectedRoute({ role }) {
  const { isAuthenticated, role: currentRole } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />
  }

  if (role && currentRole !== role) {
    return <Navigate to={homeForRole(currentRole)} replace />
  }

  return <Outlet />
}
