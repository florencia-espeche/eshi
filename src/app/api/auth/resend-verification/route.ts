import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createVerificationToken, sendVerificationEmail } from '@/lib/verify-email'

export async function POST(req: NextRequest) {
  const { email, lang } = await req.json()
  if (!email) return NextResponse.json({ error: 'Email requerido' }, { status: 400 })

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, emailVerified: true },
  })

  // Always return 200 to avoid enumeration
  if (!user || user.emailVerified) {
    return NextResponse.json({ ok: true })
  }

  try {
    const token = await createVerificationToken(email)
    await sendVerificationEmail({ email, name: user.name ?? '', token, lang: lang ?? 'en' })
  } catch (err: any) {
    console.error('[resend-verification]', err.message)
    return NextResponse.json({ error: err.message }, { status: 502 })
  }

  return NextResponse.json({ ok: true })
}
