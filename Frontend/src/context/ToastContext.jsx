import { useCallback, useMemo, useRef, useState } from 'react'
import { CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { ToastContext } from './toast-context.js'

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
}

const DURATION = 4200

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())

  const dismiss = useCallback((id) => {
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
    setToasts((current) =>
      current.map((toast) => (toast.id === id ? { ...toast, leaving: true } : toast)),
    )
    setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, 240)
  }, [])

  const notify = useCallback(
    ({ type = 'info', title, message }) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      setToasts((current) => [...current, { id, type, title, message, leaving: false }])
      const timer = setTimeout(() => dismiss(id), DURATION)
      timers.current.set(id, timer)
      return id
    },
    [dismiss],
  )

  const api = useMemo(
    () => ({
      notify,
      dismiss,
      success: (title, message) => notify({ type: 'success', title, message }),
      error: (title, message) => notify({ type: 'error', title, message }),
      info: (title, message) => notify({ type: 'info', title, message }),
    }),
    [notify, dismiss],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => {
          const Icon = ICONS[toast.type] || Info
          return (
            <div
              key={toast.id}
              className={`toast toast-${toast.type}${toast.leaving ? ' leaving' : ''}`}
              role="status"
            >
              <span className="toast-icon">
                <Icon size={17} />
              </span>
              <div className="toast-body">
                {toast.title && <div className="toast-title">{toast.title}</div>}
                {toast.message && <div className="toast-message">{toast.message}</div>}
              </div>
              <button
                type="button"
                className="toast-close"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
              >
                <X size={15} />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
