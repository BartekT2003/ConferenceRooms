import { useState } from 'react'
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Calendar, Building2, LogOut, User, Settings, Menu, X } from 'lucide-react'

export default function Layout() {
  const { user, logout, isAdmin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const closeMenu = () => setMenuOpen(false)

  const navLinks = [
    { to: '/', label: 'Sale', icon: <Building2 size={16} /> },
    { to: '/my-reservations', label: 'Moje rezerwacje', icon: <Calendar size={16} /> },
    ...(isAdmin ? [
      { to: '/admin/rooms', label: 'Zarządzaj salami', icon: <Settings size={16} /> },
      { to: '/admin/reservations', label: 'Wszystkie rezerwacje', icon: <Settings size={16} /> },
    ] : []),
  ]

  const isActive = (to) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to)

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navbar */}
      <nav className="bg-blue-700 text-white shadow-lg relative z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">

            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 font-bold text-xl flex-shrink-0" onClick={closeMenu}>
              <Building2 size={24} />
              RoomBook
            </Link>

            {/* Desktop links */}
            <div className="hidden md:flex gap-1 flex-1 ml-8">
              {navLinks.map(link => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                    isActive(link.to)
                      ? 'bg-blue-800 text-white'
                      : 'hover:bg-blue-600 text-blue-100'
                  }`}
                >
                  {link.icon} {link.label}
                </Link>
              ))}
            </div>

            {/* Right side */}
            <div className="flex items-center gap-2">
              {/* User info – pełne na md+, skrócone na mobile */}
              <span className="hidden sm:flex items-center gap-1 text-sm text-blue-100">
                <User size={15} />
                <span className="hidden lg:inline">{user?.firstName} {user?.lastName}</span>
                <span className="lg:hidden">{user?.firstName}</span>
                {isAdmin && (
                  <span className="bg-yellow-400 text-yellow-900 text-xs px-1.5 py-0.5 rounded ml-1 font-medium">
                    Admin
                  </span>
                )}
              </span>

              {/* Logout – desktop */}
              <button
                onClick={handleLogout}
                className="hidden sm:flex items-center gap-1 text-sm text-blue-100 hover:text-white hover:bg-blue-600 px-2 py-1.5 rounded-lg transition-colors"
              >
                <LogOut size={16} />
                <span className="hidden lg:inline">Wyloguj</span>
              </button>

              {/* Hamburger – mobile only */}
              <button
                onClick={() => setMenuOpen(prev => !prev)}
                className="md:hidden flex items-center justify-center w-9 h-9 rounded-lg hover:bg-blue-600 transition-colors"
                aria-label="Menu"
              >
                {menuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile dropdown menu */}
        {menuOpen && (
          <div className="md:hidden border-t border-blue-600 bg-blue-700">
            <div className="px-4 py-3 space-y-1">
              {navLinks.map(link => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={closeMenu}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    isActive(link.to)
                      ? 'bg-blue-800 text-white font-medium'
                      : 'text-blue-100 hover:bg-blue-600'
                  }`}
                >
                  {link.icon} {link.label}
                </Link>
              ))}

              {/* Separator */}
              <div className="border-t border-blue-600 my-2" />

              {/* User + logout w menu mobilnym */}
              <div className="flex items-center justify-between px-3 py-2">
                <span className="flex items-center gap-2 text-sm text-blue-100">
                  <User size={16} />
                  {user?.firstName} {user?.lastName}
                  {isAdmin && (
                    <span className="bg-yellow-400 text-yellow-900 text-xs px-1.5 py-0.5 rounded font-medium">
                      Admin
                    </span>
                  )}
                </span>
                <button
                  onClick={() => { closeMenu(); handleLogout() }}
                  className="flex items-center gap-1 text-sm text-blue-100 hover:text-white bg-blue-600 hover:bg-blue-500 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <LogOut size={15} /> Wyloguj
                </button>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Overlay – kliknięcie poza menu je zamyka */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-30 md:hidden"
          onClick={closeMenu}
        />
      )}

      {/* Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
        <Outlet />
      </main>

      <footer className="bg-gray-800 text-gray-400 text-center py-4 text-sm">
        © 2026 RoomBook – System Rezerwacji Sal Konferencyjnych
      </footer>
    </div>
  )
}
