import { Outlet } from 'react-router-dom'
import NavBar from './NavBar.jsx'

export default function AppLayout() {
  return (
    <div className="software-shell">
      <NavBar />
      <main className="software-main">
        <Outlet />
      </main>
    </div>
  )
}
