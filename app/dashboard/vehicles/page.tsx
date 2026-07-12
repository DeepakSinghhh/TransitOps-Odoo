'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Vehicle } from '@/types/db'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

const statusColor: Record<string, string> = {
  Available: 'bg-green-600', 'On Trip': 'bg-blue-600',
  'In Shop': 'bg-orange-500', Retired: 'bg-red-600',
}

const statusOptions = ['Available', 'On Trip', 'In Shop', 'Retired']

export default function VehiclesPage() {
  const supabase = createClient()
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [sortKey, setSortKey] = useState<'reg_no' | 'max_capacity' | 'acquisition_cost'>('reg_no')
  const [sortAsc, setSortAsc] = useState(true)
  const [addOpen, setAddOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editing, setEditing] = useState<Vehicle | null>(null)
  const [form, setForm] = useState({ reg_no: '', model: '', type: '', max_capacity: '', acquisition_cost: '', region: '' })
  const [error, setError] = useState('')

  async function load() {
    const { data } = await supabase.from('vehicles').select('*').order('created_at', { ascending: false })
    setVehicles(data || [])
  }
  useEffect(() => { load() }, [])

  async function addVehicle() {
    setError('')
    const { error } = await supabase.from('vehicles').insert({
      reg_no: form.reg_no, model: form.model, type: form.type,
      max_capacity: Number(form.max_capacity), acquisition_cost: Number(form.acquisition_cost),
      region: form.region || 'Unassigned',
    })
    if (error) { setError(error.message); return }
    setAddOpen(false)
    setForm({ reg_no: '', model: '', type: '', max_capacity: '', acquisition_cost: '', region: '' })
    load()
  }

  function openEdit(v: Vehicle) {
    setEditing(v)
    setForm({
      reg_no: v.reg_no, model: v.model, type: v.type,
      max_capacity: String(v.max_capacity), acquisition_cost: String(v.acquisition_cost),
      region: v.region || '',
    })
    setEditOpen(true)
  }

  async function saveEdit() {
    if (!editing) return
    setError('')
    const { error } = await supabase.from('vehicles').update({
      model: form.model, type: form.type,
      max_capacity: Number(form.max_capacity), acquisition_cost: Number(form.acquisition_cost),
      region: form.region,
    }).eq('id', editing.id)
    if (error) { setError(error.message); return }
    setEditOpen(false)
    setEditing(null)
    load()
  }

  async function changeStatus(v: Vehicle, status: string) {
    const { error } = await supabase.from('vehicles').update({ status }).eq('id', v.id)
    if (error) { alert(error.message); return }
    load()
  }

  async function deleteVehicle(v: Vehicle) {
    if (!confirm(`Delete vehicle ${v.reg_no}? This cannot be undone.`)) return
    const { error } = await supabase.from('vehicles').delete().eq('id', v.id)
    if (error) { alert(error.message); return }
    load()
  }

  const types = ['All', ...Array.from(new Set(vehicles.map(v => v.type)))]
  const statuses = ['All', 'Available', 'On Trip', 'In Shop', 'Retired']

  const filtered = vehicles
    .filter(v => v.reg_no.toLowerCase().includes(search.toLowerCase()) || v.model.toLowerCase().includes(search.toLowerCase()))
    .filter(v => typeFilter === 'All' || v.type === typeFilter)
    .filter(v => statusFilter === 'All' || v.status === statusFilter)
    .sort((a, b) => {
      const dir = sortAsc ? 1 : -1
      if (sortKey === 'reg_no') return a.reg_no.localeCompare(b.reg_no) * dir
      return (Number(a[sortKey]) - Number(b[sortKey])) * dir
    })

  function toggleSort(key: typeof sortKey) {
    if (sortKey === key) setSortAsc(!sortAsc)
    else { setSortKey(key); setSortAsc(true) }
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-4">
        <h1 className="text-xl font-bold">Vehicle Registry</h1>
        <div className="flex gap-2">
          <Input placeholder="Search by reg no or model..." value={search} onChange={e => setSearch(e.target.value)} className="w-56" />
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-32"><SelectValue placeholder="Type" /></SelectTrigger>
            <SelectContent>{types.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-32"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>{statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger render={<Button />}>+ Add Vehicle</DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add Vehicle</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <Input placeholder="Registration No" value={form.reg_no} onChange={e => setForm({ ...form, reg_no: e.target.value })} />
                <Input placeholder="Model" value={form.model} onChange={e => setForm({ ...form, model: e.target.value })} />
                <Input placeholder="Type (Van/Truck/Mini)" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} />
                <Input placeholder="Region" value={form.region} onChange={e => setForm({ ...form, region: e.target.value })} />
                <Input placeholder="Max Capacity (kg)" type="number" value={form.max_capacity} onChange={e => setForm({ ...form, max_capacity: e.target.value })} />
                <Input placeholder="Acquisition Cost" type="number" value={form.acquisition_cost} onChange={e => setForm({ ...form, acquisition_cost: e.target.value })} />
                {error && <p className="text-red-500 text-sm">{error}</p>}
                <Button onClick={addVehicle} className="w-full">Save</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[700px]">
          <thead className="text-gray-400 text-left">
            <tr>
              <th className="py-2 cursor-pointer" onClick={() => toggleSort('reg_no')}>Reg No {sortKey === 'reg_no' ? (sortAsc ? '↑' : '↓') : ''}</th>
              <th>Model</th><th>Type</th><th>Region</th>
              <th className="cursor-pointer" onClick={() => toggleSort('max_capacity')}>Capacity {sortKey === 'max_capacity' ? (sortAsc ? '↑' : '↓') : ''}</th>
              <th>Status</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(v => (
              <tr key={v.id} className="border-t border-gray-800">
                <td className="py-2">{v.reg_no}</td>
                <td>{v.model}</td>
                <td>{v.type}</td>
                <td>{v.region}</td>
                <td>{v.max_capacity} kg</td>
                <td>
                  <Select value={v.status} onValueChange={s => changeStatus(v, s)}>
                    <SelectTrigger className="w-32 h-7">
                      <Badge className={statusColor[v.status]}>{v.status}</Badge>
                    </SelectTrigger>
                    <SelectContent>
                      {statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </td>
                <td className="space-x-2">
                  <Button size="sm" variant="outline" onClick={() => window.location.href = `/dashboard/vehicles/${v.id}/documents`}>Docs</Button>
                  <Button size="sm" variant="outline" onClick={() => openEdit(v)}>Edit</Button>
                  <Button size="sm" variant="destructive" onClick={() => deleteVehicle(v)}>Delete</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Vehicle — {editing?.reg_no}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Model" value={form.model} onChange={e => setForm({ ...form, model: e.target.value })} />
            <Input placeholder="Type" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} />
            <Input placeholder="Region" value={form.region} onChange={e => setForm({ ...form, region: e.target.value })} />
            <Input placeholder="Max Capacity (kg)" type="number" value={form.max_capacity} onChange={e => setForm({ ...form, max_capacity: e.target.value })} />
            <Input placeholder="Acquisition Cost" type="number" value={form.acquisition_cost} onChange={e => setForm({ ...form, acquisition_cost: e.target.value })} />
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <Button onClick={saveEdit} className="w-full">Save Changes</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
