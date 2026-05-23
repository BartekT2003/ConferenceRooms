import { useState, useEffect } from 'react'
import api from '../services/api'
import toast from 'react-hot-toast'
import { format } from 'date-fns'
import { pl } from 'date-fns/locale'
import { Calendar, MapPin, Users, Trash2 } from 'lucide-react'

export default function MyReservationsPage() {
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchReservations = async () => {
    try {
      const { data } = await api.get('/reservations', { params: { myOnly: true } })
      setReservations(data)
    } catch { /* interceptor handles */ }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchReservations() }, [])

  const cancel = async (id) => {
    if (!confirm('Czy na pewno chcesz anulować tę rezerwację?')) return
    try {
      await api.delete(`/reservations/${id}`)
      toast.success('Rezerwacja anulowana')
      setReservations(prev => prev.filter(r => r.id !== id))
    } catch (err) {
      toast.error(err.response?.data?.message || 'Błąd podczas anulowania')
    }
  }

  const upcoming = reservations.filter(r => new Date(r.endTime) >= new Date())
  const past = reservations.filter(r => new Date(r.endTime) < new Date())

  const ReservationCard = ({ r }) => (
    <div className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex-1">
        <div className="font-semibold text-gray-900 mb-1">{r.title}</div>
        <div className="flex flex-wrap gap-3 text-sm text-gray-500">
          <span className="flex items-center gap-1"><Calendar size={14} />
            {format(new Date(r.startTime), 'dd MMM yyyy', { locale: pl })},{' '}
            {format(new Date(r.startTime), 'HH:mm')}–{format(new Date(r.endTime), 'HH:mm')}
          </span>
          <span className="flex items-center gap-1"><MapPin size={14} /> {r.roomName}, bud. {r.roomBuilding}, p. {r.roomFloor}</span>
          <span className="flex items-center gap-1"><Users size={14} /> {r.attendeesCount} os.</span>
        </div>
        {r.description && <p className="text-sm text-gray-400 mt-1">{r.description}</p>}
      </div>
      {new Date(r.startTime) > new Date() && (
        <button onClick={() => cancel(r.id)}
          className="flex items-center gap-1 text-red-500 hover:text-red-700 text-sm border border-red-200 hover:border-red-400 rounded-lg px-3 py-1.5 transition-colors">
          <Trash2 size={14} /> Anuluj
        </button>
      )}
    </div>
  )

  if (loading) return <div className="text-center py-12 text-gray-400">Ładowanie rezerwacji...</div>

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Moje rezerwacje</h1>

      <div className="mb-8">
        <h2 className="text-lg font-semibold text-gray-700 mb-3">Nadchodzące ({upcoming.length})</h2>
        {upcoming.length === 0 ? (
          <div className="text-center py-8 text-gray-400 bg-white rounded-xl border border-gray-200">
            Brak nadchodzących rezerwacji
          </div>
        ) : (
          <div className="space-y-3">
            {upcoming.map(r => <ReservationCard key={r.id} r={r} />)}
          </div>
        )}
      </div>

      {past.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-400 mb-3">Historia ({past.length})</h2>
          <div className="space-y-3 opacity-60">
            {past.slice(0, 10).map(r => <ReservationCard key={r.id} r={r} />)}
          </div>
        </div>
      )}
    </div>
  )
}
