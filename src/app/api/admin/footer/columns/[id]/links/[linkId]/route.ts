import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'
import { revalidatePath } from 'next/cache'

interface P { params: Promise<{ id: string; linkId: string }> }

export async function PATCH(req: NextRequest, { params }: P) {
  const _p = await params
  const guard = await requireAdminApi()
  if (guard) return guard
  const body = await req.json()
  const link = await prisma.footerLink.update({
    where: { id: _p.linkId },
    data: {
      labelEn:   body.labelEn,
      labelEs:   body.labelEs ?? null,
      labelFr:   body.labelFr || null,
      labelIt:   body.labelIt || null,
      href:      body.href,
      sortOrder: body.sortOrder ?? 0,
    },
  })
  revalidatePath('/', 'layout')
  return NextResponse.json(link)
}

export async function DELETE(_req: NextRequest, { params }: P) {
  const guard = await requireAdminApi()
  if (guard) return guard
  const { linkId } = await params
  await prisma.footerLink.delete({ where: { id: linkId } })
  revalidatePath('/', 'layout')
  return NextResponse.json({ ok: true })
}
