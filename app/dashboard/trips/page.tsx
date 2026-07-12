'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Trip, Vehicle, Driver } from '@/types/db'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const statusColor: Record<string, string> = {
  Draft: 'bg-gray-500', Dispatched: 'bg-blue-600', Completed: 'bg-green-600', Cancelled: 'bg-red-600',
}

export default function TripsPage() {
  const supabase = createClient()
  const [trips, setTrips] = useState<Trip[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [form, setForm] = useState({ source: '', destination: '', vehicle_id: '', driver_id: '', cargo_weight: '', planned_distance: '' })
  const [error, setError] = useState('')

  async function loadAll() {
    const [t, v, d] = await Promise.all([
      supabase.from('trips').select('*').order('created_at', { ascending: false }),
      supabase.from('vehicles').select('*').eq('status', 'Available'),
      supabase.from('drivers').select('*').eq('status', 'Available'),
    ])
    setTrips(t.data || [])
    setVehicles(v.data || [])
    setDrivers(d.data || [])
  }
  useEffect(() => { loadAll() }, [])

  async function createTrip() {
    setError('')
    const selectedVehicle = vehicles.find(v => v.id === form.vehicle_id)
    if (selectedVehicle && Number(form.cargo_weight) > selectedVehicle.max_capacity) {
      setError(`Cargo weight exceeds vehicle capacity (${selectedVehicle.max_capacity} kg)`)
      return
    }
    const { error } = await supabase.from('trips').insert({
      source: form.source, destination: form.destination,
      vehicle_id: form.vehicle_id || null, driver_id: form.driver_id || null,
      cargo_weight: Number(form.cargo_weight), planned_distance: Number(form.planned_distance),
    })
    if (error) { setError(error.message); return }
    setForm({ source: '', destination: '', vehicle_id: '', driver_id: '', cargo_weight: '', planned_distance: '' })
    loadAll()
  }

  async function dispatch(tripId: string) {
    const { error } = await supabase.rpc('dispatch_trip', { p_trip_id: tripId })
    if (error) { alert(error.message); return }
    loadAll()
  }

  async function complete(tripId: string) {
    const odo = prompt('Final odometer reading?')
    const fuel = prompt('Fuel consumed (liters)?')
    if (!odo || !fuel) return
    const { error } = await supabase.rpc('complete_trip', {
      p_trip_id: tripId, p_actual_odometer: Number(odo), p_fuel_consumed: Number(fuel),
    })
    if (error) { alert(error.message); return }
    loadAll()
  }

  async function cancel(tripId: string) {
    const { error } = await supabase.rpc('cancel_trip', { p_trip_id: tripId })
    if (error) { alert(error.message); return }
    loadAll()
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <h1 className="text-xl font-bold mb-4">Create Trip</h1>
        <div className="space-y-3 border border-gray-800 p-4 rounded">
          <Input placeholder="Source" value={form.source} onChange={e => setForm({ ...form, source: e.target.value })} />
          <Input placeholder="Destination" value={form.destination} onChange={e => setForm({ ...form, destination: e.target.value })} />

          <Select value={form.vehicle_id} onValueChange={v => setForm({ ...form, vehicle_id: v })}>
            <SelectTrigger><SelectValue placeholder="Select vehicle" /></SelectTrigger>
            <SelectContent>
              {vehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.reg_no} — {v.max_capacity}kg</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={form.driver_id} onValueChange={v => setForm({ ...form, driver_id: v })}>
            <SelectTrigger><SelectValue placeholder="Select driver" /></SelectTrigger>
            <SelectContent>
              {drivers.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
            </SelectContent>
          </Select>

          <Input placeholder="Cargo Weight (kg)" type="number" value={form.cargo_weight} onChange={e => setForm({ ...form, cargo_weight: e.target.value })} />
          <Input placeholder="Planned Distance (km)" type="number" value={form.planned_distance} onChange={e => setForm({ ...form, planned_distance: e.target.value })} />
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <Button onClick={createTrip} className="w-full">Create Trip (Draft)</Button>
        </div>
      </div>

      <div>
        <h1 className="text-xl font-bold mb-4">Live Board</h1>
        <div className="space-y-2">
          {trips.map(t => (
            <div key={t.id} className="border border-gray-800 p-3 rounded flex justify-between items-center">
              <div>
                <p className="font-medium">{t.code}: {t.source} → {t.destination}</p>
                <p className="text-xs text-gray-400">{t.cargo_weight}kg · {t.planned_distance}km</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge className={statusColor[t.status]}>{t.status}</Badge>
                {t.status === 'Draft' && <Button size="sm" onClick={() => dispatch(t.id)}>Dispatch</Button>}
                {t.status === 'Dispatched' && (
                  <>
                    <Button size="sm" onClick={() => complete(t.id)}>Complete</Button>
                    <Button size="sm" variant="destructive" onClick={() => cancel(t.id)}>Cancel</Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
