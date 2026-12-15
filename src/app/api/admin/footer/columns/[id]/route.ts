import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'
import { revalidatePath } from 'next/cache'

interface P { params: Promise<{ id: string }> }

export async function PATCH(req: NextRequest, { params }: P) {
  const guard = await requireAdminApi()
  if (guard) {
    console.warn('[footer column PATCH] rejected by admin guard —', guard.status)
    return guard
  }
  const { id } = await params
  const body = await req.json()
  try {
    const col = await prisma.footerColumn.update({
      where: { id },
      data: {
        titleEn:   body.titleEn,
        titleEs:   body.titleEs ?? null,
        titleFr:   body.titleFr || null,
        titleIt:   body.titleIt || null,
        sortOrder: body.sortOrder ?? 0,
      },
      include: { links: { orderBy: { sortOrder: 'asc' } } },
    })
    console.log(`[footer column PATCH] saved ${id} → "${col.titleEn}" / "${col.titleEs ?? ''}"`)
    revalidatePath('/', 'layout')
    return NextResponse.json(col)
  } catch (err: any) {
    console.error('[footer column PATCH] failed for', id, '—', err?.code ?? '', err?.message)
    return NextResponse.json({ error: err?.message ?? 'Error al guardar' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: P) {
  const guard = await requireAdminApi()
  if (guard) return guard
  const { id } = await params
  await prisma.footerColumn.delete({ where: { id } })
  revalidatePath('/', 'layout')
  return NextResponse.json({ ok: true })
}
