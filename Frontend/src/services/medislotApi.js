import { apiRequest, resolveMediaUrl } from './apiClient.js'

function unwrapAppointment(payload) {
  if (!payload || typeof payload !== 'object') return payload
  return payload.appointment || payload.data || payload.result || payload
}

function unwrapAppointmentList(payload) {
  if (Array.isArray(payload)) return payload
  if (!payload || typeof payload !== 'object') return []
  if (Array.isArray(payload.appointments)) return payload.appointments
  if (Array.isArray(payload.data)) return payload.data
  if (Array.isArray(payload.results)) return payload.results
  return []
}

export function normalizeDoctor(raw) {
  if (!raw || typeof raw !== 'object') return null
  const id = raw.id || raw._id
  return {
    id: id ? String(id) : '',
    name: raw.name || 'Doctor',
    specialization: raw.specialization || '',
    consultationFee: Number(raw.consultationFee) || 0,
    isAvailable: raw.isAvailable !== false,
    photoUrl: resolveMediaUrl(raw.photoUrl),
    rawPhotoUrl: raw.photoUrl || '',
    averageRating: Number(raw.averageRating) || 0,
    totalRatings: Number(raw.totalRatings) || 0,
    experience: raw.experience ?? 5,
    availability: raw.availability || 'Mon – Fri · 9:00 AM – 1:00 PM',
    location: raw.location || 'Main Clinic',
  }
}

export function normalizeAppointment(raw) {
  const source = unwrapAppointment(raw)
  if (!source || typeof source !== 'object') return null

  const doctor =
    (source.doctor && typeof source.doctor === 'object' ? source.doctor : null) ||
    (source.doctorId && typeof source.doctorId === 'object' ? source.doctorId : null)
  const patient =
    (source.patient && typeof source.patient === 'object' ? source.patient : null) ||
    (source.patientId && typeof source.patientId === 'object' ? source.patientId : null)
  const id = source.id || source._id || source.appointmentId || source.appointmentNo
  const resolvedDoctorId =
    typeof source.doctorId === 'string'
      ? source.doctorId
      : doctor?._id || doctor?.id || ''

  return {
    id: id ? String(id) : '',
    appointmentNo: source.appointmentNo || source.appointmentNumber || '',
    doctorId: resolvedDoctorId ? String(resolvedDoctorId) : '',
    doctorName: source.doctorName || doctor?.name || 'Doctor',
    doctorSpecialization: doctor?.specialization || '',
    doctorPhotoUrl: resolveMediaUrl(doctor?.photoUrl),
    patientName: source.patientName || patient?.name || source.patient || 'Patient',
    patientPhone: patient?.phone || '',
    patientPhotoUrl: resolveMediaUrl(patient?.photoUrl),
    date: source.date,
    timeSlot: source.timeSlot,
    visitType: source.visitType,
    status: source.status,
    fee: source.fee ?? source.consultationFee ?? source.totalFee ?? 0,
    rating: source.rating ?? null,
    review: source.review || '',
    ratedAt: source.ratedAt || null,
  }
}

export async function fetchDoctors() {
  const payload = await apiRequest('/api/v1/doctors', { skipAuth: true })
  const list = Array.isArray(payload?.doctors)
    ? payload.doctors
    : Array.isArray(payload)
      ? payload
      : []
  return list.map(normalizeDoctor).filter(Boolean)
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

export async function updateAppointmentStatus(id, status) {
  const response = await apiRequest(`/api/v1/appointments/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
  return normalizeAppointment(response)
}

export async function submitAppointmentReview(id, { rating, review }) {
  const response = await apiRequest(`/api/v1/appointments/${id}/review`, {
    method: 'POST',
    body: JSON.stringify({ rating, review }),
  })
  return {
    appointment: normalizeAppointment(response),
    doctorRating: response?.doctorRating || null,
  }
}

export async function registerDoctorRequest(formData, provisioningKey) {
  const data = await apiRequest('/api/v1/doctors/register', {
    method: 'POST',
    headers: provisioningKey
      ? { 'x-doctor-provisioning-key': provisioningKey }
      : undefined,
    body: formData,
  })
  return {
    token: data.token,
    role: data.user?.role || 'doctor',
    user: data.user,
    doctor: normalizeDoctor(data.doctor),
  }
}

export async function fetchMyDoctorProfile() {
  const data = await apiRequest('/api/v1/doctors/profile/me')
  return {
    doctor: normalizeDoctor(data.doctor),
    user: data.user || null,
  }
}

export async function updateMyDoctorProfile(payload) {
  const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData
  const data = await apiRequest('/api/v1/doctors/profile/me', {
    method: 'PATCH',
    body: isFormData ? payload : JSON.stringify(payload),
  })
  return normalizeDoctor(data.doctor)
}

export async function fetchMyDoctorAppointments() {
  const data = await apiRequest('/api/v1/doctors/my-appointments')
  return {
    appointments: unwrapAppointmentList(data).map(normalizeAppointment).filter(Boolean),
    doctor: normalizeDoctor(data.doctor),
  }
}

export async function fetchMyDoctorReviews() {
  const data = await apiRequest('/api/v1/doctors/my-reviews')
  return {
    averageRating: Number(data.averageRating) || 0,
    totalRatings: Number(data.totalRatings) || 0,
    reviews: (data.reviews || []).map((item) => ({
      id: item._id || item.id,
      appointmentNo: item.appointmentNo,
      date: item.date,
      timeSlot: item.timeSlot,
      visitType: item.visitType,
      rating: item.rating,
      review: item.review || '',
      ratedAt: item.ratedAt,
      patientName: item.patientId?.name || 'Patient',
    })),
  }
}

export async function loginRequest(email, password) {
  const data = await apiRequest('/api/v1/auth/login', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({
      email: String(email).trim(),
      password,
    }),
  })
  return {
    token: data.token,
    role: data.user?.role,
    user: data.user,
  }
}

export async function registerRequest({ name, email, password, phone }) {
  const data = await apiRequest('/api/v1/auth/register', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({
      name: String(name).trim(),
      email: String(email).trim(),
      password,
      phone: String(phone || '').trim(),
    }),
  })
  return {
    token: data.token,
    role: data.user?.role,
    user: data.user,
  }
}

export async function fetchAdminOverview() {
  const data = await apiRequest('/api/v1/admin/overview')
  return {
    stats: data.stats || {
      totalAppointments: 0,
      todayAppointments: 0,
      totalDoctors: 0,
      totalPatients: 0,
    },
    todayAppointments: (data.todayAppointments || [])
      .map(normalizeAppointment)
      .filter(Boolean),
    allAppointments: (data.allAppointments || [])
      .map(normalizeAppointment)
      .filter(Boolean),
  }
}

export async function adminCreateDoctor(payload) {
  const data = await apiRequest('/api/v1/doctors/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return normalizeDoctor(data.doctor)
}

export async function adminUpdateDoctor(id, updates) {
  const data = await apiRequest(`/api/v1/doctors/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  })
  return normalizeDoctor(data.doctor)
}
