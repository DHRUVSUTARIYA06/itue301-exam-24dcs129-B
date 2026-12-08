import {
  DEMO_ACCOUNTS,
  DOCTORS,
  SEED_APPOINTMENTS,
} from '../data/mockData.js'
import { apiRequest } from './apiClient.js'

const APPOINTMENTS_KEY = 'medislot.appointments'
const ACCOUNTS_KEY = 'medislot.accounts'
const NETWORK_DELAY = 600

function delay(ms = NETWORK_DELAY) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

function getAppointmentStore() {
  const stored = readJSON(APPOINTMENTS_KEY, null)
  if (Array.isArray(stored)) return stored
  writeJSON(APPOINTMENTS_KEY, SEED_APPOINTMENTS)
  return [...SEED_APPOINTMENTS]
}

function getAccountStore() {
  const stored = readJSON(ACCOUNTS_KEY, null)
  if (Array.isArray(stored)) return stored
  return []
}

function createToken() {
  const random =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2)
  return `medislot.${Date.now()}.${random}`
}

function unwrapAppointment(payload) {
  if (!payload || typeof payload !== 'object') return payload
  return (
    payload.appointment ||
    payload.data ||
    payload.result ||
    payload
  )
}

function unwrapAppointmentList(payload) {
  if (Array.isArray(payload)) return payload
  if (!payload || typeof payload !== 'object') return []
  if (Array.isArray(payload.appointments)) return payload.appointments
  if (Array.isArray(payload.data)) return payload.data
  if (Array.isArray(payload.results)) return payload.results
  return []
}

export function normalizeAppointment(raw) {
  const source = unwrapAppointment(raw)
  if (!source || typeof source !== 'object') return null

  const doctor = source.doctor && typeof source.doctor === 'object' ? source.doctor : null
  const patient = source.patient && typeof source.patient === 'object' ? source.patient : null
  const id = source.id || source._id || source.appointmentId || source.appointmentNo

  return {
    id: id ? String(id) : '',
    appointmentNo: source.appointmentNo || source.appointmentNumber || '',
    doctorId: source.doctorId || doctor?.id || doctor?._id || '',
    doctorName: source.doctorName || doctor?.name || 'Doctor',
    patientName: source.patientName || patient?.name || source.patient || 'Patient',
    date: source.date,
    timeSlot: source.timeSlot,
    visitType: source.visitType,
    status: source.status,
    fee: source.fee ?? source.consultationFee ?? source.totalFee ?? 0,
  }
}

export function fetchDoctors() {
  return delay().then(() => DOCTORS.map((doctor) => ({ ...doctor })))
}

export async function fetchMyAppointments() {
  const payload = await apiRequest('/api/v1/appointments/my')
  return unwrapAppointmentList(payload).map(normalizeAppointment).filter(Boolean)
}

export async function createAppointment(payload) {
  const response = await apiRequest('/api/v1/appointments', {
    method: 'POST',
    body: JSON.stringify({
      doctorId: payload.doctorId,
      date: payload.date,
      timeSlot: payload.timeSlot,
      visitType: payload.visitType,
    }),
  })
  return normalizeAppointment(response)
}

export async function cancelAppointment(id) {
  const response = await apiRequest(`/api/v1/appointments/${id}/cancel`, {
    method: 'PATCH',
  })
  return normalizeAppointment(response)
}

export function fetchAppointmentsForDoctor(doctorName) {
  return delay(500).then(() =>
    getAppointmentStore().filter((appt) => appt.doctorName === doctorName),
  )
}

export function loginRequest(email, password) {
  return delay(700).then(() => {
    const normalized = String(email).trim().toLowerCase()
    const accounts = [...getAccountStore(), ...DEMO_ACCOUNTS]
    const account = accounts.find(
      (item) => item.email.toLowerCase() === normalized && item.password === password,
    )
    if (!account) {
      throw new Error('Invalid email or password. Please try again.')
    }
    return {
      token: createToken(),
      role: account.role,
      user: { name: account.name, email: account.email },
    }
  })
}

export function registerRequest({ name, email, password }) {
  return delay(800).then(() => {
    const normalized = String(email).trim().toLowerCase()
    const accounts = [...getAccountStore(), ...DEMO_ACCOUNTS]
    const exists = accounts.some((item) => item.email.toLowerCase() === normalized)
    if (exists) {
      throw new Error('An account with this email already exists.')
    }
    const account = {
      name: String(name).trim(),
      email: normalized,
      password,
      role: 'patient',
    }
    writeJSON(ACCOUNTS_KEY, [...getAccountStore(), account])
    return {
      token: createToken(),
      role: account.role,
      user: { name: account.name, email: account.email },
    }
  })
}
