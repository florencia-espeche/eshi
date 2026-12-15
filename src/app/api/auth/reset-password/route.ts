import { NextRequest, NextResponse } from 'next/server'
import { resetPassword, validateResetToken } from '@/lib/reset-password'
import { z } from 'zod'

const schema = z.object({
  email:    z.string().email(),
  token:    z.string().min(1),
  password: z.string().min(6),
})

export async function POST(req: NextRequest) {
  const body   = await req.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Datos invalidos' }, { status: 400 })
  }

  const { email, token, password } = parsed.data

  // Validate first to return specific error
  const status = await validateResetToken(email, token)
  if (status === 'expired') {
    return NextResponse.json({ error: 'expired' }, { status: 410 })
  }
  if (status === 'invalid') {
    return NextResponse.json({ error: 'invalid' }, { status: 400 })
  }

  const ok = await resetPassword(email, token, password)
  if (!ok) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 })
  }

  return NextResponse.json({ ok: true })
}
