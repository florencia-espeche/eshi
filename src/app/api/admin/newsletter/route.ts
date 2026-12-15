import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'

export async function GET(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard

  const { searchParams } = new URL(req.url)
  const page    = Math.max(1, Number(searchParams.get('page') ?? 1))
  const perPage = 50
  const active  = searchParams.get('active')

  const where: any = active !== null && active !== ''
    ? { active: active === 'true' }
    : {}

  const [subs, total] = await Promise.all([
    prisma.newsletterSubscription.findMany({
      where, orderBy: { subscribedAt: 'desc' },
      skip: (page - 1) * perPage, take: perPage,
    }),
    prisma.newsletterSubscription.count({ where }),
  ])

  return NextResponse.json({ subs, total, page, totalPages: Math.ceil(total / perPage) })
}

// PATCH /api/admin/newsletter { id, active } - toggle active status
export async function PATCH(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard

  const { id, active } = await req.json()
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

  const sub = await prisma.newsletterSubscription.update({
    where: { id },
    data:  { active },
  })
  return NextResponse.json(sub)
}

// DELETE /api/admin/newsletter { id }
export async function DELETE(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard

  const { id } = await req.json()
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

  await prisma.newsletterSubscription.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
