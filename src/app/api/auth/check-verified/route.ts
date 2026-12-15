import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function POST(req: NextRequest) {
  const { email, password } = await req.json()
  if (!email || !password) return NextResponse.json({ ok: true })

  const user = await prisma.user.findUnique({ where: { email } })
  if (!user || !user.password) return NextResponse.json({ ok: true })

  const valid = await bcrypt.compare(password, user.password)
  if (!valid) return NextResponse.json({ ok: true }) // let NextAuth handle wrong pw

  if (!user.emailVerified) {
    return NextResponse.json({ ok: false, reason: 'EMAIL_NOT_VERIFIED' })
  }

  return NextResponse.json({ ok: true })
}
