// app/dashboard/layout.tsx
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

const links = [
  { href: '/dashboard', label: 'Dashboard', roles: ['fleet_manager', 'dispatcher', 'safety_officer', 'financial_analyst'] },
  { href: '/dashboard/vehicles', label: 'Fleet', roles: ['fleet_manager', 'dispatcher'] },
  { href: '/dashboard/drivers', label: 'Drivers', roles: ['fleet_manager', 'dispatcher', 'safety_officer'] },
  { href: '/dashboard/trips', label: 'Trips', roles: ['fleet_manager', 'dispatcher'] },
  { href: '/dashboard/maintenance', label: 'Maintenance', roles: ['fleet_manager'] },
  { href: '/dashboard/fuel', label: 'Fuel & Expenses', roles: ['fleet_manager', 'financial_analyst'] },
  { href: '/dashboard/reports', label: 'Analytics', roles: ['fleet_manager', 'financial_analyst'] },
  { href: '/dashboard/settings', label: 'Settings', roles: ['fleet_manager'] },
]

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user?.id).single()
  const role = profile?.role || 'dispatcher'

  const visibleLinks = links.filter(l => l.roles.includes(role))

  return (
    <div className="flex min-h-screen bg-black text-white">
      <aside className="w-56 border-r border-gray-800 p-4">
        <h2 className="font-bold mb-1">TransitOps</h2>
        <p className="text-xs text-gray-500 mb-6">{role.replace('_', ' ')}</p>
        <nav className="space-y-1">
          {visibleLinks.map(l => (
            <Link key={l.href} href={l.href} className="block px-3 py-2 rounded text-sm hover:bg-gray-800">
              {l.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  )
}
