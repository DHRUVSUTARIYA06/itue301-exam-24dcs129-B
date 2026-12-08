import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  loginRequest,
  registerDoctorRequest,
  registerRequest,
} from '../services/medislotApi.js'
import { AUTH_STORAGE_KEY, AuthContext } from './auth-context.js'

const EMPTY_AUTH = { user: null, token: null, role: null }

function readStoredAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return EMPTY_AUTH
    const parsed = JSON.parse(raw)
    if (parsed?.token && parsed?.role) {
      return {
        user: parsed.user ?? null,
        token: parsed.token,
        role: parsed.role,
      }
    }
  } catch {
    return EMPTY_AUTH
  }
  return EMPTY_AUTH
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth)

  const applySession = useCallback((session) => {
    const next = {
      user: session.user ?? null,
      token: session.token,
      role: session.role,
    }
    setAuth(next)
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next))
    return next
  }, [])

  const login = useCallback(
    async (email, password) => {
      const session = await loginRequest(email, password)
      return applySession(session)
    },
    [applySession],
  )

  const register = useCallback(
    async (payload) => {
      const session = await registerRequest(payload)
      return applySession(session)
    },
    [applySession],
  )

  const registerDoctor = useCallback(
    async (formData, provisioningKey) => {
      const session = await registerDoctorRequest(formData, provisioningKey)
      return applySession(session)
    },
    [applySession],
  )

  const logout = useCallback(() => {
    setAuth(EMPTY_AUTH)
    localStorage.removeItem(AUTH_STORAGE_KEY)
  }, [])

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === AUTH_STORAGE_KEY) {
        setAuth(readStoredAuth())
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const value = useMemo(
    () => ({
      user: auth.user,
      token: auth.token,
      role: auth.role,
      isAuthenticated: Boolean(auth.token),
      login,
      register,
      registerDoctor,
      logout,
    }),
    [auth, login, register, registerDoctor, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
