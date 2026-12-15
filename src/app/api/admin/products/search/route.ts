import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'

export async function GET(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard

  const { searchParams } = new URL(req.url)
  const q         = searchParams.get('q') ?? ''
  const excludeId = searchParams.get('excludeId') ?? ''
  const all       = searchParams.get('all') === '1'

  // Return all products when all=1 (for the image grid picker)
  const where: any = excludeId ? { id: { not: excludeId } } : {}

  if (!all && q.length >= 2) {
    where.OR = [
      { name:   { contains: q, mode: 'insensitive' } },
      { slug:   { contains: q, mode: 'insensitive' } },
      { nameEs: { contains: q, mode: 'insensitive' } },
    ]
  } else if (!all) {
    return NextResponse.json([])
  }

  const products = await prisma.product.findMany({
    where,
    take:    200,
    orderBy: { name: 'asc' },
    select: {
      id: true, name: true, slug: true, price: true,
      images: { orderBy: { position: 'asc' }, take: 1 },
    },
  })

  return NextResponse.json(products)
}
