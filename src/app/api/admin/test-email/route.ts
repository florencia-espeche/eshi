import { getSiteName } from '@/lib/site-name'
import { NextResponse } from 'next/server'
import { requireAdminApi } from '@/lib/require-admin'
import { Resend } from 'resend'
import { usingSandboxSender } from '@/lib/mail-recipient'

// GET /api/admin/test-email - sends a test email and returns the Resend response
// Use this to verify RESEND_API_KEY, FROM_DOMAIN and ADMIN_EMAIL are correct
export async function GET(req: Request) {
  const guard = await requireAdminApi()
  if (guard) return guard

  const apiKey = process.env.RESEND_API_KEY
  const from   = process.env.FROM_DOMAIN ?? 'onboarding@resend.dev'
  // ?to=otra@casilla.com permite probar la entrega a una casilla distinta de la del administrador (solo funciona con un dominio verificado en Resend)
  const requested = new URL(req.url).searchParams.get('to')?.trim()
  if (requested && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requested)) {
    return NextResponse.json({ error: 'La dirección indicada en ?to= no es válida' }, { status: 400 })
  }
  const to     = requested || (process.env.ADMIN_EMAIL ?? 'orespeche@hotmail.com')

  const config = {
    RESEND_API_KEY:   apiKey ? `${apiKey.slice(0, 8)}...` : 'NOT SET',
    FROM_DOMAIN: from,
    MODO: usingSandboxSender(from) ? 'PRUEBA de Resend: solo llega a la casilla de la cuenta de Resend' : 'DOMINIO PROPIO: llega a cualquier casilla',
    ADMIN_EMAIL: to,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL ?? 'NOT SET',
  }

  if (!apiKey) {
    return NextResponse.json({ error: 'RESEND_API_KEY not set', config }, { status: 500 })
  }

  const resend = new Resend(apiKey)
  const siteName = await getSiteName()
  try {
    const result = await resend.emails.send({
      from:    `${siteName} <${from}>`,
      to:      [to],
      subject: `Test email from ${siteName}`,
      html:    `<p>Test email sent at ${new Date().toISOString()}</p><pre>${JSON.stringify(config, null, 2)}</pre>`,
    })
    return NextResponse.json({ ok: true, config, resend: result })
  } catch (err: any) {
    return NextResponse.json({ error: err.message, config }, { status: 502 })
  }
}
