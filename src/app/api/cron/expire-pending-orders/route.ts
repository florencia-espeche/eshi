import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { expireStalePendingOrders } from '@/lib/order-payment'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

// GET /api/cron/expire-pending-orders
// Cancela los pedidos que llevan más de 10 minutos sin pagarse y devuelve su stock. Si no corre nadie esto, el
// stock de un pedido abandonado queda reservado hasta que alguien empiece otra compra desde la app.
// Hay que llamarlo cada 5 minutos con el encabezado  Authorization: Bearer <CRON_SECRET>
// (Vercel Cron lo manda solo cuando existe la variable CRON_SECRET; un servicio externo se configura a mano).
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret) return NextResponse.json({ error: 'CRON_SECRET no está definida' }, { status: 503 })

  const sent = Buffer.from(req.headers.get('authorization') ?? '')
  const want = Buffer.from(`Bearer ${secret}`)
  if (sent.length !== want.length || !timingSafeEqual(sent, want)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  try {
    return NextResponse.json({ ok: true, ...(await expireStalePendingOrders()) })
  } catch (e) {
    console.error('[cron/expire-pending-orders] falló:', e)
    return NextResponse.json({ ok: false, error: 'falló la limpieza' }, { status: 500 })
  }
}
