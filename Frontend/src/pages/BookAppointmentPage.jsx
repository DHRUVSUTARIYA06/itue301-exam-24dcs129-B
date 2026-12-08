import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  ClipboardList,
  Clock,
  IndianRupee,
  Info,
  MapPin,
  Search,
  ShieldCheck,
  Star,
  Stethoscope,
  Video,
  Wallet,
} from 'lucide-react'
import { useToast } from '../context/toast-context.js'
import { createAppointment, fetchDoctors } from '../services/medislotApi.js'
import { TIME_SLOTS, VISIT_TYPES } from '../data/mockData.js'
import {
  formatCurrency,
  formatDate,
  isPastDate,
  todayISO,
} from '../utils/appointments.js'
import Spinner from '../components/Spinner.jsx'

function formatSlotLabel(slot24) {
  const [hStr, mStr] = String(slot24).split(':')
  const h = Number(hStr)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 || 12
  return `${String(h12).padStart(2, '0')}:${mStr} ${suffix}`
}

function getNext7Days() {
  const days = []
  const now = new Date()
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    const iso = `${yyyy}-${mm}-${dd}`
    const weekday = d.toLocaleDateString('en-US', { weekday: 'short' })
    const dayNum = String(d.getDate()).padStart(2, '0')
    const month = d.toLocaleDateString('en-US', { month: 'short' })
    days.push({ iso, weekday, dayLabel: `${dayNum} ${month}` })
  }
  return days
}

function formatSummaryDate(isoDate) {
  if (!isoDate) return 'Not selected'
  const [y, m, d] = isoDate.split('-').map(Number)
  if (!y || !m || !d) return isoDate
  const dt = new Date(y, m - 1, d)
  const weekday = dt.toLocaleDateString('en-US', { weekday: 'short' })
  const month = dt.toLocaleDateString('en-US', { month: 'short' })
  return `${weekday}, ${String(d).padStart(2, '0')} ${month} ${y}`
}

export default function BookAppointmentPage() {
  const toast = useToast()
  const navigate = useNavigate()
  const dateInputRef = useRef(null)

  const upcomingDays = useMemo(() => getNext7Days(), [])

  const [doctors, setDoctors] = useState([])
  const [loadingDoctors, setLoadingDoctors] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  const [selectedDoctorId, setSelectedDoctorId] = useState('')
  const [date, setDate] = useState(() => getNext7Days()[0].iso)
  const [showCalendarInput, setShowCalendarInput] = useState(false)
  const [timeSlot, setTimeSlot] = useState('09:00')
  const [showAllSlots, setShowAllSlots] = useState(false)
  const [visitType, setVisitType] = useState('in-person')
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [bookedAppointment, setBookedAppointment] = useState(null)

  useEffect(() => {
    let active = true
    fetchDoctors()
      .then((list) => {
        if (!active) return
        setDoctors(list)
        const firstAvailable = list.find((d) => d.isAvailable) || list[0]
        setSelectedDoctorId((current) => current || firstAvailable?.id || '')
        setLoadError('')
      })
      .catch((error) => {
        if (!active) return
        setLoadError(
          error instanceof Error ? error.message : 'Unable to load doctors right now.',
        )
      })
      .finally(() => {
        if (active) setLoadingDoctors(false)
      })
    return () => {
      active = false
    }
  }, [])

  const filteredDoctors = useMemo(() => {
    const term = searchQuery.trim().toLowerCase()
    if (!term) return doctors
    return doctors.filter(
      (doc) =>
        doc.name.toLowerCase().includes(term) ||
        doc.specialization.toLowerCase().includes(term),
    )
  }, [doctors, searchQuery])

  const selectedDoctor = useMemo(
    () => doctors.find((doctor) => doctor.id === selectedDoctorId) ?? null,
    [doctors, selectedDoctorId],
  )

  const visibleSlots = showAllSlots ? TIME_SLOTS : TIME_SLOTS.slice(0, 5)

  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0

  const videoSavings = selectedDoctor ? selectedDoctor.consultationFee - payableFee : 0

  const clearError = (field) => {
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const validate = () => {
    const next = {}
    if (!selectedDoctorId) {
      next.doctor = 'Please select a doctor.'
    } else if (!selectedDoctor?.isAvailable) {
      next.doctor = 'This doctor is currently unavailable. Please choose another doctor.'
    }
    if (!date) {
      next.date = 'Please choose an appointment date.'
    } else if (isPastDate(date)) {
      next.date = 'Appointment date cannot be in the past.'
    }
    if (!timeSlot) next.timeSlot = 'Please select a time slot.'
    return next
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = validate()
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      toast.error('Cannot complete booking', Object.values(nextErrors)[0])
      return
    }

    setSubmitting(true)
    try {
      const appointment = await createAppointment({
        doctorId: selectedDoctor.id,
        date,
        timeSlot,
        visitType,
      })
      setBookedAppointment(appointment)
      toast.success(
        'Appointment booked',
        `Your appointment number is ${appointment.appointmentNo}.`,
      )
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Could not book the appointment.'
      if (error?.status === 409) {
        setErrors((current) => ({ ...current, timeSlot: message }))
        toast.error('Slot unavailable', message)
      } else {
        toast.error('Booking failed', message)
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (bookedAppointment) {
    return (
      <div className="page">
        <div className="page-header">
          <div>
            <span className="eyebrow">
              <CheckCircle2 size={13} />
              Confirmed
            </span>
            <h1 className="page-title">Appointment booked</h1>
            <p className="page-subtitle">
              Your visit is confirmed. Save this appointment number for clinic check-in.
            </p>
          </div>
        </div>
        <div className="panel">
          <div className="empty-state" style={{ padding: '28px 12px' }}>
            <span className="empty-icon">
              <CheckCircle2 size={30} />
            </span>
            <h3>{bookedAppointment.appointmentNo}</h3>
            <p>
              {selectedDoctor?.name || bookedAppointment.doctorName} ·{' '}
              {formatDate(bookedAppointment.date)} · {formatSlotLabel(bookedAppointment.timeSlot)} ·{' '}
              {formatCurrency(bookedAppointment.fee)}
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate('/my-appointments')}
            >
              View my appointments
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (loadingDoctors) {
    return (
      <div className="page">
        <div className="panel">
          <div className="loading-block">
            <Spinner size={28} />
            Loading doctors and availability…
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      {loadError && (
        <div className="form-alert" role="alert" style={{ marginBottom: '16px' }}>
          <CircleAlert size={17} style={{ flexShrink: 0 }} />
          <span>{loadError}</span>
        </div>
      )}

      <div className="booking-top-bar">
        <span className="instant-confirm-pill">
          <Clock size={14} />
          Instant confirmation
        </span>
      </div>

      <form className="booking-layout" onSubmit={handleSubmit} noValidate>
        <div className="booking-steps-stack">
          {/* Step 1: Select a Doctor */}
          <section className="card booking-card-step">
            <div className="step-card-header">
              <div className="booking-section-head">
                <span className="step-num">1</span>
                <div>
                  <h3>Select a Doctor</h3>
                  <p>Choose from our specialists</p>
                </div>
              </div>
              <div className="input-wrap doctor-search-inline">
                <span className="input-icon">
                  <Search size={15} />
                </span>
                <input
                  type="search"
                  className="input has-icon"
                  placeholder="Search doctor..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    const match = doctors.find(
                      (d) =>
                        d.name.toLowerCase().includes(e.target.value.trim().toLowerCase()) ||
                        d.specialization.toLowerCase().includes(e.target.value.trim().toLowerCase()),
                    )
                    if (match) setSelectedDoctorId(match.id)
                  }}
                  aria-label="Search doctor"
                />
              </div>
            </div>

            <div className="field" style={{ marginTop: '14px' }}>
              <label className="field-label" htmlFor="doctor-select">
                Doctor
              </label>
              <div className="input-wrap">
                <span className="input-icon">
                  <Stethoscope size={17} />
                </span>
                <select
                  id="doctor-select"
                  className={`select has-icon${errors.doctor ? ' invalid' : ''}`}
                  value={selectedDoctorId}
                  onChange={(e) => {
                    setSelectedDoctorId(e.target.value)
                    clearError('doctor')
                  }}
                >
                  <option value="" disabled>
                    Select a doctor
                  </option>
                  {filteredDoctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.name} — {doc.specialization}
                      {!doc.isAvailable ? ' (Unavailable)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              {errors.doctor && (
                <span className="field-error">
                  <CircleAlert size={13} />
                  {errors.doctor}
                </span>
              )}
            </div>

            {selectedDoctor && (
              <div className="doctor-spotlight-card">
                <div className="doctor-spotlight-photo">
                  {selectedDoctor.photoUrl ? (
                    <img src={selectedDoctor.photoUrl} alt={selectedDoctor.name} />
                  ) : (
                    <div className="doctor-spotlight-placeholder">
                      <Stethoscope size={32} />
                    </div>
                  )}
                </div>

                <div className="doctor-spotlight-info">
                  <div className="doctor-spotlight-top">
                    <div>
                      <div className="doctor-spotlight-name">{selectedDoctor.name}</div>
                      <div className="doctor-spotlight-sub">
                        {selectedDoctor.specialization} · {selectedDoctor.experience} Yrs exp
                        {!selectedDoctor.isAvailable && (
                          <span className="unavail-inline-tag">Unavailable</span>
                        )}
                      </div>
                    </div>

                    <span className="doctor-rating-pill">
                      <Star size={14} fill="#ea7a12" color="#ea7a12" />
                      <strong>
                        {selectedDoctor.totalRatings > 0
                          ? selectedDoctor.averageRating.toFixed(1)
                          : 'New'}
                      </strong>
                      <span>
                        ({selectedDoctor.totalRatings} review
                        {selectedDoctor.totalRatings === 1 ? '' : 's'})
                      </span>
                    </span>
                  </div>

                  <div className="doctor-spotlight-meta">
                    <div className="spotlight-meta-item">
                      <span className="spotlight-meta-label">
                        <IndianRupee size={12} />
                        CONSULTATION FEE
                      </span>
                      <span className="spotlight-meta-value">
                        {formatCurrency(selectedDoctor.consultationFee)}
                      </span>
                    </div>
                    <div className="spotlight-meta-divider" />
                    <div className="spotlight-meta-item">
                      <span className="spotlight-meta-label">
                        <MapPin size={12} />
                        LOCATION
                      </span>
                      <span className="spotlight-meta-value">
                        {selectedDoctor.location}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Step 2: Pick a date */}
          <section className="card booking-card-step">
            <div className="step-card-header">
              <div className="booking-section-head">
                <span className="step-num">2</span>
                <div>
                  <h3>Pick a date</h3>
                  <p>Appointments are available from today</p>
                </div>
              </div>
              <button
                type="button"
                className="view-calendar-btn"
                onClick={() => {
                  setShowCalendarInput((v) => !v)
                  setTimeout(() => dateInputRef.current?.showPicker?.(), 50)
                }}
              >
                <CalendarDays size={15} />
                View Calendar
                <ChevronRight size={15} />
              </button>
            </div>

            <div className="date-strip" role="group" aria-label="Upcoming dates">
              {upcomingDays.map((day) => {
                const active = date === day.iso
                return (
                  <button
                    key={day.iso}
                    type="button"
                    className={`date-pill${active ? ' selected' : ''}`}
                    onClick={() => {
                      setDate(day.iso)
                      clearError('date')
                    }}
                    aria-pressed={active}
                  >
                    <span className="date-pill-day">{day.weekday}</span>
                    <span className="date-pill-num">{day.dayLabel}</span>
                  </button>
                )
              })}
            </div>

            {showCalendarInput && (
              <div className="field" style={{ marginTop: '12px', maxWidth: '240px' }}>
                <input
                  ref={dateInputRef}
                  id="date"
                  type="date"
                  className={`input${errors.date ? ' invalid' : ''}`}
                  min={todayISO()}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value)
                    clearError('date')
                  }}
                />
              </div>
            )}
            {errors.date && (
              <span className="field-error" style={{ marginTop: '8px' }}>
                <CircleAlert size={13} />
                {errors.date}
              </span>
            )}
          </section>

          {/* Step 3: Choose a time slot */}
          <section className="card booking-card-step">
            <div className="booking-section-head" style={{ marginBottom: '14px' }}>
              <span className="step-num">3</span>
              <div>
                <h3>Choose a time slot</h3>
                <p>Select your preferred clinic time</p>
              </div>
            </div>

            <div className="slot-pills-row" role="group" aria-label="Time slots">
              {visibleSlots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  className={`slot-pill${timeSlot === slot ? ' selected' : ''}`}
                  onClick={() => {
                    setTimeSlot(slot)
                    clearError('timeSlot')
                  }}
                  aria-pressed={timeSlot === slot}
                >
                  {formatSlotLabel(slot)}
                </button>
              ))}
              {TIME_SLOTS.length > 5 && (
                <button
                  type="button"
                  className="slot-pill slot-more-btn"
                  onClick={() => setShowAllSlots((v) => !v)}
                >
                  {showAllSlots ? 'Fewer Slots' : 'More Slots'}
                  <ChevronDown
                    size={15}
                    style={{
                      transform: showAllSlots ? 'rotate(180deg)' : 'none',
                      transition: 'transform 0.15s ease',
                    }}
                  />
                </button>
              )}
            </div>
            {errors.timeSlot && (
              <span className="field-error" style={{ marginTop: '10px' }}>
                <CircleAlert size={13} />
                {errors.timeSlot}
              </span>
            )}
          </section>

          {/* Step 4: Visit type */}
          <section className="card booking-card-step">
            <div className="booking-section-head" style={{ marginBottom: '14px' }}>
              <span className="step-num">4</span>
              <div>
                <h3>Visit type</h3>
                <p>Choose in-person or video consultation</p>
              </div>
            </div>
            <div className="visit-toggle">
              {VISIT_TYPES.map((option) => {
                const Icon = option.value === 'video' ? Video : Building2
                return (
                  <button
                    type="button"
                    key={option.value}
                    className={`visit-option${visitType === option.value ? ' selected' : ''}`}
                    onClick={() => setVisitType(option.value)}
                    aria-pressed={visitType === option.value}
                  >
                    <span className="visit-option-icon">
                      <Icon size={19} />
                    </span>
                    <span>
                      <span className="visit-option-title">{option.label}</span>
                      <span className="visit-option-sub">{option.description}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Booking Summary */}
        <aside className="card summary booking-summary-card">
          <div className="summary-head">
            <span className="step-num summary-icon-box">
              <ClipboardList size={16} />
            </span>
            <h3>Booking summary</h3>
          </div>

          <div className="summary-list">
            <div className="summary-row">
              <span className="label">
                <Stethoscope size={15} />
                Doctor
              </span>
              <span className="value">{selectedDoctor ? selectedDoctor.name : '—'}</span>
            </div>
            <div className="summary-row">
              <span className="label">
                <CalendarDays size={15} />
                Date
              </span>
              <span className="value">{formatSummaryDate(date)}</span>
            </div>
            <div className="summary-row">
              <span className="label">
                <Clock size={15} />
                Time
              </span>
              <span className="value">
                {timeSlot ? formatSlotLabel(timeSlot) : 'Not selected'}
              </span>
            </div>
            <div className="summary-row">
              <span className="label">
                {visitType === 'video' ? <Video size={15} /> : <Building2 size={15} />}
                Visit type
              </span>
              <span className="value">
                {visitType === 'video' ? 'Video call' : 'In-person'}
              </span>
            </div>
          </div>

          <div className="summary-fee-card">
            <div className="summary-fee-row">
              <span>Consultation fee</span>
              <strong>{formatCurrency(selectedDoctor?.consultationFee ?? 0)}</strong>
            </div>
            {visitType === 'video' && (
              <div className="summary-fee-row" style={{ marginTop: '6px' }}>
                <span>Video discount (20%)</span>
                <span className="save">− {formatCurrency(videoSavings)}</span>
              </div>
            )}
          </div>

          <div className="payable-highlight-box">
            <div className="payable-highlight-top">
              <span className="payable-label">
                <Wallet size={16} />
                Payable now
              </span>
              <span className="payable-amount">{formatCurrency(payableFee)}</span>
            </div>
            <div className="payable-note">
              <Info size={13} />
              <span>
                {visitType === 'video'
                  ? 'Video consults are billed at 80% of the standard fee.'
                  : 'Pay at the clinic after your consultation.'}
              </span>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg btn-block"
            style={{ borderRadius: '999px', marginTop: '16px' }}
            disabled={submitting || !selectedDoctor || !selectedDoctor.isAvailable}
          >
            {submitting ? (
              <>
                <Spinner size={18} />
                Confirming…
              </>
            ) : (
              <>
                Confirm appointment
                <ArrowRight size={17} />
              </>
            )}
          </button>

          <div className="summary-footer-note">
            <ShieldCheck size={14} />
            Free cancellation before check-in
          </div>
        </aside>
      </form>
    </div>
  )
}
