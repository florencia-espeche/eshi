import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'
import { revalidatePath } from 'next/cache'

interface P { params: Promise<{ id: string }> }

export async function POST(req: NextRequest, { params }: P) {
  const _p = await params
  const guard = await requireAdminApi()
  if (guard) return guard
  const body = await req.json()
  if (!body.labelEn || !body.href) {
    return NextResponse.json({ error: 'labelEn and href are required' }, { status: 400 })
  }
  const count = await prisma.footerLink.count({ where: { columnId: _p.id } })
  const link = await prisma.footerLink.create({
    data: {
      columnId: _p.id,
      labelEn: body.labelEn,
      labelEs: body.labelEs ?? null,
      labelFr: body.labelFr || null,
      labelIt: body.labelIt || null,
      href: body.href,
      sortOrder: body.sortOrder ?? count,
    },
  })
  revalidatePath('/', 'layout')
  return NextResponse.json(link, { status: 201 })
}
