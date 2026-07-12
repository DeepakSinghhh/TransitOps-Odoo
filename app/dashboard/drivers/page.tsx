'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Driver } from '@/types/db'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

const statusColor: Record<string, string> = {
  Available: 'bg-green-600', 'On Trip': 'bg-blue-600',
  'Off Duty': 'bg-gray-500', Suspended: 'bg-red-600',
}

export default function DriversPage() {
  const supabase = createClient()
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', license_no: '', license_category: '', license_expiry: '', contact: '' })
  const [error, setError] = useState('')

  async function load() {
    const { data } = await supabase.from('drivers').select('*').order('created_at', { ascending: false })
    setDrivers(data || [])
  }
  useEffect(() => { load() }, [])

  async function addDriver() {
    setError('')
    const { error } = await supabase.from('drivers').insert(form)
    if (error) { setError(error.message); return }
    setOpen(false)
    setForm({ name: '', license_no: '', license_category: '', license_expiry: '', contact: '' })
    load()
  }

  const isExpired = (d: string) => new Date(d) < new Date()

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold">Drivers & Safety Profiles</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button>+ Add Driver</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Driver</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              <Input placeholder="License No" value={form.license_no} onChange={e => setForm({ ...form, license_no: e.target.value })} />
              <Input placeholder="Category (LMV/HMV)" value={form.license_category} onChange={e => setForm({ ...form, license_category: e.target.value })} />
              <Input type="date" value={form.license_expiry} onChange={e => setForm({ ...form, license_expiry: e.target.value })} />
              <Input placeholder="Contact" value={form.contact} onChange={e => setForm({ ...form, contact: e.target.value })} />
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <Button onClick={addDriver} className="w-full">Save</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <table className="w-full text-sm">
        <thead className="text-gray-400 text-left">
          <tr><th className="py-2">Name</th><th>License</th><th>Expiry</th><th>Safety</th><th>Status</th></tr>
        </thead>
        <tbody>
          {drivers.map(d => (
            <tr key={d.id} className="border-t border-gray-800">
              <td className="py-2">{d.name}</td>
              <td>{d.license_no}</td>
              <td className={isExpired(d.license_expiry) ? 'text-red-500' : ''}>
                {d.license_expiry}{isExpired(d.license_expiry) ? ' (EXPIRED)' : ''}
              </td>
              <td>{d.safety_score}%</td>
              <td><Badge className={statusColor[d.status]}>{d.status}</Badge></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
