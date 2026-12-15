import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'
import { revalidatePath } from 'next/cache'

export async function GET() {
  const guard = await requireAdminApi()
  if (guard) return guard
  const columns = await prisma.footerColumn.findMany({
    orderBy: { sortOrder: 'asc' },
    include: { links: { orderBy: { sortOrder: 'asc' } } },
  })
  return NextResponse.json(columns)
}

export async function POST(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard
  const body = await req.json()
  if (!body.titleEn) return NextResponse.json({ error: 'titleEn is required' }, { status: 400 })
  const count = await prisma.footerColumn.count()
  const col = await prisma.footerColumn.create({
    data: { titleEn: body.titleEn, titleEs: body.titleEs ?? null, titleFr: body.titleFr || null, titleIt: body.titleIt || null, sortOrder: body.sortOrder ?? count },
    include: { links: true },
  })
  revalidatePath('/', 'layout')
  return NextResponse.json(col, { status: 201 })
}
