import { useEffect, useState } from 'react'
import './App.css'

const API_BASE = import.meta.env.VITE_API_URL || ''

async function fetchHealth(signal) {
  const response = await fetch(`${API_BASE}/api/health`, { signal })
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`)
  }
  return response.json()
}

function App() {
  const [status, setStatus] = useState('loading')
  const [health, setHealth] = useState(null)
  const [error, setError] = useState('')
  const [checkCount, setCheckCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    fetchHealth(controller.signal)
      .then((data) => {
        setHealth(data)
        setError('')
        setStatus('connected')
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        setHealth(null)
        setError(err instanceof Error ? err.message : 'Unable to reach backend')
        setStatus('error')
      })

    return () => controller.abort()
  }, [checkCount])

  const handleRecheck = () => {
    setStatus('loading')
    setError('')
    setCheckCount((count) => count + 1)
  }

  return (
    <main className="app-shell">
      <section className="hero-card">
        <span className="eyebrow">React + Node.js Setup</span>
        <h1>Full-Stack Workspace Ready</h1>
        <p className="subtitle">
          Edit <code>Frontend/src/App.jsx</code> for your React UI and{' '}
          <code>Backend/src/routes/index.js</code> for your Node.js API.
        </p>

        <div className="status-panel">
          <div className="status-row">
            <span className="status-label">Backend API (/api/health)</span>
            <span className={`badge badge-${status}`}>
              {status === 'loading' && 'Checking...'}
              {status === 'connected' && 'Connected'}
              {status === 'error' && 'Disconnected'}
            </span>
          </div>

          {status === 'connected' && health && (
            <div className="status-details">
              <p>{health.message}</p>
              <small>Checked at: {new Date(health.timestamp).toLocaleTimeString()}</small>
            </div>
          )}

          {status === 'error' && (
            <div className="status-details error-text">
              <p>{error}</p>
              <small>Run npm run dev inside Backend/ to start the API server.</small>
            </div>
          )}

          <button type="button" className="refresh-btn" onClick={handleRecheck}>
            Re-check Backend
          </button>
        </div>
      </section>
    </main>
  )
}

export default App
