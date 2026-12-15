import { NextResponse } from 'next/server'
import { usdToArs } from '@/lib/exchange-rate'

export const revalidate = 300

export async function GET() {
  try {
    const rate = await usdToArs(1)
    return NextResponse.json({ rate }, { headers: { 'Cache-Control': 'public, max-age=300' } })
  } catch {
    return NextResponse.json({ rate: 1000 })
  }
}
