import type { NextAuthConfig } from 'next-auth'
import Google from 'next-auth/providers/google'

/**
 * Whether to issue `Secure` / `__Secure-`-prefixed session cookies.
 *
 * Behind a tunnel (Cloudflare, ngrok) the browser talks HTTPS while Next.js
 * itself is reached over plain HTTP on localhost. Left to auto-detect,
 * NextAuth can decide the protocol differently from one request to the next,
 * writing the cookie under one name and then looking for another — the session
 * silently disappears and the user is bounced to /auth/login.
 *
 * Pinning it here keeps the cookie name stable across every request.
 * Set AUTH_SECURE_COOKIES=true when serving over HTTPS (including tunnels).
 */
/**
 * Cookie naming is only overridden when AUTH_SECURE_COOKIES is set explicitly.
 *
 * Pinning it helps behind a tunnel (Cloudflare, ngrok), where the browser talks
 * HTTPS but Next.js is reached over plain HTTP and NextAuth can flip its
 * protocol guess between requests — writing the cookie under one name and then
 * looking for another.
 *
 * But forcing `secure` when the browser is actually on http:// makes the
 * browser reject the cookie outright: no session at all, and every admin API
 * call comes back 401. So when the variable is absent we leave NextAuth's own
 * detection alone, which is the safe default.
 */
const secureCookiesSetting = process.env.AUTH_SECURE_COOKIES
const useSecureCookies = secureCookiesSetting === 'true'

/**
 * Nombre propio de las cookies de cada proyecto (AUTH_COOKIE_PREFIX en el .env: "eshi" en ESHI, "osri" en OSRI).
 * ESHI y OSRI corren en la misma PC y se sirven por el mismo dominio: con el mismo nombre de cookie,
 * cada uno recibía la sesión del otro (cifrada con otra clave) y aparecía
 * "JWTSessionError: no matching decryption secret". Con nombres distintos, cada proyecto lee solo su sesión.
 */
const cookiePrefix = (process.env.AUTH_COOKIE_PREFIX ?? '').trim().replace(/[^a-z0-9_-]/gi, '')
const baseName = cookiePrefix ? `${cookiePrefix}.authjs` : 'authjs'

// Se fijan los nombres si se eligió el modo seguro o si el proyecto tiene prefijo propio
const pinCookies = secureCookiesSetting === 'true' || secureCookiesSetting === 'false' || !!cookiePrefix

const securePrefix = useSecureCookies ? '__Secure-' : ''
const hostPrefix   = useSecureCookies ? '__Host-'   : ''

const pinnedCookies = {
  sessionToken: {
    name: `${securePrefix}${baseName}.session-token`,
    options: { httpOnly: true, sameSite: 'lax' as const, path: '/', secure: useSecureCookies },
  },
  callbackUrl: {
    name: `${securePrefix}${baseName}.callback-url`,
    options: { httpOnly: true, sameSite: 'lax' as const, path: '/', secure: useSecureCookies },
  },
  csrfToken: {
    name: `${hostPrefix}${baseName}.csrf-token`,
    options: { httpOnly: true, sameSite: 'lax' as const, path: '/', secure: useSecureCookies },
  },
}

// Edge-safe config (no Prisma, no bcrypt) - used by middleware
export const authConfig: NextAuthConfig = {
  secret: process.env.AUTH_SECRET ?? 'fallback-dev-secret-change-in-production',
  session: { strategy: 'jwt' },
  ...(pinCookies ? { cookies: pinnedCookies } : {}),
  pages: {
    signIn: '/auth/login',
    error: '/auth/error',
  },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID ?? '',
      clientSecret: process.env.AUTH_GOOGLE_SECRET ?? '',
      // Une la cuenta de Google con una cuenta existente del mismo correo. NO es libre: antes pasa por la regla de seguridad de src/lib/google-link.ts
      // (callback signIn de src/auth.ts): Google tiene que confirmar el correo y, si la cuenta existente nunca verificó el suyo, se borra su contraseña.
      allowDangerousEmailAccountLinking: true,
    }),
  ],
  callbacks: {
    authorized({ auth, request }) {
      const isLoggedIn = !!auth?.user
      const nextUrl = request?.nextUrl
      if (!nextUrl) return true          // nothing to evaluate — let it through
      const { pathname } = nextUrl

      // nextUrl reflects the address Next.js is bound to internally
      // (e.g. localhost:3000 behind Cloudflare Tunnel), NOT the public URL.
      // Rebuild the public base from forwarded headers so redirects stay on
      // the real domain the user is browsing.
      const headers    = request.headers
      const fwdHost    = headers?.get('x-forwarded-host') ?? headers?.get('host') ?? null
      const fwdProto   = headers?.get('x-forwarded-proto') ?? nextUrl.protocol.replace(':', '')
      const publicBase = fwdHost ? `${fwdProto}://${fwdHost}` : nextUrl.origin
      const to = (path: string) => new URL(path, publicBase)

      const protectedPaths = ['/account', '/checkout']
      const isProtected = protectedPaths.some((p) => pathname.startsWith(p))
      if (isProtected && !isLoggedIn) return false

      const isAdminPath = pathname.startsWith('/admin')
      if (isAdminPath) {
        if (!isLoggedIn) return false
        if (!(auth?.user as any)?.isAdmin) {
          return Response.redirect(to('/'))
        }
      }

      const authPaths = ['/auth/login', '/auth/register']
      if (authPaths.includes(pathname) && isLoggedIn) {
        return Response.redirect(to('/account'))
      }

      return true
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.isAdmin = (user as any).isAdmin ?? false
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string
        ;(session.user as any).isAdmin = (token as any).isAdmin ?? false
      }
      return session
    },
    // Keeps signIn/signOut redirects on whatever origin NextAuth resolved for
    // this request (with trustHost:true that's the forwarded/public host),
    // instead of leaking a stale NEXTAUTH_URL like localhost:3000.
    async redirect({ url, baseUrl }) {
      // Relative path — resolve against the request's own base
      if (url.startsWith('/')) return `${baseUrl}${url}`
      try {
        const target = new URL(url)
        const base   = new URL(baseUrl)
        // Same host — allow as-is
        if (target.host === base.host) return url
        // Different host: if it's a localhost leftover, rewrite onto the real base
        if (target.hostname === 'localhost' || target.hostname === '127.0.0.1') {
          return `${baseUrl}${target.pathname}${target.search}`
        }
      } catch {}
      return baseUrl
    },
  },
}
