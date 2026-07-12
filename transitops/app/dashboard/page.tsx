'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function DashboardPage() {
  const supabase = createClient()
  const [kpis, setKpis] = useState({ active: 0, available: 0, maintenance: 0, activeTrips: 0, pendingTrips: 0, onDuty: 0 })

  useEffect(() => {
    async function load() {
      const { data: vehicles } = await supabase.from('vehicles').select('status')
      const { data: trips } = await supabase.from('trips').select('status')
      const { data: drivers } = await supabase.from('drivers').select('status')

      const total = vehicles?.length || 0
      const available = vehicles?.filter(v => v.status === 'Available').length || 0
      const maintenance = vehicles?.filter(v => v.status === 'In Shop').length || 0
      const activeTrips = trips?.filter(t => t.status === 'Dispatched').length || 0
      const pendingTrips = trips?.filter(t => t.status === 'Draft').length || 0
      const onDuty = drivers?.filter(d => d.status === 'On Trip').length || 0

      setKpis({ active: total, available, maintenance, activeTrips, pendingTrips, onDuty })
    }
    load()
  }, [])

  const utilization = kpis.active ? Math.round(((kpis.active - kpis.available) / kpis.active) * 100) : 0

  const cards = [
    { label: 'Active Vehicles', value: kpis.active },
    { label: 'Available Vehicles', value: kpis.available },
    { label: 'Vehicles in Maintenance', value: kpis.maintenance },
    { label: 'Active Trips', value: kpis.activeTrips },
    { label: 'Pending Trips', value: kpis.pendingTrips },
    { label: 'Drivers On Duty', value: kpis.onDuty },
    { label: 'Fleet Utilization', value: `${utilization}%` },
  ]

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Dashboard</h1>
      <div className="grid grid-cols-4 gap-4">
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
