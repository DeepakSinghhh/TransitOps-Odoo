import Link from 'next/link'

const links = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/dashboard/vehicles', label: 'Fleet' },
  { href: '/dashboard/drivers', label: 'Drivers' },
  { href: '/dashboard/trips', label: 'Trips' },
  { href: '/dashboard/maintenance', label: 'Maintenance' },
  { href: '/dashboard/fuel', label: 'Fuel & Expenses' },
  { href: '/dashboard/reports', label: 'Analytics' },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-black text-white">
      <aside className="w-56 border-r border-gray-800 p-4">
        <h2 className="font-bold mb-6">TransitOps</h2>
        <nav className="space-y-1">
          {links.map(l => (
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
