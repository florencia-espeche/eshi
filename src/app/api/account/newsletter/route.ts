import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'

// Suscribe o da de baja del newsletter al usuario con sesion iniciada (siempre usa el email de su cuenta).
export async function POST(req: Request) {
  const session = await auth()
  const email = session?.user?.email
  if (!email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => ({}))
  const active = body.active === true
  const locale = ['es', 'fr', 'it'].includes(body.lang) ? body.lang : 'en'
  try {
    await prisma.newsletterSubscription.upsert({
      where: { email },
      update: { active, locale },
      create: { email, locale, active },
    })
  } catch {
    return NextResponse.json({ error: 'DB error' }, { status: 500 })
  }
  return NextResponse.json({ ok: true, active })
}
