import { useState, useEffect } from 'react'
import api from '../services/api'
import toast from 'react-hot-toast'
import { PlusCircle, Edit2, Trash2, Upload } from 'lucide-react'

const emptyForm = { name: '', capacity: 10, floor: '1', building: 'A', description: '', equipment: '["projector","whiteboard"]', isActive: true }

export default function AdminRoomsPage() {
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null) // null | 'create' | 'edit'
  const [form, setForm] = useState(emptyForm)
  const [editId, setEditId] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const fetchRooms = async () => {
    const { data } = await api.get('/rooms')
    setRooms(data)
    setLoading(false)
  }

  useEffect(() => { fetchRooms() }, [])

  const openCreate = () => { setForm(emptyForm); setEditId(null); setModal('create') }
  const openEdit = (room) => {
    setForm({ name: room.name, capacity: room.capacity, floor: room.floor, building: room.building, description: room.description, equipment: room.equipment, isActive: room.isActive })
    setEditId(room.id)
    setModal('edit')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (modal === 'create') {
        await api.post('/rooms', form)
        toast.success('Sala została dodana')
      } else {
        await api.put(`/rooms/${editId}`, form)
        toast.success('Sala zaktualizowana')
      }
      setModal(null)
      fetchRooms()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Błąd')
    } finally { setSubmitting(false) }
  }

  const handleDelete = async (id) => {
    if (!confirm('Dezaktywować salę?')) return
    try {
      await api.delete(`/rooms/${id}`)
      toast.success('Sala dezaktywowana')
      fetchRooms()
    } catch (err) { toast.error(err.response?.data?.message || 'Błąd') }
  }

  const handlePhotoUpload = async (roomId, file) => {
    const formData = new FormData()
    formData.append('file', file)
    try {
      await api.post(`/rooms/${roomId}/photo`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      toast.success('Zdjęcie przesłane')
      fetchRooms()
    } catch (err) { toast.error(err.response?.data?.message || 'Błąd przesyłania') }
  }

  if (loading) return <div className="text-center py-12 text-gray-400">Ładowanie...</div>

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Zarządzanie salami</h1>
        <button onClick={openCreate} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
          <PlusCircle size={18} /> Dodaj salę
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {['Nazwa', 'Budynek', 'Piętro', 'Pojemność', 'Wyposażenie', 'Status', 'Akcje'].map(h => (
                <th key={h} className="text-left px-4 py-3 font-medium text-gray-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rooms.map(room => (
              <tr key={room.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{room.name}</td>
                <td className="px-4 py-3 text-gray-500">{room.building}</td>
                <td className="px-4 py-3 text-gray-500">{room.floor}</td>
                <td className="px-4 py-3 text-gray-500">{room.capacity} os.</td>
                <td className="px-4 py-3 text-gray-400 max-w-[150px] truncate">{room.equipment}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${room.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {room.isActive ? 'Aktywna' : 'Nieaktywna'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button onClick={() => openEdit(room)} className="text-blue-500 hover:text-blue-700"><Edit2 size={15} /></button>
                    <label className="text-green-500 hover:text-green-700 cursor-pointer">
                      <Upload size={15} />
                      <input type="file" accept="image/*" className="hidden"
                        onChange={e => e.target.files[0] && handlePhotoUpload(room.id, e.target.files[0])} />
                    </label>
                    <button onClick={() => handleDelete(room.id)} className="text-red-400 hover:text-red-600"><Trash2 size={15} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold mb-4">{modal === 'create' ? 'Dodaj nową salę' : 'Edytuj salę'}</h2>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input required placeholder="Nazwa sali" value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <div className="grid grid-cols-3 gap-3">
                <input required type="number" min={1} placeholder="Pojemność" value={form.capacity}
                  onChange={e => setForm({ ...form, capacity: parseInt(e.target.value) })}
                  className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <input required placeholder="Piętro" value={form.floor}
                  onChange={e => setForm({ ...form, floor: e.target.value })}
                  className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <input required placeholder="Budynek" value={form.building}
                  onChange={e => setForm({ ...form, building: e.target.value })}
                  className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <textarea placeholder="Opis" rows={2} value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
              <input placeholder='Wyposażenie (JSON, np. ["projector","TV"])' value={form.equipment}
                onChange={e => setForm({ ...form, equipment: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              {modal === 'edit' && (
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={form.isActive}
                    onChange={e => setForm({ ...form, isActive: e.target.checked })} />
                  Aktywna
                </label>
              )}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModal(null)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Anuluj</button>
                <button type="submit" disabled={submitting}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60">
                  {submitting ? 'Zapisywanie...' : 'Zapisz'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
