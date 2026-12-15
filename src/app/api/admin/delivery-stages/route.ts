import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApi } from '@/lib/require-admin'
import { listStagesWithCounts, createStage, StageError } from '@/lib/delivery-stages-db'

export const dynamic = 'force-dynamic'

export async function GET() {
  const guard = await requireAdminApi()
  if (guard) return guard
  try {
    return NextResponse.json({ stages: await listStagesWithCounts() })
  } catch (e: any) {
    console.error('[admin/delivery-stages] GET falló:', e)
    return NextResponse.json({ error: 'No se pudieron leer las etapas. ¿Se creó la tabla con prisma db push?' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 })
  try {
    const stage = await createStage(body)
    return NextResponse.json({ stage }, { status: 201 })
  } catch (e: any) {
    if (e instanceof StageError) return NextResponse.json({ error: e.message }, { status: 400 })
    console.error('[admin/delivery-stages] POST falló:', e)
    return NextResponse.json({ error: 'No se pudo crear la etapa.' }, { status: 500 })
  }
}
