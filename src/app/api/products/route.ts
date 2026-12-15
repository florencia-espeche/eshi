import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const gender = searchParams.get('gender')
  const category = searchParams.get('category')
  const featured = searchParams.get('featured')
  const limit = Number(searchParams.get('limit') ?? 20)
  const sort = searchParams.get('sort') ?? 'newest'

  const orderBy =
    sort === 'price-asc' ? { price: 'asc' as const }
    : sort === 'price-desc' ? { price: 'desc' as const }
    : { createdAt: 'desc' as const }

  const products = await prisma.product.findMany({
    where: {
      ...(gender ? { gender: gender.toUpperCase() as 'WOMEN' | 'MEN' | 'KIDS' } : {}),
      ...(category ? { category: { slug: category } } : {}),
      ...(featured === 'true' ? { featured: true } : {}),
    },
    orderBy,
    take: limit,
    include: {
      images: { orderBy: { position: 'asc' }, take: 2 },
      category: true,
    },
  })

  return NextResponse.json(products)
}
