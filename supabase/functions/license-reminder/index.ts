import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

Deno.serve(async () => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  const sevenDaysFromNow = new Date()
  sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7)

  const { data: drivers } = await supabase
    .from('drivers')
    .select('name, license_no, license_expiry, contact')
    .lte('license_expiry', sevenDaysFromNow.toISOString())
    .gte('license_expiry', new Date().toISOString())

  if (!drivers || drivers.length === 0) {
    return new Response(JSON.stringify({ message: 'No expiring licenses' }))
  }

  const listHtml = drivers.map(d => `<li>${d.name} — License ${d.license_no} expires ${d.license_expiry}</li>`).join('')

  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'TransitOps <onboarding@resend.dev>',
      to: 'your-fleet-manager-email@example.com',
      subject: `${drivers.length} driver license(s) expiring soon`,
      html: `<h2>Expiring Licenses</h2><ul>${listHtml}</ul>`,
    }),
  })

  return new Response(JSON.stringify({ sent: drivers.length }))
})
