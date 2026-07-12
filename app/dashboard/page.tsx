'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Vehicle } from '@/types/db'

export default function DashboardPage() {
  const supabase = createClient()
  const [allVehicles, setAllVehicles] = useState<Vehicle[]>([])
  const [trips, setTrips] = useState<{ status: string }[]>([])
  const [drivers, setDrivers] = useState<{ status: string }[]>([])

  const [typeFilter, setTypeFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [regionFilter, setRegionFilter] = useState('All')

  useEffect(() => {
    async function load() {
      const { data: v } = await supabase.from('vehicles').select('*')
      const { data: t } = await supabase.from('trips').select('status')
      const { data: d } = await supabase.from('drivers').select('status')
      setAllVehicles(v || [])
      setTrips(t || [])
      setDrivers(d || [])
    }
    load()
  }, [])

  const types = ['All', ...Array.from(new Set(allVehicles.map(v => v.type)))]
  const statuses = ['All', 'Available', 'On Trip', 'In Shop', 'Retired']
  const regions = ['All', ...Array.from(new Set(allVehicles.map(v => v.region).filter(Boolean)))]

  const filteredVehicles = allVehicles.filter(v =>
    (typeFilter === 'All' || v.type === typeFilter) &&
    (statusFilter === 'All' || v.status === statusFilter) &&
    (regionFilter === 'All' || v.region === regionFilter)
  )

  const total = filteredVehicles.length
  const available = filteredVehicles.filter(v => v.status === 'Available').length
  const maintenance = filteredVehicles.filter(v => v.status === 'In Shop').length
  const activeTrips = trips.filter(t => t.status === 'Dispatched').length
  const pendingTrips = trips.filter(t => t.status === 'Draft').length
  const onDuty = drivers.filter(d => d.status === 'On Trip').length
  const utilization = total ? Math.round(((total - available) / total) * 100) : 0

  const cards = [
    { label: 'Active Vehicles', value: total },
    { label: 'Available Vehicles', value: available },
    { label: 'Vehicles in Maintenance', value: maintenance },
    { label: 'Active Trips', value: activeTrips },
    { label: 'Pending Trips', value: pendingTrips },
    { label: 'Drivers On Duty', value: onDuty },
    { label: 'Fleet Utilization', value: `${utilization}%` },
  ]

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Dashboard</h1>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="Vehicle Type" /></SelectTrigger>
          <SelectContent>{types.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>{statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={regionFilter} onValueChange={setRegionFilter}>
          <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="Region" /></SelectTrigger>
          <SelectContent>{regions.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map(c => (
          <div key={c.label} className="border border-gray-800 rounded p-4">
            <p className="text-xs text-gray-400">{c.label}</p>
            <p className="text-2xl font-bold">{c.value}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
