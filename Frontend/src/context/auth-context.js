import { createContext, useContext } from 'react'

export const AUTH_STORAGE_KEY = 'medislot.auth'

export const AuthContext = createContext(null)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
