'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type Profile = { id: string; email: string; role: string; full_name: string | null }

const roles = ['fleet_manager', 'dispatcher', 'safety_officer', 'financial_analyst']

const accessMatrix: Record<string, string[]> = {
  fleet_manager: ['Fleet', 'Maintenance', 'Trips (view)'],
  dispatcher: ['Dashboard', 'Trips', 'Drivers (view)'],
  safety_officer: ['Drivers', 'Compliance'],
  financial_analyst: ['Fuel & Expenses', 'Analytics (view only)'],
}

export default function SettingsPage() {
  const supabase = createClient()
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [pending, setPending] = useState<Record<string, string>>({})

  async function load() {
    const { data } = await supabase.from('profiles').select('*')
    setProfiles(data || [])
  }
  useEffect(() => { load() }, [])

  async function saveChanges() {
    const updates = Object.entries(pending)
    for (const [id, role] of updates) {
      await supabase.from('profiles').update({ role }).eq('id', id)
    }
    setPending({})
    load()
  }

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Settings & RBAC</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h2 className="font-medium mb-3">Users</h2>
          <div className="space-y-2">
            {profiles.map(p => (
              <div key={p.id} className="border border-gray-800 p-3 rounded flex justify-between items-center">
                <div>
                  <p className="text-sm">{p.email}</p>
                  <p className="text-xs text-gray-400">{p.full_name || 'No name set'}</p>
                </div>
                <Select
                  value={pending[p.id] ?? p.role}
                  onValueChange={v => setPending({ ...pending, [p.id]: v as string })}
                >
                  <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {roles.map(r => <SelectItem key={r} value={r}>{r.replace('_', ' ')}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>
          {Object.keys(pending).length > 0 && (
            <Button onClick={saveChanges} className="mt-4">Save changes</Button>
          )}
        </div>

        <div>
          <h2 className="font-medium mb-3">Role-Based Access (reference)</h2>
          <table className="w-full text-sm">
            <thead className="text-gray-400 text-left">
              <tr><th className="py-2">Role</th><th>Access</th></tr>
            </thead>
            <tbody>
              {Object.entries(accessMatrix).map(([role, access]) => (
                <tr key={role} className="border-t border-gray-800">
                  <td className="py-2">{role.replace('_', ' ')}</td>
                  <td>{access.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
