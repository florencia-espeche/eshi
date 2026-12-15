import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { signMobileToken } from '@/lib/mobile-auth'

const schema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
})

// POST /api/mobile/auth/register
// Crea el usuario con emailVerified ya seteado (a diferencia del sitio, que
// exige verificación por mail) — la app mobile todavía no tiene esa pantalla
// intermedia, así que habilita el login inmediato tras registrarse.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_input', details: parsed.error.flatten() }, { status: 400 })
  }
  const { name, email, password } = parsed.data

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    return NextResponse.json({ error: 'email_taken' }, { status: 409 })
  }

  const hash = await bcrypt.hash(password, 10)
  const user = await prisma.user.create({
    data: { name, email, password: hash, emailVerified: new Date() },
  })

  const token = signMobileToken({ userId: user.id, email: user.email })
  return NextResponse.json({
    token,
    user: { id: user.id, name: user.name, email: user.email },
  })
}
