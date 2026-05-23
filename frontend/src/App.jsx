import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import RoomsPage from './pages/RoomsPage'
import RoomDetailPage from './pages/RoomDetailPage'
import MyReservationsPage from './pages/MyReservationsPage'
import AdminRoomsPage from './pages/AdminRoomsPage'
import AdminReservationsPage from './pages/AdminReservationsPage'

function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex items-center justify-center h-screen">Ładowanie...</div>
  return user ? children : <Navigate to="/login" replace />
}

function AdminRoute({ children }) {
  const { user, isAdmin, loading } = useAuth()
  if (loading) return null
  return (user && isAdmin) ? children : <Navigate to="/" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
        <Route index element={<RoomsPage />} />
        <Route path="rooms/:id" element={<RoomDetailPage />} />
        <Route path="my-reservations" element={<MyReservationsPage />} />
        <Route path="admin/rooms" element={<AdminRoute><AdminRoomsPage /></AdminRoute>} />
        <Route path="admin/reservations" element={<AdminRoute><AdminReservationsPage /></AdminRoute>} />
      </Route>
    </Routes>
  )
}
