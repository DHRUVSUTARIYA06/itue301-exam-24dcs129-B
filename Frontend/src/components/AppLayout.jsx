import { Outlet } from 'react-router-dom'
import NavBar from './NavBar.jsx'

export default function AppLayout() {
  return (
    <div className="app-bg">
      <NavBar />
      <main>
        <Outlet />
      </main>
    </div>
  )
}
