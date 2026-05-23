import { useState, useEffect } from 'react'
import api from '../services/api'
import toast from 'react-hot-toast'
import { format } from 'date-fns'
import { pl } from 'date-fns/locale'
import { Trash2, Search } from 'lucide-react'

export default function AdminReservationsPage() {
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [roomId, setRoomId] = useState('')
  const [rooms, setRooms] = useState([])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [resRes, roomsRes] = await Promise.all([
        api.get('/reservations', { params: { roomId: roomId || undefined, from: new Date(0).toISOString() } }),
        api.get('/rooms')
      ])
      setReservations(resRes.data)
      setRooms(roomsRes.data)
    } catch { /* interceptor */ }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchData() }, [])

  const cancel = async (id) => {
    if (!confirm('Anulować rezerwację?')) return
    try {
      await api.delete(`/reservations/${id}`)
      toast.success('Rezerwacja anulowana')
      setReservations(prev => prev.filter(r => r.id !== id))
    } catch (err) { toast.error(err.response?.data?.message || 'Błąd') }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Wszystkie rezerwacje</h1>

      <div className="flex gap-3 mb-4">
        <select value={roomId} onChange={e => setRoomId(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Wszystkie sale</option>
          {rooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        <button onClick={fetchData} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-1.5 rounded-lg text-sm hover:bg-blue-700">
          <Search size={14} /> Filtruj
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Ładowanie...</div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm min-w-[700px]">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['ID', 'Tytuł', 'Sala', 'Użytkownik', 'Termin', 'Uczestnicy', 'Akcje'].map(h => (
                  <th key={h} className="text-left px-4 py-3 font-medium text-gray-600">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {reservations.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-8 text-gray-400">Brak rezerwacji</td></tr>
              ) : reservations.map(r => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-400">#{r.id}</td>
                  <td className="px-4 py-3 font-medium">{r.title}</td>
                  <td className="px-4 py-3 text-gray-500">{r.roomName}</td>
                  <td className="px-4 py-3 text-gray-500">{r.userFullName}</td>
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                    {format(new Date(r.startTime), 'dd.MM.yyyy HH:mm', { locale: pl })} –{' '}
                    {format(new Date(r.endTime), 'HH:mm')}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{r.attendeesCount}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => cancel(r.id)} className="text-red-400 hover:text-red-600">
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
