'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Vehicle } from '@/types/db'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger
} from '@/components/ui/dialog'

const statusColor: Record<string, string> = {
  Available: 'bg-green-600', 'On Trip': 'bg-blue-600',
  'In Shop': 'bg-orange-500', Retired: 'bg-red-600',
}

export default function VehiclesPage() {
  const supabase = createClient()
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ reg_no: '', model: '', type: '', max_capacity: '', acquisition_cost: '' })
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
    })
    if (error) { setError(error.message); return }
    setOpen(false)
    setForm({ reg_no: '', model: '', type: '', max_capacity: '', acquisition_cost: '' })
    load()
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold">Vehicle Registry</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button>+ Add Vehicle</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Vehicle</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Registration No" value={form.reg_no} onChange={e => setForm({ ...form, reg_no: e.target.value })} />
              <Input placeholder="Model" value={form.model} onChange={e => setForm({ ...form, model: e.target.value })} />
              <Input placeholder="Type (Van/Truck/Mini)" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} />
              <Input placeholder="Max Capacity (kg)" type="number" value={form.max_capacity} onChange={e => setForm({ ...form, max_capacity: e.target.value })} />
              <Input placeholder="Acquisition Cost" type="number" value={form.acquisition_cost} onChange={e => setForm({ ...form, acquisition_cost: e.target.value })} />
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <Button onClick={addVehicle} className="w-full">Save</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <table className="w-full text-sm">
        <thead className="text-gray-400 text-left">
          <tr>
            <th className="py-2">Reg No</th><th>Model</th><th>Type</th>
            <th>Capacity</th><th>Odometer</th><th>Cost</th><th>Status</th>
          </tr>
        </thead>
        <tbody>
          {vehicles.map(v => (
            <tr key={v.id} className="border-t border-gray-800">
              <td className="py-2">{v.reg_no}</td>
              <td>{v.model}</td>
              <td>{v.type}</td>
              <td>{v.max_capacity} kg</td>
              <td>{v.odometer}</td>
              <td>{v.acquisition_cost}</td>
              <td><Badge className={statusColor[v.status]}>{v.status}</Badge></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
