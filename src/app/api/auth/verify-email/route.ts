import { NextRequest, NextResponse } from 'next/server'
import { verifyEmailToken } from '@/lib/verify-email'
import { getAppUrl } from '@/lib/app-url'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const token  = searchParams.get('token') ?? ''
  const email  = searchParams.get('email') ?? ''
  const lang   = searchParams.get('lang') ?? 'en'
  const source = searchParams.get('source') ?? ''
  const sourceParam = source ? `&source=${encodeURIComponent(source)}` : ''

  // req.nextUrl.origin reflects the literal address Next.js is bound to
  // (e.g. localhost:3000, what Cloudflare Tunnel connects to internally) —
  // NOT the public URL. getAppUrl() reads x-forwarded-host/proto instead.
  const origin = await getAppUrl()

  if (!token || !email) {
    return NextResponse.redirect(`${origin}/${lang}/auth/verify?status=invalid${sourceParam}`)
  }

  const result = await verifyEmailToken(email, token)
  return NextResponse.redirect(`${origin}/${lang}/auth/verify?status=${result}${sourceParam}`)
}
