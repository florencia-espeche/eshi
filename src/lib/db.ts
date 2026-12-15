/**
 * Safe Prisma wrappers - return empty values instead of throwing
 * when DATABASE_URL is missing or DB is unreachable.
 */
import { prisma } from '@/lib/prisma'

export async function safeQuery<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn()
  } catch (err: any) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('[db] Query failed:', err?.message ?? err)
    }
    return fallback
  }
}
