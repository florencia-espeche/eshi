import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { processDeletionRequest } from '@/lib/account-deletion'

export const dynamic = 'force-dynamic'

// POST /api/account/delete  → body { confirm: "ELIMINAR" | "DELETE", password?: string }
//   Elimina la cuenta de quien tiene la sesión abierta en el sitio. Ver src/lib/account-deletion.ts.
export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => null)
  const r = await processDeletionRequest(session.user.id, body)
  return NextResponse.json(r.body, { status: r.status })
}
