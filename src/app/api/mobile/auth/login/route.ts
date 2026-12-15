import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { signMobileToken } from '@/lib/mobile-auth'
import { checkRateLimit, getClientIp } from '@/lib/mobile-security'

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

// POST /api/mobile/auth/login
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_input' }, { status: 400 })
  }
  const { email, password } = parsed.data

  // Máximo 5 intentos cada 15 minutos por combinación IP+email — frena
  // fuerza bruta/credential stuffing sin bloquear a todo el mundo si es
  // solo UN usuario el que se equivoca de contraseña varias veces.
  const rateLimitKey = `login:${getClientIp(req)}:${email.toLowerCase()}`
  if (!checkRateLimit(rateLimitKey, 5, 15 * 60 * 1000)) {
    return NextResponse.json({ error: 'too_many_attempts' }, { status: 429 })
  }

  const user = await prisma.user.findUnique({ where: { email } })
  if (!user || !user.password) {
    return NextResponse.json({ error: 'invalid_credentials' }, { status: 401 })
  }

  const valid = await bcrypt.compare(password, user.password)
  if (!valid) {
    return NextResponse.json({ error: 'invalid_credentials' }, { status: 401 })
  }

  if (!user.emailVerified) {
    return NextResponse.json({ error: 'email_not_verified' }, { status: 403 })
  }

  const token = signMobileToken({ userId: user.id, email: user.email })
  return NextResponse.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, image: user.image },
  })
}
