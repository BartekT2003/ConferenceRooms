import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { Users, MapPin, Tv, Search } from 'lucide-react'

const EQUIPMENT_ICONS = {
  projector: '📽️',
  whiteboard: '🖊️',
  TV: '📺',
  microphone: '🎤',
  flipchart: '📋'
}

export default function RoomsPage() {
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ floor: '', minCapacity: '', building: '' })

  const fetchRooms = async () => {
    setLoading(true)
    try {
      const params = {}
      if (filters.floor) params.floor = filters.floor
      if (filters.minCapacity) params.minCapacity = filters.minCapacity
      if (filters.building) params.building = filters.building
      const { data } = await api.get('/rooms', { params })
      setRooms(data)
    } catch { /* handled by interceptor */ }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchRooms() }, [])

  const parseEquipment = (eq) => {
    try { return JSON.parse(eq) } catch { return [] }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Sale konferencyjne</h1>
        <p className="text-gray-500">Wybierz salę i zarezerwuj ją na spotkanie</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap gap-3 items-end w-full">
        <div className="flex-1 min-w-[110px]">
          <label className="block text-xs font-medium text-gray-600 mb-1">Piętro</label>
          <select value={filters.floor} onChange={e => setFilters({ ...filters, floor: e.target.value })}
            className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Wszystkie</option>
            <option value="0">Parter</option>
            <option value="1">I piętro</option>
            <option value="2">II piętro</option>
          </select>
        </div>
        <div className="flex-1 min-w-[110px]">
          <label className="block text-xs font-medium text-gray-600 mb-1">Min. pojemność</label>
          <input type="number" min="1" value={filters.minCapacity}
            onChange={e => setFilters({ ...filters, minCapacity: e.target.value })}
            placeholder="np. 10"
            className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex-1 min-w-[110px]">
          <label className="block text-xs font-medium text-gray-600 mb-1">Budynek</label>
          <select value={filters.building} onChange={e => setFilters({ ...filters, building: e.target.value })}
            className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Wszystkie</option>
            <option value="A">Budynek A</option>
            <option value="B">Budynek B</option>
          </select>
        </div>
        <button onClick={fetchRooms}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-1.5 rounded-lg text-sm hover:bg-blue-700 transition-colors self-end">
          <Search size={14} /> Szukaj
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Ładowanie sal...</div>
      ) : rooms.length === 0 ? (
        <div className="text-center py-12 text-gray-400">Brak sal spełniających kryteria</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rooms.map(room => (
            <Link key={room.id} to={`/rooms/${room.id}`}
              className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md hover:border-blue-300 transition-all overflow-hidden group">
              {/* Photo or placeholder */}
              <div className="h-40 bg-gradient-to-br from-blue-100 to-blue-200 relative overflow-hidden">
                {room.thumbnailUrl ? (
                  <img src={room.thumbnailUrl} alt={room.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <Tv size={48} className="text-blue-300" />
                  </div>
                )}
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-gray-900 text-lg mb-1">{room.name}</h3>
                <div className="flex items-center gap-3 text-sm text-gray-500 mb-2">
                  <span className="flex items-center gap-1"><MapPin size={14} /> Budynek {room.building}, {room.floor === '0' ? 'Parter' : `${room.floor} piętro`}</span>
                  <span className="flex items-center gap-1"><Users size={14} /> {room.capacity} os.</span>
                </div>
                <p className="text-sm text-gray-500 line-clamp-2 mb-3">{room.description}</p>
                <div className="flex flex-wrap gap-1">
                  {parseEquipment(room.equipment).map(eq => (
                    <span key={eq} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                      {EQUIPMENT_ICONS[eq] || '⚙️'} {eq}
                    </span>
                  ))}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
