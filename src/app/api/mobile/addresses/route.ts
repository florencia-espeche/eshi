import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getMobileUser } from '@/lib/mobile-auth'
import { z } from 'zod'

// Espejo de /api/account/addresses (GET/POST), autenticado con el Bearer
// token propio de mobile en vez de la sesión de NextAuth.

const schema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  line1: z.string().min(1),
  line2: z.string().optional(),
  city: z.string().min(1),
  state: z.string().optional(),
  postalCode: z.string().min(1),
  country: z.string().min(1),
  isDefault: z.boolean().optional(),
})

export async function GET(req: NextRequest) {
  const auth = getMobileUser(req)
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const addresses = await prisma.address.findMany({
    where: { userId: auth.userId },
    orderBy: [{ isDefault: 'desc' }, { id: 'asc' }],
  })
  return NextResponse.json(addresses)
}

export async function POST(req: NextRequest) {
  const auth = getMobileUser(req)
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => null)
  const parsed = schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'invalid_input' }, { status: 400 })

  if (parsed.data.isDefault) {
    await prisma.address.updateMany({
      where: { userId: auth.userId },
      data: { isDefault: false },
    })
  }

  const count = await prisma.address.count({ where: { userId: auth.userId } })
  const address = await prisma.address.create({
    data: {
      userId: auth.userId,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      line1: parsed.data.line1,
      line2: parsed.data.line2 ?? null,
      city: parsed.data.city,
      state: parsed.data.state ?? '',
      postalCode: parsed.data.postalCode,
      country: parsed.data.country,
      isDefault: count === 0 ? true : (parsed.data.isDefault ?? false),
      source: 'manual',
    },
  })
  return NextResponse.json(address, { status: 201 })
}
