import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Spinner from './components/Spinner.jsx'
import LoginPage from './pages/LoginPage.jsx'
import BookAppointmentPage from './pages/BookAppointmentPage.jsx'
import MyAppointmentsPage from './pages/MyAppointmentsPage.jsx'

const DoctorPanel = lazy(() => import('./pages/DoctorPanel.jsx'))

function DoctorPanelFallback() {
  return (
    <div className="page">
      <div className="panel">
        <div className="loading-block">
          <Spinner size={26} />
          Loading doctor tools…
        </div>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/book" element={<BookAppointmentPage />} />
          <Route path="/my-appointments" element={<MyAppointmentsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="doctor" />}>
        <Route element={<AppLayout />}>
          <Route
            path="/doctor"
            element={
              <Suspense fallback={<DoctorPanelFallback />}>
                <DoctorPanel />
              </Suspense>
            }
          />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
