import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { signMobileToken } from '@/lib/mobile-auth'
import { approveGoogleSignIn } from '@/lib/google-link'

// POST /api/mobile/auth/google { idToken }
// Verifica el ID token contra el endpoint público de Google (sin agregar
// ninguna librería nueva al sitio) y crea/vincula el usuario con la MISMA
// tabla User + Account que usa NextAuth en el sitio — así una cuenta creada
// con Google desde la app también funciona si después entra por la web con
// Google, y viceversa.
export async function POST(req: NextRequest) {
  const { idToken } = await req.json().catch(() => ({}))
  if (!idToken) {
    return NextResponse.json({ error: 'idToken required' }, { status: 400 })
  }

  const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`)
  if (!verifyRes.ok) {
    return NextResponse.json({ error: 'invalid_token' }, { status: 401 })
  }
  const payload = await verifyRes.json()

  const expectedAud = process.env.AUTH_GOOGLE_ID
  if (expectedAud && payload.aud !== expectedAud) {
    return NextResponse.json({ error: 'invalid_audience' }, { status: 401 })
  }
  if (payload.email_verified !== 'true' && payload.email_verified !== true) {
    return NextResponse.json({ error: 'email_not_verified' }, { status: 401 })
  }

  const email = payload.email as string
  const googleSub = payload.sub as string
  const name = (payload.name as string) ?? email.split('@')[0]

  // ¿Ya existe una cuenta Google vinculada a este usuario? (por ejemplo, si
  // ya entró por Google desde el sitio antes)
  let account = await prisma.account.findUnique({
    where: { provider_providerAccountId: { provider: 'google', providerAccountId: googleSub } },
    include: { user: true },
  })

  let user = account?.user ?? null

  if (!user) {
    // ¿Existe un usuario con este email por otra vía (registro con
    // contraseña, por ejemplo)? Lo vinculamos en vez de duplicar la cuenta —
    // mismo comportamiento que el adapter de NextAuth en el sitio.
    // Misma regla de seguridad que el sitio (src/lib/google-link.ts): si la cuenta existente nunca
    // verificó su correo, se la marca como verificada y se borra su contraseña (pudo crearla un tercero).
    const approved = await approveGoogleSignIn(prisma, { email, email_verified: true })
    if (!approved) {
      return NextResponse.json({ error: 'email_not_verified' }, { status: 401 })
    }

    // Búsqueda sin distinguir mayúsculas, igual que en el sitio
    user = await prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } })

    if (!user) {
      user = await prisma.user.create({
        data: { name, email, emailVerified: new Date(), image: payload.picture ?? null },
      })
    }

    await prisma.account.create({
      data: {
        userId: user.id,
        type: 'oauth',
        provider: 'google',
        providerAccountId: googleSub,
      },
    })
  }

  const token = signMobileToken({ userId: user.id, email: user.email })
  return NextResponse.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, image: user.image },
  })
}
