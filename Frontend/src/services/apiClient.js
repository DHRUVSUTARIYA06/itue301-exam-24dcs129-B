import { AUTH_STORAGE_KEY } from '../context/auth-context.js'

const API_BASE = import.meta.env.VITE_API_URL ?? ''

export function resolveMediaUrl(path) {
  if (!path) return ''
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`
}

export class ApiError extends Error {
  constructor(message, status, body) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

function readStoredToken() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed?.token || null
  } catch {
    return null
  }
}

function extractErrorMessage(body, fallback) {
  if (!body || typeof body !== 'object') return fallback
  return (
    body.error ||
    body.message ||
    body.msg ||
    (typeof body.errors === 'string' ? body.errors : null) ||
    fallback
  )
}

export async function apiRequest(path, options = {}) {
  const { skipAuth = false, token: explicitToken, headers: extraHeaders, ...rest } = options
  const token = skipAuth ? null : (explicitToken ?? readStoredToken())

  const isFormData = typeof FormData !== 'undefined' && rest.body instanceof FormData
  const headers = {
    ...(rest.body && !isFormData ? { 'Content-Type': 'application/json' } : {}),
    ...extraHeaders,
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers,
  })

  const contentType = response.headers.get('content-type') || ''
  const body = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null)

  if (!response.ok) {
    const fallback = `Request failed with status ${response.status}`
    const message =
      typeof body === 'string' && body.trim()
        ? body
        : extractErrorMessage(body, fallback)
    throw new ApiError(message, response.status, body)
  }

  return body
}
