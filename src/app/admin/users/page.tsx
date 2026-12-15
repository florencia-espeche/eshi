import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import { DeleteUserButton } from '@/components/admin/DeleteUserButton'
import { DELETED_DOMAIN } from '@/lib/account-deletion-core'

export const dynamic = 'force-dynamic'

export default async function AdminUsersPage() {
  await requireAdmin()
  // Las cuentas ya eliminadas quedan anonimizadas (correo falso): no se listan, solo se cuentan.
  const [users, deletedCount] = await Promise.all([
    prisma.user.findMany({
      where: { NOT: { email: { endsWith: DELETED_DOMAIN } } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, email: true, isAdmin: true, emailVerified: true, createdAt: true, _count: { select: { orders: true } } },
    }),
    prisma.user.count({ where: { email: { endsWith: DELETED_DOMAIN } } }),
  ])

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin</p>
        <h1 className="font-display text-3xl font-light">Usuarios</h1>
        <p className="font-body text-sm text-dior-gray-500 mt-1">{users.length} usuarios registrados.{deletedCount > 0 && ` ${deletedCount} cuenta${deletedCount === 1 ? '' : 's'} eliminada${deletedCount === 1 ? '' : 's'} (anonimizada${deletedCount === 1 ? '' : 's'}).`}</p>
      </div>

      {/* Mobile cards */}
      <div className="sm:hidden space-y-2">
        {users.map(u => (
          <div key={u.id} className="bg-white border border-dior-gray-200 px-4 py-3 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-body text-sm text-dior-black truncate">{u.name ?? '—'}</p>
                <p className="font-body text-[12px] text-dior-gray-500 truncate">{u.email}</p>
              </div>
              <div className="flex gap-1.5 shrink-0">
                {u.isAdmin && <span className="label-dior text-[8px] bg-dior-black text-white px-2 py-0.5">Admin</span>}
                <span className={`label-dior text-[8px] px-2 py-0.5 ${u.emailVerified ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                  {u.emailVerified ? 'Verificado' : 'Sin verificar'}
                </span>
              </div>
            </div>
            <p className="font-body text-[11px] text-dior-gray-400">
              {new Date(u.createdAt).toLocaleDateString('es-AR',{day:'numeric',month:'short',year:'numeric'})}
            </p>
            <div className="pt-2 flex items-center justify-between">
              <span className="font-body text-[11px] text-dior-gray-400">{u._count.orders} pedido{u._count.orders === 1 ? '' : 's'}</span>
              <DeleteUserButton id={u.id} name={u.name} email={u.email} isAdmin={u.isAdmin} />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden sm:block bg-white border border-dior-gray-200 overflow-x-auto">
        <table className="w-full min-w-[780px]">
          <thead>
            <tr className="border-b border-dior-gray-200 bg-dior-gray-50">
              {['Nombre','Email','Verificado','Admin','Pedidos','Registrado',''].map(h => (
                <th key={h} className="text-left py-3 px-4 label-dior text-[9px] text-dior-gray-400 tracking-[0.1em]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} className="border-b border-dior-gray-100 hover:bg-dior-gray-50">
                <td className="py-3 px-4 font-body text-sm text-dior-black">{u.name ?? '—'}</td>
                <td className="py-3 px-4 font-body text-[13px] text-dior-gray-600">{u.email}</td>
                <td className="py-3 px-4">
                  <span className={`label-dior text-[8px] px-2 py-0.5 ${u.emailVerified?'bg-green-100 text-green-700':'bg-amber-100 text-amber-700'}`}>
                    {u.emailVerified ? 'Si' : 'No'}
                  </span>
                </td>
                <td className="py-3 px-4">
                  {u.isAdmin && <span className="label-dior text-[8px] bg-dior-black text-white px-2 py-0.5">Admin</span>}
                </td>
                <td className="py-3 px-4 font-body text-[13px] text-dior-gray-600">{u._count.orders}</td>
                <td className="py-3 px-4 font-body text-[12px] text-dior-gray-400">
                  {new Date(u.createdAt).toLocaleDateString('es-AR',{day:'numeric',month:'short',year:'numeric'})}
                </td>
                <td className="py-3 px-4 text-right">
                  <DeleteUserButton id={u.id} name={u.name} email={u.email} isAdmin={u.isAdmin} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
