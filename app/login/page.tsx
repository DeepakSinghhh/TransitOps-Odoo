'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const roles = [
  { value: 'fleet_manager', label: 'Fleet Manager' },
  { value: 'dispatcher', label: 'Dispatcher' },
  { value: 'safety_officer', label: 'Safety Officer' },
  { value: 'financial_analyst', label: 'Financial Analyst' },
]

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('dispatcher')
  const [error, setError] = useState('')
  const router = useRouter()
  const supabase = createClient()

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); return }
    router.push('/dashboard')
    router.refresh()
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { role } }, // passed as raw_user_meta_data, read by the trigger
    })
    if (error) { setError(error.message); return }
    router.push('/dashboard')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-black text-white">
      <form onSubmit={handleLogin} className="w-80 space-y-4 border border-gray-700 p-6 rounded-md">
        <h1 className="text-xl font-bold">TransitOps</h1>
        <p className="text-sm text-gray-400">Sign in to your account</p>
        <Input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
        <Input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />

        <div>
          <p className="text-xs text-gray-500 mb-1">Role (used when creating a new account)</p>
          <Select value={role} onValueChange={(val) => { if (val) setRole(val) }}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {roles.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}
        <Button type="submit" className="w-full">Sign In</Button>
        <Button type="button" variant="outline" className="w-full" onClick={handleSignup}>
          Create account with this role
        </Button>
      </form>
    </div>
  )
}
