import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { createVerificationToken, sendVerificationEmail } from '@/lib/verify-email'

const schema = z.object({
  name:     z.string().min(2),
  email:    z.string().email(),
  password: z.string().min(6),
  lang:     z.string().default('en'),
  source:   z.enum(['web', 'mobile']).optional(),
})

export async function POST(req: NextRequest) {
  const body   = await req.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Datos invalidos.' }, { status: 400 })
  }

  const { name, email, password, lang, source } = parsed.data

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    // If exists but not verified, resend verification email
    if (!existing.emailVerified) {
      const token = await createVerificationToken(email)
      sendVerificationEmail({ email, name: existing.name ?? name, token, lang, source }).catch(console.error)
      return NextResponse.json({
        message: 'Account exists but email not verified. Verification email resent.',
        resent: true,
      }, { status: 200 })
    }
    return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 })
  }

  const hashed = await bcrypt.hash(password, 12)

  // Create user with emailVerified = null (unverified)
  const user = await prisma.user.create({
    data: { name, email, password: hashed, emailVerified: null },
  })

  // Generate token and send verification email (non-blocking)
  createVerificationToken(email)
    .then(token => sendVerificationEmail({ email, name, token, lang, source }))
    .catch(e => console.error('[register] verification email failed:', e))

  return NextResponse.json({
    id:      user.id,
    message: 'Account created. Please check your email to verify your address.',
  }, { status: 201 })
}
