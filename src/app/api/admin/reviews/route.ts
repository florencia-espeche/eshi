import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'

export async function GET(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard

  const { searchParams } = new URL(req.url)
  const approved = searchParams.get('approved')
  const where: any = approved !== null && approved !== '' ? { approved: approved === 'true' } : {}

  const reviews = await prisma.review.findMany({
    where, orderBy: { createdAt: 'desc' },
    include: {
      user:    { select: { name: true, email: true } },
      product: { select: { name: true, slug: true } },
    },
  })
  const pending = await prisma.review.count({ where: { approved: false } })
  return NextResponse.json({ reviews, pending })
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard
  const { id, approved } = await req.json()
  const review = await prisma.review.update({ where: { id }, data: { approved } })
  return NextResponse.json(review)
}

export async function DELETE(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard
  const { id } = await req.json()
  await prisma.review.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
