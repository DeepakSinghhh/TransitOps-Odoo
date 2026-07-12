'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Driver } from '@/types/db'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

const statusColor: Record<string, string> = {
  Available: 'bg-green-600', 'On Trip': 'bg-blue-600',
  'Off Duty': 'bg-gray-500', Suspended: 'bg-red-600',
}
const statusOptions = ['Available', 'On Trip', 'Off Duty', 'Suspended']

export default function DriversPage() {
  const supabase = createClient()
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editing, setEditing] = useState<Driver | null>(null)
  const [form, setForm] = useState({ name: '', license_no: '', license_category: '', license_expiry: '', contact: '', safety_score: '' })
  const [error, setError] = useState('')

  async function load() {
    const { data } = await supabase.from('drivers').select('*').order('created_at', { ascending: false })
    setDrivers(data || [])
  }
  useEffect(() => { load() }, [])

  async function addDriver() {
    setError('')
    const { error } = await supabase.from('drivers').insert({
      name: form.name, license_no: form.license_no, license_category: form.license_category,
      license_expiry: form.license_expiry, contact: form.contact,
      safety_score: Number(form.safety_score) || 100,
    })
    if (error) { setError(error.message); return }
    setAddOpen(false)
    setForm({ name: '', license_no: '', license_category: '', license_expiry: '', contact: '', safety_score: '' })
    load()
  }

  function openEdit(d: Driver) {
    setEditing(d)
    setForm({
      name: d.name, license_no: d.license_no, license_category: d.license_category,
      license_expiry: d.license_expiry, contact: d.contact, safety_score: String(d.safety_score),
    })
    setEditOpen(true)
  }

  async function saveEdit() {
    if (!editing) return
    setError('')
    const { error } = await supabase.from('drivers').update({
      name: form.name, license_category: form.license_category,
      license_expiry: form.license_expiry, contact: form.contact,
      safety_score: Number(form.safety_score),
    }).eq('id', editing.id)
    if (error) { setError(error.message); return }
    setEditOpen(false)
    setEditing(null)
    load()
  }

  async function changeStatus(d: Driver, status: string) {
    const { error } = await supabase.from('drivers').update({ status }).eq('id', d.id)
    if (error) { alert(error.message); return }
    load()
  }

  async function deleteDriver(d: Driver) {
    if (!confirm(`Delete driver ${d.name}? This cannot be undone.`)) return
    const { error } = await supabase.from('drivers').delete().eq('id', d.id)
    if (error) { alert(error.message); return }
    load()
  }

  async function sendReminders() {
    const { data, error } = await supabase.functions.invoke('license-reminder')
    if (error) { alert('Failed: ' + error.message); return }
    alert('Reminder check complete: ' + JSON.stringify(data))
  }

  const isExpired = (d: string) => new Date(d) < new Date()

  const filtered = drivers.filter(d =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    d.license_no.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-4">
        <h1 className="text-xl font-bold">Drivers & Safety Profiles</h1>
        <div className="flex gap-2">
          <Input placeholder="Search by name or license..." value={search} onChange={e => setSearch(e.target.value)} className="w-56" />
          <Button variant="outline" onClick={sendReminders}>Send License Reminders</Button>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger render={<Button />}>+ Add Driver</DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add Driver</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <Input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                <Input placeholder="License No" value={form.license_no} onChange={e => setForm({ ...form, license_no: e.target.value })} />
                <Input placeholder="Category (LMV/HMV)" value={form.license_category} onChange={e => setForm({ ...form, license_category: e.target.value })} />
                <Input type="date" value={form.license_expiry} onChange={e => setForm({ ...form, license_expiry: e.target.value })} />
                <Input placeholder="Contact" value={form.contact} onChange={e => setForm({ ...form, contact: e.target.value })} />
                <Input placeholder="Safety Score" type="number" value={form.safety_score} onChange={e => setForm({ ...form, safety_score: e.target.value })} />
                {error && <p className="text-red-500 text-sm">{error}</p>}
                <Button onClick={addDriver} className="w-full">Save</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[700px]">
          <thead className="text-gray-400 text-left">
            <tr><th className="py-2">Name</th><th>License</th><th>Expiry</th><th>Safety</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {filtered.map(d => (
              <tr key={d.id} className="border-t border-gray-800">
                <td className="py-2">{d.name}</td>
                <td>{d.license_no}</td>
                <td className={isExpired(d.license_expiry) ? 'text-red-500' : ''}>
                  {d.license_expiry}{isExpired(d.license_expiry) ? ' (EXPIRED)' : ''}
                </td>
                <td>{d.safety_score}%</td>
                <td>
                  <Select value={d.status} onValueChange={s => changeStatus(d, s)}>
                    <SelectTrigger className="w-32 h-7">
                      <Badge className={statusColor[d.status]}>{d.status}</Badge>
                    </SelectTrigger>
                    <SelectContent>
                      {statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </td>
                <td className="space-x-2">
                  <Button size="sm" variant="outline" onClick={() => openEdit(d)}>Edit</Button>
                  <Button size="sm" variant="destructive" onClick={() => deleteDriver(d)}>Delete</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Driver — {editing?.name}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            <Input placeholder="Category" value={form.license_category} onChange={e => setForm({ ...form, license_category: e.target.value })} />
            <Input type="date" value={form.license_expiry} onChange={e => setForm({ ...form, license_expiry: e.target.value })} />
            <Input placeholder="Contact" value={form.contact} onChange={e => setForm({ ...form, contact: e.target.value })} />
            <Input placeholder="Safety Score" type="number" value={form.safety_score} onChange={e => setForm({ ...form, safety_score: e.target.value })} />
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <Button onClick={saveEdit} className="w-full">Save Changes</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
