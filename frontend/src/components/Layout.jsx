import { Outlet, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Calendar, Building2, LogOut, User, Settings } from 'lucide-react'

export default function Layout() {
  const { user, logout, isAdmin } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navbar */}
      <nav className="bg-blue-700 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-8">
              <Link to="/" className="flex items-center gap-2 font-bold text-xl">
                <Building2 size={24} />
                RoomBook
              </Link>
              <div className="hidden md:flex gap-4">
                <Link to="/" className="hover:text-blue-200 transition-colors flex items-center gap-1">
                  <Building2 size={16} /> Sale
                </Link>
                <Link to="/my-reservations" className="hover:text-blue-200 transition-colors flex items-center gap-1">
                  <Calendar size={16} /> Moje rezerwacje
                </Link>
                {isAdmin && (
                  <>
                    <Link to="/admin/rooms" className="hover:text-blue-200 transition-colors flex items-center gap-1">
                      <Settings size={16} /> Zarządzaj salami
                    </Link>
                    <Link to="/admin/reservations" className="hover:text-blue-200 transition-colors flex items-center gap-1">
                      <Settings size={16} /> Wszystkie rezerwacje
                    </Link>
                  </>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1 text-sm">
                <User size={16} /> {user?.firstName} {user?.lastName}
                {isAdmin && <span className="bg-yellow-400 text-yellow-900 text-xs px-1.5 py-0.5 rounded ml-1">Admin</span>}
              </span>
              <button onClick={handleLogout} className="flex items-center gap-1 hover:text-blue-200 transition-colors">
                <LogOut size={16} /> Wyloguj
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

      <footer className="bg-gray-800 text-gray-400 text-center py-4 text-sm">
        © 2026 RoomBook – System Rezerwacji Sal Konferencyjnych
      </footer>
    </div>
  )
}
