import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  Clock,
  IndianRupee,
  MapPin,
  Sparkles,
  Stethoscope,
  Video,
} from 'lucide-react'
import { useToast } from '../context/toast-context.js'
import { fetchDoctors, createAppointment } from '../services/medislotApi.js'
import { TIME_SLOTS, VISIT_TYPES } from '../data/mockData.js'
import {
  formatCurrency,
  formatDate,
  isPastDate,
  todayISO,
} from '../utils/appointments.js'
import Spinner from '../components/Spinner.jsx'

const INITIAL_ERRORS = {}

export default function BookAppointmentPage() {
  const toast = useToast()
  const navigate = useNavigate()

  const [doctors, setDoctors] = useState([])
  const [loadingDoctors, setLoadingDoctors] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selectedDoctorId, setSelectedDoctorId] = useState('')
  const [date, setDate] = useState('')
  const [timeSlot, setTimeSlot] = useState('')
  const [visitType, setVisitType] = useState('in-person')
  const [errors, setErrors] = useState(INITIAL_ERRORS)
  const [submitting, setSubmitting] = useState(false)
  const [bookedAppointment, setBookedAppointment] = useState(null)

  useEffect(() => {
    let active = true
    fetchDoctors()
      .then((list) => {
        if (!active) return
        setDoctors(list)
        setSelectedDoctorId((current) => current || list[0]?.id || '')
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

  const selectedDoctor = useMemo(
    () => doctors.find((doctor) => doctor.id === selectedDoctorId) ?? null,
    [doctors, selectedDoctorId],
  )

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
    if (!selectedDoctorId) next.doctor = 'Please select a doctor.'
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
      toast.error('Missing details', 'Please complete the highlighted fields.')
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
              {bookedAppointment.doctorName} · {formatDate(bookedAppointment.date)} ·{' '}
              {bookedAppointment.timeSlot}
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
        <div className="page-header">
          <div>
            <span className="eyebrow">
              <CalendarDays size={13} />
              New booking
            </span>
            <h1 className="page-title">Book an appointment</h1>
            <p className="page-subtitle">Preparing available doctors…</p>
          </div>
        </div>
        <div className="panel">
          <div className="loading-block">
            <Spinner size={30} />
            Loading doctors and availability…
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <span className="eyebrow">
            <Sparkles size={13} />
            New booking
          </span>
          <h1 className="page-title">Book an appointment</h1>
          <p className="page-subtitle">
            Choose your doctor, pick a convenient slot, and confirm your visit in seconds.
          </p>
        </div>
        <span className="chip-inline">
          <CheckCircle2 size={15} />
          Instant confirmation
        </span>
      </div>

      {loadError && (
        <div className="form-alert" role="alert" style={{ marginBottom: '18px' }}>
          <CircleAlert size={17} style={{ flexShrink: 0 }} />
          <span>{loadError}</span>
        </div>
      )}

      <form className="booking-layout" onSubmit={handleSubmit} noValidate>
        <div className="card" style={{ overflow: 'hidden' }}>
          <section className="booking-section">
            <div className="booking-section-head">
              <span className="step-num">1</span>
              <div>
                <h3>Select a doctor</h3>
                <p>Choose from our specialists</p>
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="doctor">
                Doctor
              </label>
              <select
                id="doctor"
                className={`select${errors.doctor ? ' invalid' : ''}`}
                value={selectedDoctorId}
                onChange={(event) => {
                  setSelectedDoctorId(event.target.value)
                  clearError('doctor')
                }}
                aria-invalid={Boolean(errors.doctor)}
              >
                <option value="" disabled>
                  Select a doctor
                </option>
                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.name} — {doctor.specialization}
                  </option>
                ))}
              </select>
              {errors.doctor && (
                <span className="field-error">
                  <CircleAlert size={13} />
                  {errors.doctor}
                </span>
              )}
            </div>

            {selectedDoctor ? (
              <div className="doctor-info" style={{ marginTop: '18px' }}>
                <div className="doctor-info-head">
                  <span className="doctor-avatar">
                    <Stethoscope size={24} />
                  </span>
                  <div>
                    <div className="doctor-name">{selectedDoctor.name}</div>
                    <div className="doctor-spec">
                      {selectedDoctor.specialization} · {selectedDoctor.experience} yrs exp
                    </div>
                  </div>
                </div>

                <div className="doctor-info-grid">
                  <div className="info-tile">
                    <span className="info-tile-label">
                      <IndianRupee size={12} />
                      Consultation fee
                    </span>
                    <span className="info-tile-value">
                      {formatCurrency(selectedDoctor.consultationFee)}
                    </span>
                  </div>
                  <div className="info-tile">
                    <span className="info-tile-label">
                      <Building2 size={12} />
                      Location
                    </span>
                    <span className="info-tile-value small">{selectedDoctor.location}</span>
                  </div>
                  <div className="info-tile wide">
                    <span className="info-tile-label">
                      <Clock size={12} />
                      Availability
                    </span>
                    <span className="info-tile-value small">{selectedDoctor.availability}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="summary-empty" style={{ marginTop: '18px' }}>
                Select a doctor to view their fee and availability.
              </div>
            )}
          </section>

          <section className="booking-section">
            <div className="booking-section-head">
              <span className="step-num">2</span>
              <div>
                <h3>Pick a date</h3>
                <p>Appointments are available from today</p>
              </div>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="date">
                Appointment date
              </label>
              <div className="input-wrap">
                <span className="input-icon">
                  <CalendarDays size={18} />
                </span>
                <input
                  id="date"
                  type="date"
                  className={`input has-icon${errors.date ? ' invalid' : ''}`}
                  min={todayISO()}
                  value={date}
                  onChange={(event) => {
                    setDate(event.target.value)
                    clearError('date')
                  }}
                  aria-invalid={Boolean(errors.date)}
                />
              </div>
              {errors.date && (
                <span className="field-error">
                  <CircleAlert size={13} />
                  {errors.date}
                </span>
              )}
            </div>
          </section>

          <section className="booking-section">
            <div className="booking-section-head">
              <span className="step-num">3</span>
              <div>
                <h3>Select a time slot</h3>
                <p>All times are in clinic local time</p>
              </div>
            </div>
            <div className="slot-grid" role="group" aria-label="Time slots">
              {TIME_SLOTS.map((slot) => (
                <button
                  type="button"
                  key={slot}
                  className={`slot${timeSlot === slot ? ' selected' : ''}`}
                  onClick={() => {
                    setTimeSlot(slot)
                    clearError('timeSlot')
                  }}
                  aria-pressed={timeSlot === slot}
                >
                  {slot}
                </button>
              ))}
            </div>
            {errors.timeSlot && (
              <span className="field-error" style={{ marginTop: '10px' }}>
                <CircleAlert size={13} />
                {errors.timeSlot}
              </span>
            )}
          </section>

          <section className="booking-section">
            <div className="booking-section-head">
              <span className="step-num">4</span>
              <div>
                <h3>Visit type</h3>
                <p>Choose how you&apos;d like to consult</p>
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
                      <Icon size={20} />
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

        <aside className="card summary">
          <div className="summary-head">
            <span className="step-num">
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
              <span className="value">{date ? formatDate(date) : 'Not selected'}</span>
            </div>
            <div className="summary-row">
              <span className="label">
                <Clock size={15} />
                Time
              </span>
              <span className="value">{timeSlot || 'Not selected'}</span>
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

          <div className="summary-divider" />

          <div className="fee-box">
            <div className="fee-box-row">
              <span>Consultation fee</span>
              <span>{formatCurrency(selectedDoctor?.consultationFee ?? 0)}</span>
            </div>
            {visitType === 'video' && (
              <div className="fee-box-row">
                <span>Video discount (20%)</span>
                <span className="save">− {formatCurrency(videoSavings)}</span>
              </div>
            )}
            <div className="fee-total">
              <span className="fee-total-label">Payable now</span>
              <span className="fee-total-value">{formatCurrency(payableFee)}</span>
            </div>
            <div className="fee-note">
              <IndianRupee size={12} />
              {visitType === 'video'
                ? 'Video consults are billed at 80% of the standard fee.'
                : 'Pay at the clinic after your consultation.'}
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg btn-block"
            disabled={submitting || !selectedDoctor}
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

          <div className="chip-inline" style={{ marginTop: '14px', justifyContent: 'center' }}>
            <MapPin size={13} />
            Free cancellation before check-in
          </div>
        </aside>
      </form>
    </div>
  )
}
