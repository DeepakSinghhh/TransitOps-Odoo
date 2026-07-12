import { createClient } from '@/lib/supabase/server'
import MobileNav from './mobile-nav'
import { ThemeToggle } from '@/components/theme-toggle'

// Prevent Next.js from caching this layout — role must be fresh on every request
export const dynamic = 'force-dynamic'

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
  const { data: profile, error } = await supabase.from('profiles').select('role').eq('id', user?.id).single()
  console.log('Layout Supabase Profile Query:', { profile, error, userId: user?.id })

  // 1st: use profiles table, 2nd: fall back to auth user_metadata, 3rd: default
  const role = profile?.role
    || (user?.user_metadata as Record<string, string> | undefined)?.role
    || 'dispatcher'
  const visibleLinks = links.filter(l => l.roles.includes(role))

  return (
    <div className="flex min-h-screen bg-black text-white">
      {/* Desktop sidebar */}
      <aside className="hidden md:block w-56 border-r border-gray-800 p-4 shrink-0">
        <h2 className="font-bold mb-1">TransitOps</h2>
        <div className="flex items-center gap-2 mb-6">
          <p className="text-xs text-gray-500">{role.replace('_', ' ')}</p>
          <ThemeToggle />
        </div>
        <nav className="space-y-1">
          {visibleLinks.map(l => (
            <a key={l.href} href={l.href} className="block px-3 py-2 rounded text-sm hover:bg-gray-800">
              {l.label}
            </a>
          ))}
        </nav>
      </aside>

      {/* Mobile nav (client component, handles its own open/close state) */}
      <MobileNav links={visibleLinks} role={role} />

      <main className="flex-1 p-4 md:p-6 min-w-0">{children}</main>
    </div>
  )
}
