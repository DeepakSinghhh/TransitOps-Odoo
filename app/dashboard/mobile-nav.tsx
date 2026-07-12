'use client'
import { useState } from 'react'

type Link = { href: string; label: string }

export default function MobileNav({ links, role }: { links: Link[]; role: string }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="md:hidden">
      <div className="flex items-center justify-between p-4 border-b border-gray-800">
        <h2 className="font-bold">TransitOps</h2>
        <button onClick={() => setOpen(!open)} className="text-sm border border-gray-700 px-3 py-1 rounded">
          {open ? 'Close' : 'Menu'}
        </button>
      </div>
      {open && (
        <nav className="border-b border-gray-800 p-4 space-y-1 bg-black">
          <p className="text-xs text-gray-500 mb-2">{role.replace('_', ' ')}</p>
          {links.map(l => (
            <a key={l.href} href={l.href} className="block px-3 py-2 rounded text-sm hover:bg-gray-800" onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
        </nav>
      )}
    </div>
  )
}
