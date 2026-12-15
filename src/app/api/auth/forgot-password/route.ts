import { NextRequest, NextResponse } from 'next/server'
import { createPasswordResetToken, sendPasswordResetEmail } from '@/lib/reset-password'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const schema = z.object({
  email: z.string().email(),
  lang:  z.string().default('en'),
  source: z.enum(['web', 'mobile']).optional(),
})

export async function POST(req: NextRequest) {
  const body   = await req.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Email invalido' }, { status: 400 })
  }

  const { email, lang, source } = parsed.data
  console.log('[forgot-password] Request for:', email)

  // Check user exists
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true } })
  console.log('[forgot-password] User found:', !!user)

  if (!user) {
    // Return 200 to avoid email enumeration
    return NextResponse.json({ ok: true })
  }

  // Check PasswordResetToken table exists by trying to count
  try {
    const count = await prisma.passwordResetToken.count()
    console.log('[forgot-password] PasswordResetToken table exists, count:', count)
  } catch (err: any) {
    console.error('[forgot-password] PasswordResetToken table ERROR:', err.message)
    return NextResponse.json({
      error: 'Tabla PasswordResetToken no existe. Corre: npx prisma db push',
    }, { status: 500 })
  }

  const token = await createPasswordResetToken(email)
  console.log('[forgot-password] Token created:', !!token)

  if (!token) {
    return NextResponse.json({ error: 'No se pudo crear el token' }, { status: 500 })
  }

  try {
    await sendPasswordResetEmail({ email, token, lang, source })
    console.log('[forgot-password] Email sent OK')
  } catch (err: any) {
    console.error('[forgot-password] Email error:', err?.message)
    // Token was created - return partial success so user can still use the URL from logs
    return NextResponse.json({
      error: `Token creado pero email falló: ${err?.message}. Token: ${token}`,
    }, { status: 502 })
  }

  return NextResponse.json({ ok: true })
}
