import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Building2,
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  Search,
  Star,
  Stethoscope,
  UserCheck,
  Video,
} from 'lucide-react'
import Spinner from '../components/Spinner.jsx'
import { useAuth } from '../context/auth-context.js'
import { useToast } from '../context/toast-context.js'
import {
  fetchMyDoctorAppointments,
  fetchMyDoctorProfile,
  fetchMyDoctorReviews,
  updateAppointmentStatus,
  updateMyDoctorProfile,
} from '../services/medislotApi.js'
import {
  formatCurrency,
  formatDate,
  getInitials,
  statusClass,
  statusLabel,
  todayISO,
} from '../utils/appointments.js'

const NEXT_STATUS_ACTION = {
  booked: { next: 'checked-in', label: 'Check In' },
  'checked-in': { next: 'in-consultation', label: 'Start Consultation' },
  'in-consultation': { next: 'completed', label: 'Complete' },
}

const APPOINTMENT_FILTERS = [
  { id: 'all', label: 'All Appointments' },
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
]

export default function DoctorPanel() {
  const { user, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const activeTab = searchParams.get('tab') || 'overview'
  const [doctor, setDoctor] = useState(null)
  const [appointments, setAppointments] = useState([])
  const [reviewsData, setReviewsData] = useState({
    averageRating: 0,
    totalRatings: 0,
    reviews: [],
  })
  const [loading, setLoading] = useState(true)
  const [apptFilter, setApptFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [updatingId, setUpdatingId] = useState('')

  const [profileForm, setProfileForm] = useState({
    name: '',
    specialization: '',
    consultationFee: '',
    availability: '',
    location: '',
    isAvailable: true,
  })
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([
      fetchMyDoctorAppointments(),
      fetchMyDoctorProfile(),
      fetchMyDoctorReviews(),
    ])
      .then(([apptRes, profileRes, revRes]) => {
        if (!active) return
        setAppointments(apptRes.appointments)
        const doc = profileRes.doctor || apptRes.doctor
        setDoctor(doc)
        if (doc) {
          setProfileForm({
            name: doc.name || '',
            specialization: doc.specialization || '',
            consultationFee: String(doc.consultationFee ?? ''),
            availability: doc.availability || '',
            location: doc.location || '',
            isAvailable: doc.isAvailable !== false,
          })
          setPhotoPreview(doc.photoUrl || '')
        }
        setReviewsData(revRes)
      })
      .catch((err) => {
        if (!active) return
        if (err?.status === 401) {
          logout()
          navigate('/', { replace: true })
          return
        }
        toast.error(
          'Unable to load dashboard',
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

  const stats = useMemo(() => {
    const today = todayISO()
    const pendingStatuses = new Set(['booked', 'checked-in', 'in-consultation'])
    return {
      total: appointments.length,
      today: appointments.filter(
        (appt) => String(appt.date).slice(0, 10) === today,
      ).length,
      pending: appointments.filter((appt) => pendingStatuses.has(appt.status)).length,
      completed: appointments.filter((appt) => appt.status === 'completed').length,
    }
  }, [appointments])

  const filteredAppointments = useMemo(() => {
    const today = todayISO()
    const term = query.trim().toLowerCase()
    return appointments.filter((appt) => {
      const dateStr = String(appt.date || '').slice(0, 10)
      if (apptFilter === 'today' && dateStr !== today) return false
      if (
        apptFilter === 'upcoming' &&
        !['booked', 'checked-in', 'in-consultation'].includes(appt.status)
      ) {
        return false
      }
      if (apptFilter === 'completed' && appt.status !== 'completed') return false
      if (apptFilter === 'cancelled' && appt.status !== 'cancelled') return false

      if (!term) return true
      return (
        appt.appointmentNo.toLowerCase().includes(term) ||
        (appt.patientName || '').toLowerCase().includes(term) ||
        (appt.patientPhone || '').toLowerCase().includes(term) ||
        (appt.timeSlot || '').includes(term)
      )
    })
  }, [appointments, apptFilter, query])

  const uniquePatients = useMemo(() => {
    const map = new Map()
    for (const appt of appointments) {
      const key = `${appt.patientName}-${appt.patientPhone}`
      const existing = map.get(key)
      if (!existing) {
        map.set(key, {
          name: appt.patientName,
          phone: appt.patientPhone || '—',
          photoUrl: appt.patientPhotoUrl || '',
          visits: 1,
          lastDate: appt.date,
        })
      } else {
        existing.visits += 1
      }
    }
    return Array.from(map.values())
  }, [appointments])

  const handleAdvanceStatus = async (appt) => {
    const transition = NEXT_STATUS_ACTION[appt.status]
    if (!transition) return

    setUpdatingId(appt.id)
    try {
      const updated = await updateAppointmentStatus(appt.id, transition.next)
      setAppointments((current) =>
        current.map((item) =>
          item.id === appt.id
            ? { ...item, status: updated.status || transition.next }
            : item,
        ),
      )
      toast.success(
        'Status updated',
        `${appt.appointmentNo} moved to ${statusLabel(transition.next)}.`,
      )
    } catch (err) {
      toast.error(
        'Status update failed',
        err instanceof Error ? err.message : 'Could not update status.',
      )
    } finally {
      setUpdatingId('')
    }
  }

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Invalid image', 'Only JPG, JPEG, PNG and WEBP files are allowed.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image too large', 'Profile photo must be 5 MB or smaller.')
      return
    }
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  const handleProfileSave = async (event) => {
    event.preventDefault()
    setSavingProfile(true)
    try {
      const formData = new FormData()
      formData.append('name', profileForm.name.trim())
      formData.append('specialization', profileForm.specialization.trim())
      formData.append('consultationFee', String(Number(profileForm.consultationFee)))
      formData.append('availability', profileForm.availability.trim())
      formData.append('location', profileForm.location.trim())
      formData.append('isAvailable', String(profileForm.isAvailable))
      if (photoFile) {
        formData.append('photo', photoFile)
      }

      const updatedDoc = await updateMyDoctorProfile(formData)
      setDoctor(updatedDoc)
      setPhotoFile(null)
      if (updatedDoc.photoUrl) setPhotoPreview(updatedDoc.photoUrl)
      toast.success('Profile updated', 'Your doctor profile has been saved.')
    } catch (err) {
      toast.error(
        'Update failed',
        err instanceof Error ? err.message : 'Could not update profile.',
      )
    } finally {
      setSavingProfile(false)
    }
  }

  if (loading) {
    return (
      <div className="page">
        <div className="panel">
          <div className="loading-block">
            <Spinner size={28} />
            Loading doctor dashboard…
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
        {(activeTab === 'overview' || activeTab === 'appointments') && (
          <>
            <div className="page-header" style={{ marginBottom: '20px' }}>
              <div>
                <span className="eyebrow">
                  <LayoutDashboard size={13} />
                  Doctor workspace
                </span>
                <h1 className="page-title">
                  {activeTab === 'overview' ? 'Dashboard overview' : 'My appointments'}
                </h1>
                <p className="page-subtitle">
                  Manage consultations assigned to {doctor?.name || user?.name}.
                </p>
              </div>
              <span className="chip-inline">
                <Star size={14} />
                {reviewsData.averageRating > 0
                  ? `${reviewsData.averageRating} / 5 (${reviewsData.totalRatings} reviews)`
                  : 'No reviews yet'}
              </span>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <span className="stat-icon">
                  <CalendarDays size={19} />
                </span>
                <div>
                  <div className="stat-value">{stats.total}</div>
                  <div className="stat-label">Total Appointments</div>
                </div>
              </div>
              <div className="stat-card">
                <span className="stat-icon blue">
                  <Clock size={19} />
                </span>
                <div>
                  <div className="stat-value">{stats.today}</div>
                  <div className="stat-label">Today&apos;s Appointments</div>
                </div>
              </div>
              <div className="stat-card">
                <span className="stat-icon orange">
                  <UserCheck size={19} />
                </span>
                <div>
                  <div className="stat-value">{stats.pending}</div>
                  <div className="stat-label">Pending Appointments</div>
                </div>
              </div>
              <div className="stat-card">
                <span className="stat-icon green">
                  <CheckCircle2 size={19} />
                </span>
                <div>
                  <div className="stat-value">{stats.completed}</div>
                  <div className="stat-label">Completed Appointments</div>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-toolbar">
                <div className="filter-pills">
                  {APPOINTMENT_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`filter-pill${apptFilter === f.id ? ' active' : ''}`}
                      onClick={() => setApptFilter(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <div className="input-wrap" style={{ width: 'min(260px, 100%)' }}>
                  <span className="input-icon">
                    <Search size={16} />
                  </span>
                  <input
                    className="input has-icon"
                    type="search"
                    placeholder="Search patient, phone or ID"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </div>
              </div>

              {filteredAppointments.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-icon">
                    <CalendarDays size={30} />
                  </span>
                  <h3>No appointments found</h3>
                  <p>Appointments booked with you will appear here.</p>
                </div>
              ) : (
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Appointment</th>
                        <th>Patient</th>
                        <th>Phone</th>
                        <th>Date</th>
                        <th>Time</th>
                        <th>Visit</th>
                        <th>Fee</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAppointments.map((appt) => {
                        const action = NEXT_STATUS_ACTION[appt.status]
                        return (
                          <tr key={appt.id || appt.appointmentNo}>
                            <td>
                              <span className="cell-mono">{appt.appointmentNo}</span>
                            </td>
                            <td>
                              <div className="patient-cell">
                                <span className="patient-mini-avatar">
                                  {appt.patientPhotoUrl ? (
                                    <img src={appt.patientPhotoUrl} alt={appt.patientName} />
                                  ) : (
                                    getInitials(appt.patientName) || 'P'
                                  )}
                                </span>
                                <span className="cell-primary">{appt.patientName}</span>
                              </div>
                            </td>
                            <td>{appt.patientPhone || '—'}</td>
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
                            <td>
                              <span className="cell-primary">
                                {formatCurrency(appt.fee)}
                              </span>
                            </td>
                            <td>
                              <span className={`badge ${statusClass(appt.status)}`}>
                                <span className="badge-dot" />
                                {statusLabel(appt.status)}
                              </span>
                            </td>
                            <td>
                              {action ? (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={updatingId === appt.id}
                                  onClick={() => handleAdvanceStatus(appt)}
                                >
                                  {updatingId === appt.id ? 'Saving…' : action.label}
                                </button>
                              ) : (
                                <span className="muted" style={{ fontSize: '12px' }}>
                                  —
                                </span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'patients' && (
          <div className="panel">
            <div className="panel-toolbar">
              <div>
                <h2 className="section-title">Patient Management</h2>
                <p className="muted" style={{ fontSize: '13px' }}>
                  {uniquePatients.length} patient{uniquePatients.length === 1 ? '' : 's'} consulted
                </p>
              </div>
            </div>
            {uniquePatients.length === 0 ? (
              <div className="empty-state">
                <h3>No patients yet</h3>
                <p>Patients who book appointments with you will appear here.</p>
              </div>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Patient</th>
                      <th>Phone</th>
                      <th>Total Visits</th>
                      <th>Last Visit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {uniquePatients.map((patient) => (
                      <tr key={`${patient.name}-${patient.phone}`}>
                        <td>
                          <div className="patient-cell">
                            <span className="patient-mini-avatar">
                              {patient.photoUrl ? (
                                <img src={patient.photoUrl} alt={patient.name} />
                              ) : (
                                getInitials(patient.name) || 'P'
                              )}
                            </span>
                            <span className="cell-primary">{patient.name}</span>
                          </div>
                        </td>
                        <td>{patient.phone}</td>
                        <td>{patient.visits}</td>
                        <td>{formatDate(patient.lastDate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="panel">
            <div className="panel-toolbar">
              <div>
                <h2 className="section-title">Patient Reviews &amp; Ratings</h2>
                <p className="muted" style={{ fontSize: '13px' }}>
                  Read-only patient feedback from completed consultations
                </p>
              </div>
              <span className="chip-inline">
                <Star size={15} />
                {reviewsData.averageRating} / 5 ({reviewsData.totalRatings} reviews)
              </span>
            </div>

            {reviewsData.reviews.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">
                  <Star size={28} />
                </span>
                <h3>No reviews yet</h3>
                <p>Ratings submitted by patients after completed appointments appear here.</p>
              </div>
            ) : (
              <div className="reviews-grid">
                {reviewsData.reviews.map((rev) => (
                  <article key={rev.id} className="review-card">
                    <div className="review-card-head">
                      <div>
                        <div className="cell-primary">{rev.patientName}</div>
                        <div className="muted" style={{ fontSize: '12px' }}>
                          {rev.appointmentNo} · {formatDate(rev.date)} · {rev.timeSlot}
                        </div>
                      </div>
                      <div className="star-row" aria-label={`${rev.rating} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            size={15}
                            fill={n <= rev.rating ? '#ea7a12' : 'none'}
                            color={n <= rev.rating ? '#ea7a12' : '#c6bbb0'}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="review-card-body">
                      {rev.review || 'No written comment provided.'}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="panel">
            <div className="panel-toolbar">
              <div>
                <h2 className="section-title">My Profile</h2>
                <p className="muted" style={{ fontSize: '13px' }}>
                  View your clinic profile details. Go to Settings to make changes.
                </p>
              </div>
              <span
                className={`badge ${doctor?.isAvailable !== false ? 'status-completed' : 'status-cancelled'}`}
              >
                <span className="badge-dot" />
                {doctor?.isAvailable !== false ? 'Available' : 'Unavailable'}
              </span>
            </div>

            <div className="doctor-spotlight-card" style={{ marginTop: 0 }}>
              <div className="doctor-spotlight-photo">
                {doctor?.photoUrl ? (
                  <img src={doctor.photoUrl} alt={doctor.name} />
                ) : (
                  <div className="doctor-spotlight-placeholder">
                    <Stethoscope size={32} />
                  </div>
                )}
              </div>

              <div className="doctor-spotlight-info">
                <div className="doctor-spotlight-top">
                  <div>
                    <div className="doctor-spotlight-name">
                      {doctor?.name || user?.name}
                    </div>
                    <div className="doctor-spotlight-sub">
                      {doctor?.specialization || 'Doctor'} · {doctor?.experience ?? 5} Yrs exp
                    </div>
                  </div>
                  <span className="doctor-rating-pill">
                    <Star size={14} fill="#ea7a12" color="#ea7a12" />
                    <strong>
                      {reviewsData.totalRatings > 0
                        ? reviewsData.averageRating.toFixed(1)
                        : 'New'}
                    </strong>
                    <span>({reviewsData.totalRatings} reviews)</span>
                  </span>
                </div>

                <div className="doctor-spotlight-meta">
                  <div className="spotlight-meta-item">
                    <span className="spotlight-meta-label">CONSULTATION FEE</span>
                    <span className="spotlight-meta-value">
                      {formatCurrency(doctor?.consultationFee ?? 0)}
                    </span>
                  </div>
                  <div className="spotlight-meta-divider" />
                  <div className="spotlight-meta-item">
                    <span className="spotlight-meta-label">LOCATION</span>
                    <span className="spotlight-meta-value">
                      {doctor?.location || 'Main Clinic'}
                    </span>
                  </div>
                  <div className="spotlight-meta-divider" />
                  <div className="spotlight-meta-item">
                    <span className="spotlight-meta-label">AVAILABILITY</span>
                    <span className="spotlight-meta-value">
                      {doctor?.availability || 'Mon – Fri · 9:00 AM – 1:00 PM'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="panel">
            <div className="panel-toolbar">
              <div>
                <h2 className="section-title">Practice Settings</h2>
                <p className="muted" style={{ fontSize: '13px' }}>
                  Update your profile photo, consultation fee, and booking availability.
                </p>
              </div>
            </div>

            <form className="login-fields" onSubmit={handleProfileSave}>
              <div className="photo-upload-row">
                <div className="photo-preview-circle">
                  {photoPreview ? (
                    <img src={photoPreview} alt={profileForm.name} />
                  ) : (
                    <Stethoscope size={28} />
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  <label className="field-label" htmlFor="profile-photo">
                    Change Profile Photo (JPG, PNG, WEBP · max 5 MB)
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Camera size={16} />
                    <input
                      id="profile-photo"
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      onChange={handlePhotoChange}
                      className="input"
                      style={{ padding: '8px 12px' }}
                    />
                  </div>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="prof-name">
                    Doctor Name
                  </label>
                  <input
                    id="prof-name"
                    className="input"
                    type="text"
                    value={profileForm.name}
                    onChange={(e) =>
                      setProfileForm((c) => ({ ...c, name: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="prof-spec">
                    Specialization
                  </label>
                  <input
                    id="prof-spec"
                    className="input"
                    type="text"
                    value={profileForm.specialization}
                    onChange={(e) =>
                      setProfileForm((c) => ({ ...c, specialization: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="prof-fee">
                    Consultation Fee (₹100 – ₹5,000)
                  </label>
                  <input
                    id="prof-fee"
                    className="input"
                    type="number"
                    min="100"
                    max="5000"
                    value={profileForm.consultationFee}
                    onChange={(e) =>
                      setProfileForm((c) => ({ ...c, consultationFee: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="prof-loc">
                    Clinic Room / Location
                  </label>
                  <input
                    id="prof-loc"
                    className="input"
                    type="text"
                    value={profileForm.location}
                    onChange={(e) =>
                      setProfileForm((c) => ({ ...c, location: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="prof-avail">
                  Availability Schedule
                </label>
                <input
                  id="prof-avail"
                  className="input"
                  type="text"
                  value={profileForm.availability}
                  onChange={(e) =>
                    setProfileForm((c) => ({ ...c, availability: e.target.value }))
                  }
                />
              </div>

              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={profileForm.isAvailable}
                  onChange={(e) =>
                    setProfileForm((c) => ({ ...c, isAvailable: e.target.checked }))
                  }
                />
                Available for new patient bookings
              </label>

              <div>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={savingProfile}
                >
                  {savingProfile ? 'Saving changes…' : 'Save Profile Changes'}
                </button>
              </div>
            </form>
          </div>
        )}
    </div>
  )
}
