export const STATUS_COLOR_MAP = {
  booked: 'blue',
  'checked-in': 'teal',
  'in-consultation': 'orange',
  completed: 'green',
  cancelled: 'grey',
}

export const STATUS_LABELS = {
  booked: 'Booked',
  'checked-in': 'Checked-in',
  'in-consultation': 'In Consultation',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export function statusClass(status) {
  const key = STATUS_COLOR_MAP[status] ? status : 'cancelled'
  return `status-${key}`
}

export function statusLabel(status) {
  return STATUS_LABELS[status] || status
}

export function formatDate(isoDate) {
  if (!isoDate) return '—'
  const parts = String(isoDate).slice(0, 10).split('-')
  if (parts.length !== 3) return String(isoDate)
  const [year, month, day] = parts
  return `${day}/${month}/${year}`
}

export function formatCurrency(amount) {
  const value = Number.isFinite(Number(amount)) ? Number(amount) : 0
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value)
}

export function getInitials(name = '') {
  return name
    .replace(/^dr\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function calculateFee(consultationFee, visitType) {
  const fee = Number(consultationFee) || 0
  if (visitType === 'video') {
    return Math.round(fee * 0.8)
  }
  return fee
}

export function todayISO() {
  const now = new Date()
  const offset = now.getTimezoneOffset()
  const local = new Date(now.getTime() - offset * 60_000)
  return local.toISOString().slice(0, 10)
}

export function isPastDate(isoDate) {
  if (!isoDate) return false
  return isoDate < todayISO()
}
