import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Ban,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Plus,
  TrendingUp,
} from 'lucide-react'
import AppointmentCard from '../components/AppointmentCard.jsx'
import Spinner from '../components/Spinner.jsx'
import { useAuth } from '../context/auth-context.js'
import { useToast } from '../context/toast-context.js'
import {
  cancelAppointment,
  fetchMyAppointments,
  submitAppointmentReview,
} from '../services/medislotApi.js'
import { APPOINTMENT_STATUSES } from '../data/mockData.js'

const LOAD_ERROR = 'Unable to load your appointments. Please try again.'
const UPCOMING_STATUSES = ['booked', 'checked-in', 'in-consultation']

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  ...APPOINTMENT_STATUSES.map((status) => ({ value: status, label: status })),
]

const VISIT_TYPE_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'in-person', label: 'in-person' },
  { value: 'video', label: 'video' },
]

export default function MyAppointmentsPage() {
  const { user, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [visitTypeFilter, setVisitTypeFilter] = useState('all')

  useEffect(() => {
    let active = true

    fetchMyAppointments()
      .then((list) => {
        if (!active) return
        setAppointments(list)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        if (err?.status === 401) {
          logout()
          navigate('/', { replace: true })
          return
        }
        setError(LOAD_ERROR)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [logout, navigate])

  const visibleAppointments = useMemo(() => {
    return appointments.filter((appt) => {
      const statusOk = statusFilter === 'all' || appt.status === statusFilter
      const visitOk = visitTypeFilter === 'all' || appt.visitType === visitTypeFilter
      return statusOk && visitOk
    })
  }, [appointments, statusFilter, visitTypeFilter])

  const stats = useMemo(() => {
    const upcoming = appointments.filter((appt) =>
      UPCOMING_STATUSES.includes(appt.status),
    ).length
    const completed = appointments.filter((appt) => appt.status === 'completed').length
    const cancelled = appointments.filter((appt) => appt.status === 'cancelled').length
    return { total: appointments.length, upcoming, completed, cancelled }
  }, [appointments])

  const handleCancel = async (appointment) => {
    try {
      const updated = await cancelAppointment(appointment.id)
      setAppointments((current) =>
        current.map((appt) =>
          appt.id === appointment.id ? { ...appt, ...updated, id: appointment.id } : appt,
        ),
      )
      toast.success(
        'Appointment cancelled',
        `${updated?.appointmentNo || appointment.appointmentNo} has been cancelled.`,
      )
    } catch (err) {
      if (err?.status === 401) {
        logout()
        navigate('/', { replace: true })
        return
      }
      const message =
        err instanceof Error ? err.message : 'Could not cancel the appointment.'
      toast.error('Cancellation failed', message)
    }
  }

  const handleReview = async (appointment, payload) => {
    try {
      const { appointment: updated } = await submitAppointmentReview(
        appointment.id,
        payload,
      )
      setAppointments((current) =>
        current.map((appt) =>
          appt.id === appointment.id
            ? {
                ...appt,
                rating: updated?.rating ?? payload.rating,
                review: updated?.review ?? payload.review,
                ratedAt: updated?.ratedAt ?? new Date().toISOString(),
              }
            : appt,
        ),
      )
      toast.success(
        'Review submitted',
        `Thank you for rating ${appointment.doctorName}.`,
      )
    } catch (err) {
      if (err?.status === 401) {
        logout()
        navigate('/', { replace: true })
        return
      }
      const message =
        err instanceof Error ? err.message : 'Could not submit your review.'
      toast.error('Review failed', message)
      throw err
    }
  }

  const firstName = user?.name?.split(' ')[0] || 'there'
  const filtersActive = statusFilter !== 'all' || visitTypeFilter !== 'all'

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <span className="eyebrow">
            <ClipboardList size={13} />
            My care
          </span>
          <h1 className="page-title">My appointments</h1>
          <p className="page-subtitle">
            Welcome back, {firstName}. Track, manage and cancel your upcoming visits.
          </p>
        </div>
        <Link to="/book" className="btn btn-primary">
          <Plus size={17} />
          Book appointment
        </Link>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-icon">
            <ClipboardList size={19} />
          </span>
          <div>
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total appointments</div>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon blue">
            <CalendarDays size={19} />
          </span>
          <div>
            <div className="stat-value">{stats.upcoming}</div>
            <div className="stat-label">Upcoming</div>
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
        <div className="stat-card">
          <span className="stat-icon orange">
            <Ban size={19} />
          </span>
          <div>
            <div className="stat-value">{stats.cancelled}</div>
            <div className="stat-label">Cancelled</div>
          </div>
        </div>
      </div>

      <div className="filter-bar filter-bar-selects" role="group" aria-label="Filter appointments">
        <label className="filter-select-field" htmlFor="status-filter">
          <span>Status</span>
          <select
            id="status-filter"
            className="select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            {STATUS_FILTERS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="filter-select-field" htmlFor="visit-type-filter">
          <span>Visit type</span>
          <select
            id="visit-type-filter"
            className="select"
            value={visitTypeFilter}
            onChange={(event) => setVisitTypeFilter(event.target.value)}
          >
            {VISIT_TYPE_FILTERS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <div className="form-alert" role="alert" style={{ marginBottom: '18px' }}>
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="loading-block" style={{ padding: '28px' }}>
          <Spinner size={22} />
          Loading your appointments…
        </div>
      ) : visibleAppointments.length > 0 ? (
        <div className="appt-list">
          {visibleAppointments.map((appt) => (
            <AppointmentCard
              key={appt.id || appt.appointmentNo}
              id={appt.id}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorName}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              rating={appt.rating}
              review={appt.review}
              onCancel={() => handleCancel(appt)}
              onSubmitReview={(payload) => handleReview(appt, payload)}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-icon">
            {filtersActive ? <TrendingUp size={30} /> : <CalendarDays size={30} />}
          </span>
          <h3>
            {filtersActive
              ? 'No appointments match these filters'
              : 'No appointments yet'}
          </h3>
          <p>
            {filtersActive
              ? 'Try a different status or visit type, or book a new appointment.'
              : 'Book your first consultation and it will appear right here.'}
          </p>
          <Link to="/book" className="btn btn-primary">
            Book an appointment
            <ArrowRight size={16} />
          </Link>
        </div>
      )}
    </div>
  )
}
