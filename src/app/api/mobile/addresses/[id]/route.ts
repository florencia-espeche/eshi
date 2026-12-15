import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getMobileUser } from '@/lib/mobile-auth'
import { isValidId } from '@/lib/mobile-security'
import { z } from 'zod'

// Solo estos campos pueden tocarse desde acá — antes se pasaba el body
// entero tal cual a Prisma (`data: body`), lo que permitía "mass
// assignment": alguien podía mandar cualquier campo del modelo Address
// (incluido userId) y el update lo aplicaba sin filtrar.
const patchSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  line1: z.string().min(1).optional(),
  line2: z.string().optional(),
  city: z.string().min(1).optional(),
  state: z.string().optional(),
  postalCode: z.string().min(1).optional(),
  country: z.string().min(1).optional(),
  isDefault: z.boolean().optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: routeId } = await params
  const auth = getMobileUser(req)
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  if (!isValidId(routeId)) return NextResponse.json({ error: 'not_found' }, { status: 404 })

  const parsed = patchSchema.safeParse(await req.json().catch(() => ({})))
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_input' }, { status: 400 })
  }
  const data = parsed.data

  if (data.isDefault) {
    await prisma.address.updateMany({
      where: { userId: auth.userId },
      data: { isDefault: false },
    })
  }

  const result = await prisma.address.updateMany({
    where: { id: routeId, userId: auth.userId },
    data,
  })

  return NextResponse.json(result)
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: routeId } = await params
  const auth = getMobileUser(req)
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  if (!isValidId(routeId)) return NextResponse.json({ error: 'not_found' }, { status: 404 })

  const address = await prisma.address.findFirst({
    where: { id: routeId, userId: auth.userId },
  })
  if (!address) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  if (address.isDefault) {
    // No se puede borrar la dirección predeterminada — hay que marcar otra
    // como predeterminada primero.
    return NextResponse.json({ error: 'cannot_delete_default' }, { status: 400 })
  }

  await prisma.address.deleteMany({
    where: { id: routeId, userId: auth.userId },
  })

  return NextResponse.json({ deleted: true })
}
