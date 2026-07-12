'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Vehicle } from '@/types/db'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type FuelLog = { id: string; vehicle_id: string; liters: number; cost: number; date: string; vehicles?: { reg_no: string } }
type Expense = { id: string; vehicle_id: string; toll: number; misc: number; date: string; vehicles?: { reg_no: string } }

export default function FuelPage() {
  const supabase = createClient()
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [fuelForm, setFuelForm] = useState({ vehicle_id: '', liters: '', cost: '' })
  const [expenseForm, setExpenseForm] = useState({ vehicle_id: '', toll: '', misc: '' })
  const [maintenanceCosts, setMaintenanceCosts] = useState<{ vehicle_id: string; cost: number }[]>([])

  async function loadAll() {
    const [v, f, e, m] = await Promise.all([
      supabase.from('vehicles').select('*'),
      supabase.from('fuel_logs').select('*, vehicles(reg_no)').order('date', { ascending: false }),
      supabase.from('expenses').select('*, vehicles(reg_no)').order('date', { ascending: false }),
      supabase.from('maintenance_logs').select('vehicle_id, cost'),
    ])
    setVehicles(v.data || [])
    setFuelLogs(f.data || [])
    setExpenses(e.data || [])
    setMaintenanceCosts(m.data || [])
  }
  useEffect(() => { loadAll() }, [])

  async function addFuel() {
    if (!fuelForm.vehicle_id || !fuelForm.liters || !fuelForm.cost) return
    await supabase.from('fuel_logs').insert({
      vehicle_id: fuelForm.vehicle_id, liters: Number(fuelForm.liters), cost: Number(fuelForm.cost),
    })
    setFuelForm({ vehicle_id: '', liters: '', cost: '' })
    loadAll()
  }

  async function addExpense() {
    if (!expenseForm.vehicle_id) return
    await supabase.from('expenses').insert({
      vehicle_id: expenseForm.vehicle_id, toll: Number(expenseForm.toll) || 0, misc: Number(expenseForm.misc) || 0,
    })
    setExpenseForm({ vehicle_id: '', toll: '', misc: '' })
    loadAll()
  }

  // Total operational cost = fuel + maintenance costs, computed here from fuel+expense (maintenance pulled separately in reports)
  const totalFuelCost = fuelLogs.reduce((s, f) => s + Number(f.cost), 0)
  const totalExpenseCost = expenses.reduce((s, e) => s + Number(e.toll) + Number(e.misc), 0)

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Fuel & Expense Management</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="border border-gray-800 p-4 rounded space-y-3">
          <h2 className="font-medium">+ Log Fuel</h2>
          <Select value={fuelForm.vehicle_id} onValueChange={v => setFuelForm({ ...fuelForm, vehicle_id: v })}>
            <SelectTrigger><SelectValue placeholder="Vehicle" /></SelectTrigger>
            <SelectContent>{vehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.reg_no}</SelectItem>)}</SelectContent>
          </Select>
          <Input placeholder="Liters" type="number" value={fuelForm.liters} onChange={e => setFuelForm({ ...fuelForm, liters: e.target.value })} />
          <Input placeholder="Cost" type="number" value={fuelForm.cost} onChange={e => setFuelForm({ ...fuelForm, cost: e.target.value })} />
          <Button onClick={addFuel} className="w-full">Save Fuel Log</Button>
        </div>

        <div className="border border-gray-800 p-4 rounded space-y-3">
          <h2 className="font-medium">+ Add Expense</h2>
          <Select value={expenseForm.vehicle_id} onValueChange={v => setExpenseForm({ ...expenseForm, vehicle_id: v })}>
            <SelectTrigger><SelectValue placeholder="Vehicle" /></SelectTrigger>
            <SelectContent>{vehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.reg_no}</SelectItem>)}</SelectContent>
          </Select>
          <Input placeholder="Toll" type="number" value={expenseForm.toll} onChange={e => setExpenseForm({ ...expenseForm, toll: e.target.value })} />
          <Input placeholder="Misc" type="number" value={expenseForm.misc} onChange={e => setExpenseForm({ ...expenseForm, misc: e.target.value })} />
          <Button onClick={addExpense} className="w-full">Save Expense</Button>
        </div>
      </div>

      <table className="w-full text-sm mb-6">
        <thead className="text-gray-400 text-left"><tr><th className="py-2">Vehicle</th><th>Date</th><th>Liters</th><th>Cost</th></tr></thead>
        <tbody>
          {fuelLogs.map(f => (
            <tr key={f.id} className="border-t border-gray-800">
              <td className="py-2">{f.vehicles?.reg_no}</td><td>{f.date}</td><td>{f.liters} L</td><td>{f.cost}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="text-right font-bold">
        Total Operational Cost (Fuel + Tolls/Misc): {totalFuelCost + totalExpenseCost}
      </p>

      <div className="mt-8">
        <p className="text-sm mb-2 text-gray-400">Total Operational Cost per Vehicle (Fuel + Maintenance)</p>
        <table className="w-full text-sm">
          <thead className="text-gray-400 text-left">
            <tr><th className="py-2">Vehicle</th><th>Fuel Cost</th><th>Maintenance Cost</th><th>Total</th></tr>
          </thead>
          <tbody>
            {vehicles.map(v => {
              const fuelCost = fuelLogs.filter(f => f.vehicle_id === v.id).reduce((s, f) => s + Number(f.cost), 0)
              const maintCost = maintenanceCosts.filter(m => m.vehicle_id === v.id).reduce((s, m) => s + Number(m.cost), 0)
              return (
                <tr key={v.id} className="border-t border-gray-800">
                  <td className="py-2">{v.reg_no}</td>
                  <td>{fuelCost}</td>
                  <td>{maintCost}</td>
                  <td className="font-bold">{fuelCost + maintCost}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
