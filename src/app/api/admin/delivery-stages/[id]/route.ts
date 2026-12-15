import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApi } from '@/lib/require-admin'
import { updateStage, deleteStageMovingOrders, StageError } from '@/lib/delivery-stages-db'
import { isValidId } from '@/lib/mobile-security'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ id: string }> }

function fail(e: unknown, what: string) {
  if (e instanceof StageError) return NextResponse.json({ error: e.message }, { status: e.code === 'STAGE_NOT_FOUND' ? 404 : 400 })
  console.error(`[admin/delivery-stages] ${what} falló:`, e)
  return NextResponse.json({ error: `No se pudo ${what}.` }, { status: 500 })
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const guard = await requireAdminApi()
  if (guard) return guard
  const { id } = await params
  if (!isValidId(id)) return NextResponse.json({ error: 'Id inválido.' }, { status: 400 })
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 })
  try {
    return NextResponse.json({ stage: await updateStage(id, body) })
  } catch (e) { return fail(e, 'guardar la etapa') }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const guard = await requireAdminApi()
  if (guard) return guard
  const { id } = await params
  if (!isValidId(id)) return NextResponse.json({ error: 'Id inválido.' }, { status: 400 })
  try {
    return NextResponse.json({ ok: true, ...(await deleteStageMovingOrders(id)) })
  } catch (e) { return fail(e, 'borrar la etapa') }
}
