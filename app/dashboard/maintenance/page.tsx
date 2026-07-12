'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Vehicle } from '@/types/db'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type MaintenanceLog = {
  id: string
  vehicle_id: string
  service_type: string
  vendor: string
  cost: number
  date: string
  status: string
  vehicles?: { reg_no: string }
}

export default function MaintenancePage() {
  const supabase = createClient()
  const [logs, setLogs] = useState<MaintenanceLog[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [form, setForm] = useState({ vehicle_id: '', service_type: '', vendor: '', cost: '' })
  const [error, setError] = useState('')

  async function loadAll() {
    const [l, v] = await Promise.all([
      supabase.from('maintenance_logs').select('*, vehicles(reg_no)').order('created_at', { ascending: false }),
      // vehicle must be Available OR already In Shop (for closing) - so just fetch all non-retired
      supabase.from('vehicles').select('*').neq('status', 'Retired'),
    ])
    setLogs(l.data || [])
    setVehicles(v.data || [])
  }
  useEffect(() => { loadAll() }, [])

  async function addLog() {
    setError('')
    if (!form.vehicle_id || !form.service_type) { setError('Vehicle and service type required'); return }
    const { error } = await supabase.from('maintenance_logs').insert({
      vehicle_id: form.vehicle_id,
      service_type: form.service_type,
      vendor: form.vendor,
      cost: Number(form.cost) || 0,
      status: 'Active',
    })
    if (error) { setError(error.message); return }
    setForm({ vehicle_id: '', service_type: '', vendor: '', cost: '' })
    loadAll()
  }

  async function closeLog(logId: string) {
    const { error } = await supabase.from('maintenance_logs').update({ status: 'Completed' }).eq('id', logId)
    if (error) { alert(error.message); return }
    loadAll()
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <h1 className="text-xl font-bold mb-4">Log Service Record</h1>
        <div className="space-y-3 border border-gray-800 p-4 rounded">
          <Select value={form.vehicle_id} onValueChange={v => setForm({ ...form, vehicle_id: v })}>
            <SelectTrigger><SelectValue placeholder="Select vehicle" /></SelectTrigger>
            <SelectContent>
              {vehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.reg_no} ({v.status})</SelectItem>)}
            </SelectContent>
          </Select>
          <Input placeholder="Service Type (Oil Change, Tyre Replace...)" value={form.service_type} onChange={e => setForm({ ...form, service_type: e.target.value })} />
          <Input placeholder="Vendor" value={form.vendor} onChange={e => setForm({ ...form, vendor: e.target.value })} />
          <Input placeholder="Cost" type="number" value={form.cost} onChange={e => setForm({ ...form, cost: e.target.value })} />
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <Button onClick={addLog} className="w-full">Save (sets vehicle to In Shop)</Button>
        </div>
      </div>

      <div>
        <h1 className="text-xl font-bold mb-4">Service Log</h1>
        <div className="space-y-2">
          {logs.map(l => (
            <div key={l.id} className="border border-gray-800 p-3 rounded flex justify-between items-center">
              <div>
                <p className="font-medium">{l.vehicles?.reg_no} — {l.service_type}</p>
                <p className="text-xs text-gray-400">{l.vendor} · {l.cost} · {l.date}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge className={l.status === 'Active' ? 'bg-orange-500' : 'bg-green-600'}>{l.status}</Badge>
                {l.status === 'Active' && <Button size="sm" onClick={() => closeLog(l.id)}>Close</Button>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
