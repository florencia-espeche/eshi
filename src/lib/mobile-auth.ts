import crypto from 'crypto'

// Autenticación propia para la app mobile — NO es NextAuth ni interactúa con
// sus cookies/sesiones. Es un token firmado (HMAC-SHA256) simple, propio,
// verificado solo por los endpoints /api/mobile/*. Reutiliza AUTH_SECRET
// (ya definido para NextAuth) únicamente como clave de firma — no comparte
// ningún otro mecanismo con el login del sitio web.
const SECRET = process.env.AUTH_SECRET ?? 'fallback-dev-secret-change-in-production'

function base64url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url')
}

export interface MobileTokenPayload {
  userId: string
  email: string
  iat: number
}

export function signMobileToken(payload: Omit<MobileTokenPayload, 'iat'>): string {
  const full: MobileTokenPayload = { ...payload, iat: Date.now() }
  const body = base64url(JSON.stringify(full))
  const sig = crypto.createHmac('sha256', SECRET).update(body).digest('base64url')
  return `${body}.${sig}`
}

export function verifyMobileToken(token: string | null | undefined): MobileTokenPayload | null {
  if (!token) return null
  const [body, sig] = token.split('.')
  if (!body || !sig) return null
  const expected = crypto.createHmac('sha256', SECRET).update(body).digest('base64url')
  // Comparación en tiempo constante para evitar timing attacks
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  try {
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
  } catch {
    return null
  }
}

/** Extrae y valida el Bearer token del header Authorization de un Request. */
export function getMobileUser(req: Request): MobileTokenPayload | null {
  const auth = req.headers.get('authorization') ?? ''
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null
  return verifyMobileToken(token)
}
