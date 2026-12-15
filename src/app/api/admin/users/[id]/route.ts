import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { requireAdminApi } from '@/lib/require-admin'
import { adminDeletionPreview, adminDeleteUser } from '@/lib/admin-account-deletion'

export const dynamic = 'force-dynamic'

// GET    /api/admin/users/[id]            → vista previa de lo que se borraría (no cambia nada)
// DELETE /api/admin/users/[id]?force=1    → elimina la cuenta SIN pedir la contraseña de la persona. Con un pedido pagado sin
//                                           entregar responde 409 salvo que se pase force=1 («eliminar igual»).
// Solo para administración. Las cuentas de administración no se eliminan.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdminApi()
  if (guard) return guard
  const { id } = await params
  const preview = await adminDeletionPreview(id)
  if (!preview) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  return NextResponse.json(preview)
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdminApi()
  if (guard) return guard
  const { id } = await params
  const force = new URL(req.url).searchParams.get('force') === '1'
  const r = await adminDeleteUser(id, force)
  const session = await auth()
  // Queda registrado en el log de Vercel quién eliminó qué cuenta (sin el correo de la persona eliminada).
  console.log(`[admin] ${session?.user?.email ?? 'admin'} eliminó la cuenta ${id} (force=${force}) → ${r.status}`)
  return NextResponse.json(r.body, { status: r.status })
}
