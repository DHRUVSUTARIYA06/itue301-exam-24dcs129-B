import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Building2,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  ShieldCheck,
  Star,
  Stethoscope,
  UserPlus,
  Users,
  Video,
} from 'lucide-react'
import Spinner from '../components/Spinner.jsx'
import { useAuth } from '../context/auth-context.js'
import { useToast } from '../context/toast-context.js'
import {
  adminCreateDoctor,
  adminUpdateDoctor,
  fetchAdminOverview,
  fetchDoctors,
} from '../services/medislotApi.js'
import {
  formatCurrency,
  formatDate,
  statusClass,
  statusLabel,
} from '../utils/appointments.js'

const SPECIALIZATIONS = [
  'General Physician',
  'Cardiologist',
  'Dermatologist',
  'Dentist',
  'Neurologist',
  'Orthopedic',
  'Pediatrician',
]

export default function AdminPanel() {
  const { logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const activeTab = searchParams.get('tab') || 'overview'

  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalAppointments: 0,
    todayAppointments: 0,
    totalDoctors: 0,
    totalPatients: 0,
  })
  const [todayAppointments, setTodayAppointments] = useState([])
  const [allAppointments, setAllAppointments] = useState([])
  const [doctors, setDoctors] = useState([])

  const [docForm, setDocForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    specialization: 'General Physician',
    consultationFee: '800',
    availability: 'Mon – Fri · 9:00 AM – 1:00 PM',
    location: 'Main Clinic',
    isAvailable: true,
  })
  const [creatingDoctor, setCreatingDoctor] = useState(false)

  const loadData = async () => {
    const [overview, docList] = await Promise.all([
      fetchAdminOverview(),
      fetchDoctors(),
    ])
    setStats(overview.stats)
    setTodayAppointments(overview.todayAppointments)
    setAllAppointments(overview.allAppointments)
    setDoctors(docList)
  }

  useEffect(() => {
    let active = true
    Promise.all([fetchAdminOverview(), fetchDoctors()])
      .then(([overview, docList]) => {
        if (!active) return
        setStats(overview.stats)
        setTodayAppointments(overview.todayAppointments)
        setAllAppointments(overview.allAppointments)
        setDoctors(docList)
      })
      .catch((err) => {
        if (!active) return
        if (err?.status === 401) {
          logout()
          navigate('/', { replace: true })
          return
        }
        toast.error(
          'Failed to load admin data',
          err instanceof Error ? err.message : 'Please try again.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [logout, navigate, toast])

  const handleAddDoctor = async (event) => {
    event.preventDefault()
    if (!/^\d{10}$/.test(docForm.phone.trim())) {
      toast.error('Invalid phone', 'Phone number must be 10 digits.')
      return
    }
    setCreatingDoctor(true)
    try {
      const created = await adminCreateDoctor({
        name: docForm.name.trim(),
        email: docForm.email.trim(),
        password: docForm.password,
        phone: docForm.phone.trim(),
        specialization: docForm.specialization,
        consultationFee: Number(docForm.consultationFee),
        availability: docForm.availability.trim(),
        location: docForm.location.trim(),
        isAvailable: docForm.isAvailable,
      })
      toast.success(
        'Doctor added',
        `${created.name} can now log in and upload their profile photo.`,
      )
      setDocForm({
        name: '',
        email: '',
        password: '',
        phone: '',
        specialization: 'General Physician',
        consultationFee: '800',
        availability: 'Mon – Fri · 9:00 AM – 1:00 PM',
        location: 'Main Clinic',
        isAvailable: true,
      })
      await loadData()
      setSearchParams({ tab: 'doctors' })
    } catch (err) {
      toast.error(
        'Could not add doctor',
        err instanceof Error ? err.message : 'Please check all fields.',
      )
    } finally {
      setCreatingDoctor(false)
    }
  }

  const handleToggleAvailability = async (doctor) => {
    try {
      const updated = await adminUpdateDoctor(doctor.id, {
        isAvailable: !doctor.isAvailable,
      })
      setDoctors((current) =>
        current.map((d) => (d.id === doctor.id ? updated : d)),
      )
      toast.success(
        'Availability updated',
        `${doctor.name} is now ${updated.isAvailable ? 'Available' : 'Unavailable'}.`,
      )
    } catch (err) {
      toast.error(
        'Update failed',
        err instanceof Error ? err.message : 'Could not update doctor.',
      )
    }
  }

  if (loading) {
    return (
      <div className="page">
        <div className="panel">
          <div className="loading-block">
            <Spinner size={28} />
            Loading admin workspace…
          </div>
        </div>
      </div>
    )
  }

  const tableRows = activeTab === 'today' ? todayAppointments : allAppointments

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <span className="eyebrow">
            <ShieldCheck size={13} />
            Admin control center
          </span>
          <h1 className="page-title">
            {activeTab === 'today'
              ? "Today's appointments"
              : activeTab === 'add-doctor'
                ? 'Add new doctor'
                : activeTab === 'doctors'
                  ? 'Manage doctors'
                  : 'Clinic overview'}
          </h1>
          <p className="page-subtitle">
            Monitor daily clinic volume, view appointments, and onboard doctors.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setSearchParams({ tab: 'add-doctor' })}
        >
          <UserPlus size={16} />
          Add Doctor
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-icon">
            <ClipboardList size={19} />
          </span>
          <div>
            <div className="stat-value">{stats.totalAppointments}</div>
            <div className="stat-label">Total Appointments</div>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon blue">
            <CalendarCheck size={19} />
          </span>
          <div>
            <div className="stat-value">{stats.todayAppointments}</div>
            <div className="stat-label">Today&apos;s Appointments</div>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon green">
            <Stethoscope size={19} />
          </span>
          <div>
            <div className="stat-value">{stats.totalDoctors}</div>
            <div className="stat-label">Total Doctors</div>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon orange">
            <Users size={19} />
          </span>
          <div>
            <div className="stat-value">{stats.totalPatients}</div>
            <div className="stat-label">Registered Patients</div>
          </div>
        </div>
      </div>

      {(activeTab === 'overview' || activeTab === 'today') && (
        <div className="panel">
          <div className="panel-toolbar">
            <div>
              <h2 className="section-title">
                {activeTab === 'today' ? "Today's schedule" : 'Recent appointments'}
              </h2>
              <p className="muted" style={{ fontSize: '13px' }}>
                {tableRows.length} appointment{tableRows.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          {tableRows.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">
                <CalendarDays size={28} />
              </span>
              <h3>No appointments found</h3>
              <p>
                {activeTab === 'today'
                  ? 'No appointments are scheduled for today.'
                  : 'Booked appointments will appear here.'}
              </p>
            </div>
          ) : (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Appointment</th>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Visit</th>
                    <th>Fee</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((appt) => (
                    <tr key={appt.id || appt.appointmentNo}>
                      <td>
                        <span className="cell-mono">{appt.appointmentNo}</span>
                      </td>
                      <td>
                        <span className="cell-primary">{appt.patientName}</span>
                      </td>
                      <td>{appt.doctorName}</td>
                      <td>{formatDate(appt.date)}</td>
                      <td>{appt.timeSlot}</td>
                      <td>
                        <span
                          className={`tag ${appt.visitType === 'video' ? 'tag-video' : 'tag-in-person'}`}
                        >
                          {appt.visitType === 'video' ? (
                            <Video size={12} />
                          ) : (
                            <Building2 size={12} />
                          )}
                          {appt.visitType === 'video' ? 'Video' : 'In-person'}
                        </span>
                      </td>
                      <td>{formatCurrency(appt.fee)}</td>
                      <td>
                        <span className={`badge ${statusClass(appt.status)}`}>
                          <span className="badge-dot" />
                          {statusLabel(appt.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'add-doctor' && (
        <div className="panel">
          <div className="panel-toolbar">
            <div>
              <h2 className="section-title">Create Doctor Account</h2>
              <p className="muted" style={{ fontSize: '13px' }}>
                The doctor can log in with these credentials and upload their profile photo from My Profile.
              </p>
            </div>
          </div>

          <form className="login-fields" onSubmit={handleAddDoctor}>
            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="adm-doc-name">
                  Full Name
                </label>
                <input
                  id="adm-doc-name"
                  className="input"
                  type="text"
                  placeholder="Dr. Rahul Patel"
                  value={docForm.name}
                  onChange={(e) => setDocForm((c) => ({ ...c, name: e.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="adm-doc-phone">
                  Phone Number (10 digits)
                </label>
                <input
                  id="adm-doc-phone"
                  className="input"
                  type="tel"
                  placeholder="9876543210"
                  value={docForm.phone}
                  onChange={(e) => setDocForm((c) => ({ ...c, phone: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="adm-doc-email">
                  Email Address
                </label>
                <input
                  id="adm-doc-email"
                  className="input"
                  type="email"
                  placeholder="doctor@medislot.com"
                  value={docForm.email}
                  onChange={(e) => setDocForm((c) => ({ ...c, email: e.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="adm-doc-pass">
                  Temporary Password (min 6 chars)
                </label>
                <input
                  id="adm-doc-pass"
                  className="input"
                  type="password"
                  placeholder="At least 6 characters"
                  value={docForm.password}
                  onChange={(e) => setDocForm((c) => ({ ...c, password: e.target.value }))}
                  required
                  minLength={6}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="adm-doc-spec">
                  Specialization
                </label>
                <select
                  id="adm-doc-spec"
                  className="select"
                  value={docForm.specialization}
                  onChange={(e) =>
                    setDocForm((c) => ({ ...c, specialization: e.target.value }))
                  }
                >
                  {SPECIALIZATIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="adm-doc-fee">
                  Consultation Fee (₹100 – ₹5,000)
                </label>
                <input
                  id="adm-doc-fee"
                  className="input"
                  type="number"
                  min="100"
                  max="5000"
                  value={docForm.consultationFee}
                  onChange={(e) =>
                    setDocForm((c) => ({ ...c, consultationFee: e.target.value }))
                  }
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="adm-doc-avail">
                  Availability Schedule
                </label>
                <input
                  id="adm-doc-avail"
                  className="input"
                  type="text"
                  value={docForm.availability}
                  onChange={(e) =>
                    setDocForm((c) => ({ ...c, availability: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="adm-doc-loc">
                  Clinic Room / Location
                </label>
                <input
                  id="adm-doc-loc"
                  className="input"
                  type="text"
                  value={docForm.location}
                  onChange={(e) => setDocForm((c) => ({ ...c, location: e.target.value }))}
                />
              </div>
            </div>

            <label className="checkbox">
              <input
                type="checkbox"
                checked={docForm.isAvailable}
                onChange={(e) =>
                  setDocForm((c) => ({ ...c, isAvailable: e.target.checked }))
                }
              />
              Available for bookings immediately
            </label>

            <div>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={creatingDoctor}
              >
                <CheckCircle2 size={16} />
                {creatingDoctor ? 'Creating doctor…' : 'Create Doctor Account'}
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'doctors' && (
        <div className="panel">
          <div className="panel-toolbar">
            <div>
              <h2 className="section-title">All Clinic Doctors</h2>
              <p className="muted" style={{ fontSize: '13px' }}>
                {doctors.length} doctor{doctors.length === 1 ? '' : 's'} registered
              </p>
            </div>
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Specialization</th>
                  <th>Fee</th>
                  <th>Rating</th>
                  <th>Availability</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {doctors.map((doc) => (
                  <tr key={doc.id}>
                    <td>
                      <div className="patient-cell">
                        <span className="patient-mini-avatar">
                          {doc.photoUrl ? (
                            <img src={doc.photoUrl} alt={doc.name} />
                          ) : (
                            <Stethoscope size={15} />
                          )}
                        </span>
                        <span className="cell-primary">{doc.name}</span>
                      </div>
                    </td>
                    <td>{doc.specialization}</td>
                    <td>{formatCurrency(doc.consultationFee)}</td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Star size={14} fill="#ea7a12" color="#ea7a12" />
                        {doc.totalRatings > 0
                          ? `${doc.averageRating.toFixed(1)} (${doc.totalRatings})`
                          : 'New'}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${doc.isAvailable ? 'status-completed' : 'status-cancelled'}`}
                      >
                        <span className="badge-dot" />
                        {doc.isAvailable ? 'Available' : 'Unavailable'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleToggleAvailability(doc)}
                      >
                        {doc.isAvailable ? 'Set Unavailable' : 'Set Available'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
