import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CircleAlert,
  Clock,
  IndianRupee,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  User,
} from 'lucide-react'
import Spinner from '../components/Spinner.jsx'
import { useAuth } from '../context/auth-context.js'
import { useToast } from '../context/toast-context.js'

const SPECIALIZATIONS = [
  'General Physician',
  'Cardiologist',
  'Dermatologist',
  'Dentist',
  'Neurologist',
  'Orthopedic',
  'Pediatrician',
]

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
])

const MAX_IMAGE_BYTES = 5 * 1024 * 1024

export default function DoctorRegisterPage() {
  const { isAuthenticated, role, registerDoctor } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    specialization: 'General Physician',
    consultationFee: '800',
    availability: 'Mon – Fri · 9:00 AM – 1:00 PM',
    isAvailable: true,
    provisioningKey: '',
  })
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview)
    }
  }, [photoPreview])

  if (isAuthenticated) {
    return <Navigate to={role === 'doctor' ? '/doctor' : '/book'} replace />
  }

  const updateField = (field) => (event) => {
    const value =
      event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
    setFormError('')
  }

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setErrors((current) => ({
        ...current,
        photo: 'Only JPG, JPEG, PNG and WEBP images are allowed.',
      }))
      return
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setErrors((current) => ({
        ...current,
        photo: 'Profile photo must be 5 MB or smaller.',
      }))
      return
    }

    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
    setErrors((current) => {
      const next = { ...current }
      delete next.photo
      return next
    })
  }

  const validate = () => {
    const next = {}
    if (!form.name.trim()) next.name = 'Full name is required.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address.'
    }
    if (form.password.length < 6) {
      next.password = 'Password must be at least 6 characters.'
    }
    if (!/^\d{10}$/.test(form.phone.trim())) {
      next.phone = 'Phone number must be 10 digits.'
    }
    if (!form.specialization) {
      next.specialization = 'Specialization is required.'
    }
    const fee = Number(form.consultationFee)
    if (!Number.isFinite(fee) || fee < 100 || fee > 5000) {
      next.consultationFee = 'Consultation fee must be between ₹100 and ₹5,000.'
    }
    if (!form.provisioningKey.trim()) {
      next.provisioningKey = 'Clinic provisioning key is required.'
    }
    return next
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = validate()
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setSubmitting(true)
    setFormError('')
    try {
      const formData = new FormData()
      formData.append('name', form.name.trim())
      formData.append('email', form.email.trim())
      formData.append('password', form.password)
      formData.append('phone', form.phone.trim())
      formData.append('specialization', form.specialization)
      formData.append('consultationFee', String(Number(form.consultationFee)))
      formData.append('availability', form.availability.trim())
      formData.append('isAvailable', String(form.isAvailable))
      if (photoFile) {
        formData.append('photo', photoFile)
      }

      const session = await registerDoctor(formData, form.provisioningKey.trim())
      toast.success(
        'Doctor account created',
        `Welcome to MediSlot, ${session.user?.name || form.name}.`,
      )
      navigate('/doctor', { replace: true })
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Doctor registration failed.'
      setFormError(message)
      toast.error('Registration failed', message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="login">
      <aside className="login-brand">
        <div className="brand">
          <span className="brand-mark">
            <Stethoscope size={24} />
          </span>
          <span className="brand-text">
            <span className="brand-name">
              Medi<span>Slot</span>
            </span>
            <span className="brand-sub">Doctor Onboarding</span>
          </span>
        </div>

        <div className="login-hero">
          <span
            className="eyebrow"
            style={{
              background: 'rgba(255,255,255,0.14)',
              color: '#fff',
              borderColor: 'rgba(255,255,255,0.22)',
            }}
          >
            <Sparkles size={13} />
            Verified Clinician Portal
          </span>
          <h1>Join the MediSlot medical team.</h1>
          <p>
            Create your clinician account using your clinic provisioning key, upload
            your profile photo, and manage patient appointments in real time.
          </p>
          <div className="login-features">
            <div className="login-feature">
              <span className="login-feature-icon">
                <ShieldCheck size={19} />
              </span>
              Protected doctor provisioning workflow
            </div>
            <div className="login-feature">
              <span className="login-feature-icon">
                <Camera size={19} />
              </span>
              Profile photo &amp; live availability controls
            </div>
          </div>
        </div>

        <p className="login-foot">
          MediSlot Health Systems · Secure Doctor Provisioning
        </p>
      </aside>

      <section className="login-panel">
        <div className="login-form-card fade-in" style={{ maxWidth: '520px' }}>
          <div style={{ marginBottom: '14px' }}>
            <Link to="/" className="login-link" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <ArrowLeft size={15} />
              Back to Sign In
            </Link>
          </div>

          <div className="login-form-head">
            <h2>Doctor Registration</h2>
            <p>Register a verified doctor account with profile photo &amp; schedule.</p>
          </div>

          {formError && (
            <div className="form-alert" role="alert" style={{ marginBottom: '18px' }}>
              <CircleAlert size={17} style={{ flexShrink: 0, marginTop: '1px' }} />
              <span>{formError}</span>
            </div>
          )}

          <form className="login-fields" onSubmit={handleSubmit} noValidate>
            <div className="photo-upload-row">
              <div className="photo-preview-circle">
                {photoPreview ? (
                  <img src={photoPreview} alt="Doctor preview" />
                ) : (
                  <Stethoscope size={28} />
                )}
              </div>
              <div style={{ flex: 1 }}>
                <label className="field-label" htmlFor="doc-photo">
                  Profile Photo (JPG, PNG, WEBP · max 5 MB)
                </label>
                <input
                  id="doc-photo"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  className="input"
                  style={{ padding: '8px 12px' }}
                />
                {errors.photo && (
                  <span className="field-error">
                    <CircleAlert size={13} />
                    {errors.photo}
                  </span>
                )}
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="doc-name">
                  Full Name
                </label>
                <div className="input-wrap">
                  <span className="input-icon">
                    <User size={17} />
                  </span>
                  <input
                    id="doc-name"
                    className={`input has-icon${errors.name ? ' invalid' : ''}`}
                    type="text"
                    placeholder="Dr. Rahul Patel"
                    value={form.name}
                    onChange={updateField('name')}
                  />
                </div>
                {errors.name && (
                  <span className="field-error">
                    <CircleAlert size={13} />
                    {errors.name}
                  </span>
                )}
              </div>

              <div className="field">
                <label className="field-label" htmlFor="doc-phone">
                  Phone Number
                </label>
                <div className="input-wrap">
                  <span className="input-icon">
                    <Phone size={17} />
                  </span>
                  <input
                    id="doc-phone"
                    className={`input has-icon${errors.phone ? ' invalid' : ''}`}
                    type="tel"
                    placeholder="9876543210"
                    value={form.phone}
                    onChange={updateField('phone')}
                  />
                </div>
                {errors.phone && (
                  <span className="field-error">
                    <CircleAlert size={13} />
                    {errors.phone}
                  </span>
                )}
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="doc-email">
                  Email Address
                </label>
                <div className="input-wrap">
                  <span className="input-icon">
                    <Mail size={17} />
                  </span>
                  <input
                    id="doc-email"
                    className={`input has-icon${errors.email ? ' invalid' : ''}`}
                    type="email"
                    placeholder="doctor@medislot.com"
                    value={form.email}
                    onChange={updateField('email')}
                  />
                </div>
                {errors.email && (
                  <span className="field-error">
                    <CircleAlert size={13} />
                    {errors.email}
                  </span>
                )}
              </div>

              <div className="field">
                <label className="field-label" htmlFor="doc-password">
                  Password
                </label>
                <div className="input-wrap">
                  <span className="input-icon">
                    <Lock size={17} />
                  </span>
                  <input
                    id="doc-password"
                    className={`input has-icon${errors.password ? ' invalid' : ''}`}
                    type="password"
                    placeholder="At least 6 characters"
                    value={form.password}
                    onChange={updateField('password')}
                  />
                </div>
                {errors.password && (
                  <span className="field-error">
                    <CircleAlert size={13} />
                    {errors.password}
                  </span>
                )}
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="doc-spec">
                  Specialization
                </label>
                <select
                  id="doc-spec"
                  className="select"
                  value={form.specialization}
                  onChange={updateField('specialization')}
                >
                  {SPECIALIZATIONS.map((spec) => (
                    <option key={spec} value={spec}>
                      {spec}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="doc-fee">
                  Consultation Fee (₹)
                </label>
                <div className="input-wrap">
                  <span className="input-icon">
                    <IndianRupee size={17} />
                  </span>
                  <input
                    id="doc-fee"
                    className={`input has-icon${errors.consultationFee ? ' invalid' : ''}`}
                    type="number"
                    min="100"
                    max="5000"
                    value={form.consultationFee}
                    onChange={updateField('consultationFee')}
                  />
                </div>
                {errors.consultationFee && (
                  <span className="field-error">
                    <CircleAlert size={13} />
                    {errors.consultationFee}
                  </span>
                )}
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="doc-availability">
                Availability Schedule
              </label>
              <div className="input-wrap">
                <span className="input-icon">
                  <Clock size={17} />
                </span>
                <input
                  id="doc-availability"
                  className="input has-icon"
                  type="text"
                  value={form.availability}
                  onChange={updateField('availability')}
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="doc-key">
                Clinic Provisioning Key
              </label>
              <div className="input-wrap">
                <span className="input-icon">
                  <KeyRound size={17} />
                </span>
                <input
                  id="doc-key"
                  className={`input has-icon${errors.provisioningKey ? ' invalid' : ''}`}
                  type="password"
                  placeholder="Enter clinic provisioning key"
                  value={form.provisioningKey}
                  onChange={updateField('provisioningKey')}
                />
              </div>
              {errors.provisioningKey && (
                <span className="field-error">
                  <CircleAlert size={13} />
                  {errors.provisioningKey}
                </span>
              )}
            </div>

            <label className="checkbox" style={{ marginBottom: '6px' }}>
              <input
                type="checkbox"
                checked={form.isAvailable}
                onChange={updateField('isAvailable')}
              />
              Available for patient bookings immediately
            </label>

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-block"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Spinner size={18} />
                  Creating doctor account…
                </>
              ) : (
                <>
                  Register Doctor Account
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>
        </div>
      </section>
    </div>
  )
}
