import { NextResponse } from 'next/server'
import { getUsdToArs } from '@/lib/exchange-rate'

// Cache this response for 10 minutes at the CDN/edge level
export const revalidate = 600

export async function GET() {
  const rate = await getUsdToArs()
  return NextResponse.json({ rate, currency: 'ARS', base: 'USD', updatedAt: new Date().toISOString() })
}
