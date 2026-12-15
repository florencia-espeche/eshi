// Protecciones livianas, sin dependencias nuevas ni infraestructura externa
// (Redis, etc.) — alcanza para el volumen de este proyecto. Si en algún
// momento corre en más de una instancia del servidor, esto deja de ser
// preciso (cada instancia tiene su propio Map) y conviene pasar a un store
// compartido (Redis/Upstash).

interface Bucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, Bucket>()

// Limpieza periódica para que el Map no crezca sin límite en un proceso de
// larga duración.
setInterval(() => {
  const now = Date.now()
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt < now) buckets.delete(key)
  }
}, 5 * 60 * 1000)

/**
 * Devuelve true si la request está DENTRO del límite permitido (puede
 * seguir), false si ya lo superó (hay que devolver 429). `key` combina
 * normalmente IP + algo específico del intento (ej. el email que intenta
 * loguearse), para no bloquear a todo el mundo por la culpa de uno solo.
 */
export function checkRateLimit(key: string, maxAttempts: number, windowMs: number): boolean {
  const now = Date.now()
  const bucket = buckets.get(key)

  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }

  if (bucket.count >= maxAttempts) return false

  bucket.count++
  return true
}

/** IP de origen de la request, atravesando el proxy de Cloudflare Tunnel. */
export function getClientIp(req: Request): string {
  return (
    req.headers.get('cf-connecting-ip') ??
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ??
    req.headers.get('x-real-ip') ??
    'unknown'
  )
}

// Los IDs de Prisma (cuid) son alfanuméricos, típicamente 25 caracteres,
// siempre arrancan con una letra minúscula — nunca tienen '/', '..', '\',
// espacios ni caracteres raros. Rechazar temprano lo que no matchea evita
// que basura (intentos de path traversal, inyección, etc.) llegue siquiera
// a construirse en una query — no porque Prisma sea vulnerable a eso (no lo
// es, parametriza todo), sino como capa extra barata de "fail fast".
const ID_PATTERN = /^[a-z0-9]{20,40}$/i

export function isValidId(id: string): boolean {
  return typeof id === 'string' && ID_PATTERN.test(id)
}
