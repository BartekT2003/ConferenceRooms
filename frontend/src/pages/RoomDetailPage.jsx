import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../services/api'
import toast from 'react-hot-toast'
import { Users, MapPin, Calendar, Clock, ArrowLeft } from 'lucide-react'
import { format, addHours } from 'date-fns'
import { pl } from 'date-fns/locale'

function toLocalInput(date) {
  // Convert UTC date to local datetime-local input string
  const d = new Date(date)
  const offset = d.getTimezoneOffset() * 60000
  return new Date(d - offset).toISOString().slice(0, 16)
}

function toUTC(localStr) {
  return new Date(localStr).toISOString()
}

export default function RoomDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [room, setRoom] = useState(null)
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({
    title: '',
    description: '',
    startTime: toLocalInput(addHours(new Date(), 1)),
    endTime: toLocalInput(addHours(new Date(), 2)),
    attendeesCount: 1
  })
  const [submitting, setSubmitting] = useState(false)
  const [availability, setAvailability] = useState(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [roomRes, resRes] = await Promise.all([
          api.get(`/rooms/${id}`),
          api.get('/reservations', { params: { roomId: id, from: new Date().toISOString() } })
        ])
        setRoom(roomRes.data)
        setReservations(resRes.data)
      } catch { navigate('/') }
      finally { setLoading(false) }
    }
    fetchData()
  }, [id])

  const checkAvailability = async () => {
    try {
      const { data } = await api.get(`/rooms/${id}/availability`, {
        params: { startTime: toUTC(form.startTime), endTime: toUTC(form.endTime) }
      })
      setAvailability(data)
    } catch { /* ignore */ }
  }

  useEffect(() => {
    if (form.startTime && form.endTime) checkAvailability()
  }, [form.startTime, form.endTime])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!availability?.isAvailable) {
      toast.error('Sala nie jest dostępna w wybranym terminie.')
      return
    }
    setSubmitting(true)
    try {
      await api.post('/reservations', {
        roomId: parseInt(id),
        title: form.title,
        description: form.description,
        startTime: toUTC(form.startTime),
        endTime: toUTC(form.endTime),
        attendeesCount: parseInt(form.attendeesCount)
      })
      toast.success('Rezerwacja została utworzona!')
      navigate('/my-reservations')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Błąd podczas rezerwacji')
    } finally { setSubmitting(false) }
  }

  const parseEquipment = (eq) => { try { return JSON.parse(eq) } catch { return [] } }

  if (loading) return <div className="text-center py-12 text-gray-400">Ładowanie...</div>
  if (!room) return null

  return (
    <div className="max-w-4xl mx-auto">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-blue-600 hover:underline mb-4 text-sm">
        <ArrowLeft size={16} /> Wróć do listy sal
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Room info */}
        <div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
            <div className="h-48 bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center">
              {room.thumbnailUrl ? (
                <img src={room.thumbnailUrl} alt={room.name} className="w-full h-full object-cover" />
              ) : (
                <Calendar size={64} className="text-blue-300" />
              )}
            </div>
            <div className="p-5">
              <h1 className="text-xl font-bold text-gray-900 mb-2">{room.name}</h1>
              <div className="flex flex-wrap gap-3 text-sm text-gray-500 mb-3">
                <span className="flex items-center gap-1"><MapPin size={14} /> Budynek {room.building}, piętro {room.floor}</span>
                <span className="flex items-center gap-1"><Users size={14} /> Maks. {room.capacity} osób</span>
              </div>
              <p className="text-gray-600 mb-4">{room.description}</p>
              <div className="flex flex-wrap gap-1">
                {parseEquipment(room.equipment).map(eq => (
                  <span key={eq} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{eq}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Upcoming reservations */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2"><Clock size={16} /> Nadchodzące rezerwacje</h3>
            {reservations.length === 0 ? (
              <p className="text-gray-400 text-sm">Brak zaplanowanych rezerwacji</p>
            ) : (
              <ul className="space-y-2">
                {reservations.slice(0, 5).map(r => (
                  <li key={r.id} className="text-sm bg-gray-50 rounded-lg p-3">
                    <div className="font-medium text-gray-800">{r.title}</div>
                    <div className="text-gray-500">
                      {format(new Date(r.startTime), 'dd MMM yyyy, HH:mm', { locale: pl })} –{' '}
                      {format(new Date(r.endTime), 'HH:mm')}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Booking form */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Zarezerwuj salę</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tytuł spotkania *</label>
              <input type="text" required value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="np. Daily standup"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Opis (opcjonalny)</label>
              <textarea rows={2} value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Początek *</label>
                <input type="datetime-local" required value={form.startTime}
                  onChange={e => setForm({ ...form, startTime: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Koniec *</label>
                <input type="datetime-local" required value={form.endTime}
                  onChange={e => setForm({ ...form, endTime: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Liczba uczestników *</label>
              <input type="number" required min={1} max={room.capacity} value={form.attendeesCount}
                onChange={e => setForm({ ...form, attendeesCount: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-400 mt-1">Maks. pojemność: {room.capacity} osób</p>
            </div>

            {/* Availability indicator */}
            {availability !== null && (
              <div className={`p-3 rounded-lg text-sm ${availability.isAvailable ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                {availability.isAvailable
                  ? '✅ Sala jest dostępna w wybranym terminie'
                  : `❌ Sala zajęta: ${availability.conflict?.title} (${availability.conflict ? format(new Date(availability.conflict.startTime), 'HH:mm') + '–' + format(new Date(availability.conflict.endTime), 'HH:mm') : ''})`
                }
              </div>
            )}

            <button type="submit" disabled={submitting || !availability?.isAvailable}
              className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-60 transition-colors">
              {submitting ? 'Rezerwowanie...' : 'Zarezerwuj salę'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
