import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminApi } from '@/lib/require-admin'

export async function GET(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard
  const messages = await prisma.contactMessage.findMany({
    orderBy: { createdAt: 'desc' },
  })
  const unread = await prisma.contactMessage.count({ where: { read: false } })
  return NextResponse.json({ messages, unread })
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard
  const { id, read } = await req.json()
  const msg = await prisma.contactMessage.update({ where: { id }, data: { read } })
  return NextResponse.json(msg)
}

export async function DELETE(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard
  const { id } = await req.json()
  await prisma.contactMessage.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
