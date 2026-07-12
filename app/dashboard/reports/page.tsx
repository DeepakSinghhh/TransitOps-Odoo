'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

type VehicleCostRow = {
  reg_no: string
  fuelCost: number
  maintenanceCost: number
  totalCost: number
  totalLiters: number
  acquisitionCost: number
}

export default function ReportsPage() {
  const supabase = createClient()
  const [rows, setRows] = useState<VehicleCostRow[]>([])
  const [fleetUtilization, setFleetUtilization] = useState(0)

  useEffect(() => {
    async function load() {
      const { data: vehicles } = await supabase.from('vehicles').select('*')
      const { data: fuel } = await supabase.from('fuel_logs').select('*')
      const { data: maint } = await supabase.from('maintenance_logs').select('*')

      const result: VehicleCostRow[] = (vehicles || []).map(v => {
        const fuelForV = (fuel || []).filter(f => f.vehicle_id === v.id)
        const maintForV = (maint || []).filter(m => m.vehicle_id === v.id)
        const fuelCost = fuelForV.reduce((s, f) => s + Number(f.cost), 0)
        const totalLiters = fuelForV.reduce((s, f) => s + Number(f.liters), 0)
        const maintenanceCost = maintForV.reduce((s, m) => s + Number(m.cost), 0)
        return {
          reg_no: v.reg_no,
          fuelCost,
          maintenanceCost,
          totalCost: fuelCost + maintenanceCost,
          totalLiters,
          acquisitionCost: Number(v.acquisition_cost) || 1,
        }
      })
      setRows(result)

      const total = vehicles?.length || 0
      const available = vehicles?.filter(v => v.status === 'Available').length || 0
      setFleetUtilization(total ? Math.round(((total - available) / total) * 100) : 0)
    }
    load()
  }, [])

  const totalCost = rows.reduce((s, r) => s + r.totalCost, 0)
  const totalDistance = 0 // wire from trips.planned_distance sum if you want real fuel efficiency
  const topCostliest = [...rows].sort((a, b) => b.totalCost - a.totalCost).slice(0, 5)

  function exportCSV() {
    const header = 'Vehicle,Fuel Cost,Maintenance Cost,Total Cost\n'
    const body = rows.map(r => `${r.reg_no},${r.fuelCost},${r.maintenanceCost},${r.totalCost}`).join('\n')
    const blob = new Blob([header + body], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'transitops_report.csv'
    a.click()
  }

  function exportPDF() {
    const doc = new jsPDF()
    doc.setFontSize(16)
    doc.text('TransitOps — Operational Report', 14, 15)
    doc.setFontSize(10)
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 22)
    doc.text(`Fleet Utilization: ${fleetUtilization}%   Total Operational Cost: ${totalCost}`, 14, 28)

    autoTable(doc, {
      startY: 34,
      head: [['Vehicle', 'Fuel Cost', 'Maintenance Cost', 'Total Cost']],
      body: rows.map(r => [r.reg_no, r.fuelCost, r.maintenanceCost, r.totalCost]),
    })

    doc.save('transitops_report.pdf')
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold">Reports & Analytics</h1>
        <div className="space-x-2">
          <button onClick={exportPDF} className="bg-blue-600 px-4 py-2 rounded text-sm">Export PDF</button>
          <button onClick={exportCSV} className="bg-orange-500 px-4 py-2 rounded text-sm">Export CSV</button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="border border-gray-800 rounded p-4">
          <p className="text-xs text-gray-400">Fleet Utilization</p>
          <p className="text-2xl font-bold">{fleetUtilization}%</p>
        </div>
        <div className="border border-gray-800 rounded p-4">
          <p className="text-xs text-gray-400">Operational Cost</p>
          <p className="text-2xl font-bold">{totalCost}</p>
        </div>
        <div className="border border-gray-800 rounded p-4">
          <p className="text-xs text-gray-400">Vehicles Tracked</p>
          <p className="text-2xl font-bold">{rows.length}</p>
        </div>
        <div className="border border-gray-800 rounded p-4">
          <p className="text-xs text-gray-400">Total Fuel Cost</p>
          <p className="text-2xl font-bold">{rows.reduce((s, r) => s + r.fuelCost, 0)}</p>
        </div>
      </div>

      <div className="border border-gray-800 rounded p-4 mb-6">
        <p className="text-sm mb-2">Cost by Vehicle</p>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={rows}>
            <XAxis dataKey="reg_no" stroke="#888" fontSize={12} />
            <YAxis stroke="#888" fontSize={12} />
            <Tooltip />
            <Bar dataKey="totalCost" fill="#3b82f6" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div>
        <p className="text-sm mb-2">Top Costliest Vehicles</p>
        {topCostliest.map(r => (
          <div key={r.reg_no} className="flex justify-between text-sm border-b border-gray-800 py-2">
            <span>{r.reg_no}</span><span>{r.totalCost}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
