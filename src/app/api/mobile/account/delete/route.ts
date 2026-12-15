import { NextRequest, NextResponse } from 'next/server'
import { getMobileUser } from '@/lib/mobile-auth'
import { getDeletionStatus, processDeletionRequest } from '@/lib/account-deletion'

export const dynamic = 'force-dynamic'

// GET  /api/mobile/account/delete  → { hasPassword, ordersInProgress, isAdmin }  (para armar la pantalla de la app)
// POST /api/mobile/account/delete  → body { confirm: "ELIMINAR" | "DELETE", password?: string }
//   Elimina la cuenta de quien tiene el token (la app lo pide Google Play). Ver src/lib/account-deletion.ts.
export async function GET(req: NextRequest) {
  const auth = getMobileUser(req)
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const status = await getDeletionStatus(auth.userId)
  if (!status) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  return NextResponse.json(status)
}

export async function POST(req: NextRequest) {
  const auth = getMobileUser(req)
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => null)
  const r = await processDeletionRequest(auth.userId, body)
  return NextResponse.json(r.body, { status: r.status })
}
