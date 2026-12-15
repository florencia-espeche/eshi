import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAppUrl } from '@/lib/app-url'

export async function GET(req: NextRequest) {
  // Antes esto se calculaba una sola vez al arrancar el servidor, leyendo
  // solo NEXT_PUBLIC_APP_URL (o localhost si no estaba seteada) — sin mirar
  // nunca la request real. Por eso el link de "Cancelar suscripción" del
  // mail SIEMPRE redirigía a localhost al final, aunque el link en sí
  // apuntara bien al túnel de Cloudflare. getAppUrl() sí lee el host real
  // de la request (igual que el resto de los endpoints del sitio).
  const APP = await getAppUrl()
  const { searchParams } = new URL(req.url)
  const email = searchParams.get('email')
  const lang  = searchParams.get('lang') ?? 'en'

  if (!email) return NextResponse.redirect(`${APP}/${lang}?unsubscribed=invalid`)

  // Decode if needed
  const decoded = decodeURIComponent(email)

  await prisma.newsletterSubscription.updateMany({
    where: { email: decoded },
    data:  { active: false },
  }).catch(() => {})

  return NextResponse.redirect(`${APP}/${lang}?unsubscribed=ok`)
}
