import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  CalendarCheck,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Star,
  Stethoscope,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../context/auth-context.js'
import { useToast } from '../context/toast-context.js'
import { getInitials } from '../utils/appointments.js'

const PATIENT_NAV = [
  { to: '/book', label: 'Book', fullLabel: 'Book Appointment', icon: CalendarDays },
  { to: '/my-appointments', label: 'Visits', fullLabel: 'My Appointments', icon: ClipboardList },
]

const DOCTOR_NAV = [
  { to: '/doctor?tab=overview', tab: 'overview', label: 'Home', fullLabel: 'Overview', icon: LayoutDashboard },
  { to: '/doctor?tab=appointments', tab: 'appointments', label: 'Visits', fullLabel: 'My Appointments', icon: ClipboardList },
  { to: '/doctor?tab=patients', tab: 'patients', label: 'Patients', fullLabel: 'Patients', icon: Users },
  { to: '/doctor?tab=reviews', tab: 'reviews', label: 'Reviews', fullLabel: 'Reviews', icon: Star },
  { to: '/doctor?tab=profile', tab: 'profile', label: 'Profile', fullLabel: 'My Profile', icon: Stethoscope },
  { to: '/doctor?tab=settings', tab: 'settings', label: 'Settings', fullLabel: 'Settings', icon: Settings },
]

const ADMIN_NAV = [
  { to: '/admin?tab=overview', tab: 'overview', label: 'Home', fullLabel: 'Overview', icon: LayoutDashboard },
  { to: '/admin?tab=today', tab: 'today', label: 'Today', fullLabel: "Today's Appointments", icon: CalendarCheck },
  { to: '/admin?tab=add-doctor', tab: 'add-doctor', label: 'Add Dr', fullLabel: 'Add Doctor', icon: UserPlus },
  { to: '/admin?tab=doctors', tab: 'doctors', label: 'Doctors', fullLabel: 'Manage Doctors', icon: Stethoscope },
]

export default function NavBar() {
  const { user, role, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const [expanded, setExpanded] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const items =
    role === 'doctor' ? DOCTOR_NAV : role === 'admin' ? ADMIN_NAV : PATIENT_NAV

  const homePath =
    role === 'doctor' ? '/doctor' : role === 'admin' ? '/admin' : '/book'

  const activeTab = new URLSearchParams(location.search).get('tab') || 'overview'

  const isItemActive = (item) => {
    if (item.tab) {
      const basePath = item.to.split('?')[0]
      return location.pathname === basePath && activeTab === item.tab
    }
    return location.pathname === item.to
  }

  const handleLogout = () => {
    logout()
    toast.info('Signed out', 'You have been logged out of MediSlot.')
    navigate('/', { replace: true })
  }

  return (
    <>
      <div className="mobile-rail-bar">
        <Link to={homePath} className="mobile-rail-brand">
          <span className="rail-logo-mark">
            <Stethoscope size={18} />
          </span>
          <span className="mobile-rail-title">MediSlot</span>
        </Link>
        <button
          type="button"
          className="rail-mobile-btn"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && (
        <div
          className="rail-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`left-rail${expanded ? ' expanded' : ''}${mobileOpen ? ' mobile-open' : ''}`}
        aria-label="Primary sidebar"
      >
        <div className="rail-top">
          <Link
            to={homePath}
            className="rail-brand"
            onClick={() => setMobileOpen(false)}
            title="MediSlot"
          >
            <span className="rail-logo-mark">
              <Stethoscope size={20} />
            </span>
            {expanded && (
              <span className="rail-brand-text">
                <strong>MediSlot</strong>
                <span>{role ? role.toUpperCase() : 'CLINIC'}</span>
              </span>
            )}
          </Link>
        </div>

        <nav className="rail-nav">
          {items.map((item) => {
            const active = isItemActive(item)
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`rail-item${active ? ' active' : ''}`}
                title={item.fullLabel}
                onClick={() => setMobileOpen(false)}
              >
                <span className="rail-item-icon">
                  <item.icon size={19} />
                </span>
                <span className="rail-item-label">
                  {expanded ? item.fullLabel : item.label}
                </span>
              </Link>
            )
          })}
        </nav>

        <div className="rail-bottom">
          <div className="rail-user" title={`${user?.name ?? 'User'} (${role})`}>
            <span className="rail-avatar">{getInitials(user?.name) || 'U'}</span>
            {expanded && (
              <div className="rail-user-meta">
                <span className="rail-user-name">{user?.name ?? 'User'}</span>
                <span className="rail-user-role">{role}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            className="rail-item rail-logout-btn"
            onClick={handleLogout}
            title="Logout"
          >
            <span className="rail-item-icon">
              <LogOut size={18} />
            </span>
            <span className="rail-item-label">Logout</span>
          </button>

          <button
            type="button"
            className="rail-toggle-btn"
            onClick={() => setExpanded((v) => !v)}
            title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {expanded ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>
      </aside>
    </>
  )
}
