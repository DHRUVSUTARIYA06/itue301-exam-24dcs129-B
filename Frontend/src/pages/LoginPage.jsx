import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  CircleAlert,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  User,
  Video,
} from 'lucide-react'
import { useAuth } from '../context/auth-context.js'
import { useToast } from '../context/toast-context.js'
import { DEMO_ACCOUNTS } from '../data/mockData.js'
import Spinner from '../components/Spinner.jsx'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\d{10}$/
const CURRENT_YEAR = new Date().getFullYear()

const FEATURES = [
  { icon: CalendarDays, text: 'Book appointments in under a minute' },
  { icon: Video, text: 'In-person or secure video consultations' },
  { icon: ShieldCheck, text: 'Private, encrypted patient records' },
]

const INITIAL_FORM = { name: '', email: '', phone: '', password: '', confirm: '' }

function validate(form, mode) {
  const errors = {}

  if (mode === 'register' && !form.name.trim()) {
    errors.name = 'Please enter your full name.'
  } else if (mode === 'register' && form.name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters.'
  }

  if (!form.email.trim()) {
    errors.email = 'Email is required.'
  } else if (!EMAIL_PATTERN.test(form.email.trim())) {
    errors.email = 'Enter a valid email address.'
  }

  if (mode === 'register') {
    if (!form.phone.trim()) {
      errors.phone = 'Phone number is required.'
    } else if (!PHONE_PATTERN.test(form.phone.trim())) {
      errors.phone = 'Phone number must be 10 digits.'
    }
  }

  if (!form.password) {
    errors.password = 'Password is required.'
  } else if (form.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.'
  }

  if (mode === 'register' && form.confirm !== form.password) {
    errors.confirm = 'Passwords do not match.'
  }

  return errors
}

export default function LoginPage() {
  const { isAuthenticated, role, login, register } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const [mode, setMode] = useState('login')
  const [form, setForm] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const isRegister = mode === 'register'
  const defaultHome =
    role === 'doctor' ? '/doctor' : role === 'admin' ? '/admin' : '/book'
  const redirectTo = location.state?.from || defaultHome

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  const updateField = (field) => (event) => {
    const value = event.target.value
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
    setFormError('')
  }

  const switchMode = () => {
    setMode((current) => (current === 'login' ? 'register' : 'login'))
    setErrors({})
    setFormError('')
    setForm((current) => ({ ...current, name: '', phone: '', confirm: '' }))
  }

  const fillDemo = (account) => {
    setMode('login')
    setForm({ name: '', email: account.email, phone: '', password: account.password, confirm: '' })
    setErrors({})
    setFormError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = validate(form, mode)
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setFormError('')
      return
    }

    setSubmitting(true)
    setFormError('')
    try {
      if (isRegister) {
        const session = await register({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
        })
        toast.success('Account created', `Welcome to MediSlot, ${session.user.name}.`)
        navigate('/book', { replace: true })
      } else {
        const session = await login(form.email.trim(), form.password)
        toast.success('Welcome back', `Signed in as ${session.user.name}.`)
        const target =
          location.state?.from ||
          (session.role === 'doctor'
            ? '/doctor'
            : session.role === 'admin'
              ? '/admin'
              : '/book')
        navigate(target, { replace: true })
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Something went wrong. Please try again.'
      setFormError(message)
      toast.error(isRegister ? 'Registration failed' : 'Login failed', message)
    } finally {
      setSubmitting(false)
    }
  }

  const passwordStrength = Math.min(3, Math.floor(form.password.length / 3))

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
            <span className="brand-sub">Clinic Suite</span>
          </span>
        </div>

        <div className="login-hero">
          <span className="eyebrow" style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', borderColor: 'rgba(255,255,255,0.22)' }}>
            <Sparkles size={13} />
            Premium care, simplified
          </span>
          <h1>Your clinic, beautifully organized.</h1>
          <p>
            MediSlot brings appointment booking, patient records and doctor
            workflows into one calm, modern workspace.
          </p>

          <div className="login-features">
            {FEATURES.map((feature) => (
              <div className="login-feature" key={feature.text}>
                <span className="login-feature-icon">
                  <feature.icon size={19} />
                </span>
                {feature.text}
              </div>
            ))}
          </div>
        </div>

        <p className="login-foot">
          © {CURRENT_YEAR} MediSlot Health Systems · Trusted by 40+ clinics
        </p>
      </aside>

      <section className="login-panel">
        <div className="login-form-card fade-in">
          <div className="login-mobile-brand">
            <span className="brand-mark">
              <Stethoscope size={20} />
            </span>
            <span className="brand-text">
              <span className="brand-name">
                Medi<span>Slot</span>
              </span>
              <span className="brand-sub">Clinic Suite</span>
            </span>
          </div>

          <div className="login-form-head">
            <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>
            <p>
              {isRegister
                ? 'Register as a patient to start booking appointments.'
                : 'Sign in to manage your appointments with MediSlot.'}
            </p>
          </div>

          {formError && (
            <div className="form-alert" role="alert" style={{ marginBottom: '18px' }}>
              <CircleAlert size={17} style={{ flexShrink: 0, marginTop: '1px' }} />
              <span>{formError}</span>
            </div>
          )}

          <form className="login-fields" onSubmit={handleSubmit} noValidate>
            {isRegister && (
              <div className="field">
                <label className="field-label" htmlFor="name">
                  Full name
                </label>
                <div className="input-wrap">
                  <span className="input-icon">
                    <User size={18} />
                  </span>
                  <input
                    id="name"
                    className={`input has-icon${errors.name ? ' invalid' : ''}`}
                    type="text"
                    placeholder="Aarav Sharma"
                    value={form.name}
                    onChange={updateField('name')}
                    autoComplete="name"
                    aria-invalid={Boolean(errors.name)}
                  />
                </div>
                {errors.name && (
                  <span className="field-error">
                    <CircleAlert size={13} />
                    {errors.name}
                  </span>
                )}
              </div>
            )}

            <div className="field">
              <label className="field-label" htmlFor="email">
                Email address
              </label>
              <div className="input-wrap">
                <span className="input-icon">
                  <Mail size={18} />
                </span>
                <input
                  id="email"
                  className={`input has-icon${errors.email ? ' invalid' : ''}`}
                  type="email"
                  placeholder="you@medislot.com"
                  value={form.email}
                  onChange={updateField('email')}
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                />
              </div>
              {errors.email && (
                <span className="field-error">
                  <CircleAlert size={13} />
                  {errors.email}
                </span>
              )}
            </div>

            {isRegister && (
              <div className="field">
                <label className="field-label" htmlFor="phone">
                  Phone number
                </label>
                <div className="input-wrap">
                  <span className="input-icon">
                    <Phone size={18} />
                  </span>
                  <input
                    id="phone"
                    className={`input has-icon${errors.phone ? ' invalid' : ''}`}
                    type="tel"
                    placeholder="9876543210"
                    value={form.phone}
                    onChange={updateField('phone')}
                    autoComplete="tel"
                    aria-invalid={Boolean(errors.phone)}
                  />
                </div>
                {errors.phone && (
                  <span className="field-error">
                    <CircleAlert size={13} />
                    {errors.phone}
                  </span>
                )}
              </div>
            )}

            <div className="field">
              <label className="field-label" htmlFor="password">
                Password
              </label>
              <div className="input-wrap">
                <span className="input-icon">
                  <Lock size={18} />
                </span>
                <input
                  id="password"
                  className={`input has-icon has-action${errors.password ? ' invalid' : ''}`}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="At least 6 characters"
                  value={form.password}
                  onChange={updateField('password')}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  aria-invalid={Boolean(errors.password)}
                />
                <button
                  type="button"
                  className="input-action"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {isRegister && form.password && (
                <div className="password-strength" aria-hidden="true">
                  {[0, 1, 2].map((index) => (
                    <span
                      key={index}
                      className={
                        index < passwordStrength
                          ? passwordStrength >= 3
                            ? 'on'
                            : 'mid'
                          : ''
                      }
                    />
                  ))}
                </div>
              )}
              {errors.password && (
                <span className="field-error">
                  <CircleAlert size={13} />
                  {errors.password}
                </span>
              )}
            </div>

            {isRegister && (
              <div className="field">
                <label className="field-label" htmlFor="confirm">
                  Confirm password
                </label>
                <div className="input-wrap">
                  <span className="input-icon">
                    <Lock size={18} />
                  </span>
                  <input
                    id="confirm"
                    className={`input has-icon${errors.confirm ? ' invalid' : ''}`}
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Re-enter your password"
                    value={form.confirm}
                    onChange={updateField('confirm')}
                    autoComplete="new-password"
                    aria-invalid={Boolean(errors.confirm)}
                  />
                </div>
                {errors.confirm && (
                  <span className="field-error">
                    <CircleAlert size={13} />
                    {errors.confirm}
                  </span>
                )}
              </div>
            )}

            {!isRegister && (
              <div className="login-row">
                <label className="checkbox">
                  <input type="checkbox" defaultChecked />
                  Remember me
                </label>
                <button
                  type="button"
                  className="login-link"
                  onClick={() =>
                    toast.info('Password reset', 'Contact your clinic admin to reset your password.')
                  }
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
              {submitting ? (
                <>
                  <Spinner size={18} />
                  {isRegister ? 'Creating account…' : 'Signing in…'}
                </>
              ) : (
                <>
                  {isRegister ? 'Create account' : 'Sign in'}
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <div className="login-switch">
            {isRegister ? 'Already have an account? ' : 'New patient? '}
            <button type="button" className="login-link" onClick={switchMode}>
              {isRegister ? 'Sign in instead' : 'Create a patient account'}
            </button>
          </div>

          {!isRegister && (
            <>
              <div className="login-divider">Quick demo access</div>
              <div className="demo-accounts">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    className="demo-account"
                    onClick={() => fillDemo(account)}
                  >
                    <span className="demo-account-info">
                      <span className="demo-account-role">
                        {account.role === 'doctor'
                          ? 'Doctor account'
                          : account.role === 'admin'
                            ? 'Admin account'
                            : 'Patient account'}
                      </span>
                      <span className="demo-account-creds">
                        {account.email} · {account.password}
                      </span>
                    </span>
                    <span className="demo-account-fill">Fill →</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  )
}
