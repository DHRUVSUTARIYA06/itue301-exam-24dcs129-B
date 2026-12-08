import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Stethoscope,
  X,
} from 'lucide-react'
import { useAuth } from '../context/auth-context.js'
import { useToast } from '../context/toast-context.js'
import { getInitials } from '../utils/appointments.js'

const NAV_ITEMS = [
  { to: '/book', label: 'Book Appointment', icon: CalendarDays },
  { to: '/my-appointments', label: 'My Appointments', icon: ClipboardList },
]

function navClass({ isActive }) {
  return `nav-link${isActive ? ' active' : ''}`
}

export default function NavBar() {
  const { user, role, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const items =
    role === 'doctor'
      ? [...NAV_ITEMS, { to: '/doctor', label: 'Doctor Panel', icon: LayoutDashboard }]
      : NAV_ITEMS

  const handleLogout = () => {
    logout()
    toast.info('Signed out', 'You have been logged out of MediSlot.')
    navigate('/', { replace: true })
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={role === 'doctor' ? '/doctor' : '/book'} className="brand" aria-label="MediSlot home">
          <span className="brand-mark">
            <Stethoscope size={22} />
          </span>
          <span className="brand-text">
            <span className="brand-name">
              Medi<span>Slot</span>
            </span>
            <span className="brand-sub">Clinic Suite</span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Primary">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} className={navClass}>
              <item.icon size={17} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-user">
          <div className="nav-user-meta">
            <span className="nav-user-name">{user?.name ?? 'Guest'}</span>
            <span className="nav-user-role">{role ?? 'visitor'}</span>
          </div>
          <span className="avatar" title={user?.name ?? 'Guest'}>
            {getInitials(user?.name) || 'U'}
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm nav-desktop-user"
            onClick={handleLogout}
          >
            <LogOut size={15} />
            Logout
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon nav-toggle"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <div className={`nav-mobile${open ? ' open' : ''}`}>
        <div className="nav-mobile-inner">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={navClass}
              onClick={() => setOpen(false)}
            >
              <item.icon size={17} />
              {item.label}
            </NavLink>
          ))}
          <div className="nav-mobile-user">
            <span className="avatar">{getInitials(user?.name) || 'U'}</span>
            <div className="nav-user-meta">
              <span className="nav-user-name">{user?.name ?? 'Guest'}</span>
              <span className="nav-user-role">{role ?? 'visitor'}</span>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              <LogOut size={15} />
              Logout
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
