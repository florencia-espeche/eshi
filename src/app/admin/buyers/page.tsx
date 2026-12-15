import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import { BuyersClient } from '@/components/admin/BuyersClient'

export const dynamic = 'force-dynamic'

export default async function AdminBuyersPage() {
  await requireAdmin()

  // Get all users who have at least one paid order
  const buyers = await prisma.user.findMany({
    where: {
      orders: { some: { status: { in: ['PAID','PROCESSING','SHIPPED','DELIVERED'] } } },
    },
    select: {
      id: true, name: true, email: true, createdAt: true,
      orders: {
        where: { status: { in: ['PAID','PROCESSING','SHIPPED','DELIVERED'] } },
        select: { id: true, total: true, status: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  const formatted = buyers.map(b => ({
    id:         b.id,
    name:       b.name,
    email:      b.email,
    createdAt:  b.createdAt.toISOString(),
    orderCount: b.orders.length,
    totalSpent: b.orders.reduce((s, o) => s + Number(o.total), 0),
    lastOrder:  b.orders[0]?.createdAt.toISOString() ?? null,
    currency:   'USD',
  }))

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin</p>
        <h1 className="font-display text-3xl font-light">Compradores</h1>
        <p className="font-body text-sm text-dior-gray-500 mt-1">
          {formatted.length} clientes con compras realizadas
        </p>
      </div>
      <BuyersClient buyers={formatted}/>
    </div>
  )
}
