import { useEffect, useMemo, useState } from 'react'
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Info,
  LayoutDashboard,
  Search,
  Stethoscope,
  Users,
  Video,
} from 'lucide-react'
import Spinner from '../components/Spinner.jsx'
import { useAuth } from '../context/auth-context.js'
import { useToast } from '../context/toast-context.js'
import { fetchAppointmentsForDoctor } from '../services/medislotApi.js'
import { APPOINTMENT_STATUSES } from '../data/mockData.js'
import {
  formatCurrency,
  formatDate,
  statusClass,
  statusLabel,
  todayISO,
} from '../utils/appointments.js'

export default function DoctorPanel() {
  const { user } = useAuth()
  const toast = useToast()

  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')

  useEffect(() => {
    let active = true
    fetchAppointmentsForDoctor(user?.name)
      .then((list) => {
        if (active) setAppointments(list)
      })
      .catch(() => {
        if (active) setAppointments([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [user?.name])

  const stats = useMemo(() => {
    const today = todayISO()
    return {
      total: appointments.length,
      today: appointments.filter((appt) => appt.date === today).length,
      waiting: appointments.filter((appt) => appt.status === 'checked-in').length,
      completed: appointments.filter((appt) => appt.status === 'completed').length,
    }
  }, [appointments])

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return appointments
    return appointments.filter(
      (appt) =>
        appt.appointmentNo.toLowerCase().includes(term) ||
        (appt.patientName ?? '').toLowerCase().includes(term) ||
        appt.timeSlot.includes(term),
    )
  }, [appointments, query])

  const handleStatusPlaceholder = () => {
    toast.info(
      'Status updates coming soon',
      'Live status changes will be connected to the API in Task 2.',
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <span className="eyebrow">
            <LayoutDashboard size={13} />
            Doctor dashboard
          </span>
          <h1 className="page-title">Appointment management</h1>
          <p className="page-subtitle">
            {user?.name ?? 'Doctor'}, review your schedule and keep every consultation on track.
          </p>
        </div>
        <span className="chip-inline">
          <Stethoscope size={15} />
          {user?.name ?? 'Doctor'}
        </span>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-icon">
            <CalendarDays size={19} />
          </span>
          <div>
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total appointments</div>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon blue">
            <Clock size={19} />
          </span>
          <div>
            <div className="stat-value">{stats.today}</div>
            <div className="stat-label">Scheduled today</div>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon teal">
            <Users size={19} />
          </span>
          <div>
            <div className="stat-value">{stats.waiting}</div>
            <div className="stat-label">Checked-in</div>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon green">
            <CheckCircle2 size={19} />
          </span>
          <div>
            <div className="stat-value">{stats.completed}</div>
            <div className="stat-label">Completed</div>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-note">
          <Info size={15} />
          Status updates are a preview placeholder — the live workflow will be wired to the API in Task 2.
        </div>

        <div className="panel-toolbar">
          <div>
            <h2 className="section-title">Today&apos;s schedule</h2>
            <p className="muted" style={{ fontSize: '13px' }}>
              {visible.length} appointment{visible.length === 1 ? '' : 's'}
            </p>
          </div>
          <div className="input-wrap" style={{ width: 'min(280px, 100%)' }}>
            <span className="input-icon">
              <Search size={17} />
            </span>
            <input
              className="input has-icon"
              type="search"
              placeholder="Search patient or appointment no."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search appointments"
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-block">
            <Spinner size={26} />
            Loading your schedule…
          </div>
        ) : visible.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">
              <CalendarDays size={30} />
            </span>
            <h3>No appointments found</h3>
            <p>
              {query
                ? 'No appointments match your search. Try a different term.'
                : 'New bookings assigned to you will appear here.'}
            </p>
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Appointment</th>
                  <th>Patient</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Visit</th>
                  <th>Status</th>
                  <th>Fee</th>
                  <th>Update status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((appt) => (
                  <tr key={appt.appointmentNo}>
                    <td>
                      <span className="cell-mono">{appt.appointmentNo}</span>
                    </td>
                    <td>
                      <span className="cell-primary">{appt.patientName}</span>
                    </td>
                    <td>{formatDate(appt.date)}</td>
                    <td>{appt.timeSlot}</td>
                    <td>
                      <span className={`tag ${appt.visitType === 'video' ? 'tag-video' : 'tag-in-person'}`}>
                        {appt.visitType === 'video' ? (
                          <Video size={12} />
                        ) : (
                          <Building2 size={12} />
                        )}
                        {appt.visitType === 'video' ? 'Video' : 'In-person'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${statusClass(appt.status)}`}>
                        <span className="badge-dot" />
                        {statusLabel(appt.status)}
                      </span>
                    </td>
                    <td>
                      <span className="cell-primary">{formatCurrency(appt.fee)}</span>
                    </td>
                    <td>
                      <select
                        className="status-select"
                        value={appt.status}
                        onChange={handleStatusPlaceholder}
                        aria-label={`Update status for ${appt.appointmentNo}`}
                      >
                        {APPOINTMENT_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {statusLabel(status)}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
