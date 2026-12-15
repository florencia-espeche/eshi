import { NextRequest, NextResponse } from 'next/server'
import { locales, defaultLocale, isValidLocale } from '@/i18n/config'

// Routes that don't need lang prefix
const PUBLIC_ROUTES = ['/api', '/_next', '/favicon', '/robots', '/sitemap', '/admin']

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Skip API and static routes
  if (PUBLIC_ROUTES.some(r => pathname.startsWith(r))) return NextResponse.next()

  // Check if pathname already has a valid locale prefix
  const pathnameLocale = pathname.split('/')[1]
  if (isValidLocale(pathnameLocale)) return NextResponse.next()

  // Detect preferred locale from Accept-Language header
  const acceptLang = req.headers.get('accept-language') ?? ''
  const preferred  = acceptLang.split(',')[0].split('-')[0].toLowerCase()
  const locale     = isValidLocale(preferred) ? preferred : defaultLocale

  // Redirect to locale-prefixed URL.
  // req.nextUrl carries the internal host (localhost:3000 behind Cloudflare
  // Tunnel). Rebuild the redirect target on the public host so the browser
  // isn't sent to an address it can't reach.
  const fwdHost  = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  const fwdProto = req.headers.get('x-forwarded-proto') ?? req.nextUrl.protocol.replace(':', '')
  const newPath  = `/${locale}${pathname}${req.nextUrl.search}`

  if (fwdHost) {
    return NextResponse.redirect(`${fwdProto}://${fwdHost}${newPath}`)
  }

  req.nextUrl.pathname = `/${locale}${pathname}`
  return NextResponse.redirect(req.nextUrl)
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
