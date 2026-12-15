import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import { OrdersTable } from '@/components/admin/OrdersTable'
import Link from 'next/link'
import { listStages } from '@/lib/delivery-stages-db'
import { buildOrderGroups } from '@/lib/order-groups'
import { orderItemImage } from '@/lib/order-item-image'

export const dynamic = 'force-dynamic'

export default async function AdminOrdersPage() {
  await requireAdmin()

  const orders = await prisma.order.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      user:    { select: { name: true, email: true } },
      address: { select: { firstName: true, lastName: true, city: true, country: true } },
      items: {
        include: {
          // color y talle comprados + fotos del producto para mostrar la del color de la compra
          variant: { select: { color: true, size: true } },
          product: { select: { name: true, images: { select: { url: true, color: true, videoUrl: true }, orderBy: { position: 'asc' as const } } } },
        },
      },
    },
  })

  // Etapas del seguimiento de envío (menú Delivery). Si no hay ninguna, rigen los estados de siempre.
  const stages = await listStages()
  const groups = buildOrderGroups(stages, orders)

  // A la tabla solo viaja la foto elegida de cada item (no todas las del producto)
  const tableOrders = orders.map(o => ({
    ...o,
    items: o.items.map(it => ({
      id: it.id,
      quantity: it.quantity,
      price: it.price,
      product: it.product ? { name: it.product.name } : null,
      color: it.variant?.color ?? null,
      size: it.variant?.size ?? null,
      imageUrl: orderItemImage((it as any).image, it.product?.images ?? [], it.variant?.color)?.url ?? null,
    })),
  }))

  const totalOrders = orders.length
  const totalAmount = orders.reduce((acc, o) => acc + Number(o.total), 0)

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin</p>
        <h1 className="font-display text-3xl font-light">Pedidos</h1>
        <p className="font-body text-sm text-dior-gray-500 mt-1">
          Gestion de ordenes. La etapa de cada pedido se cambia desde su desplegable y es la que ve el comprador.{' '}
          <Link href="/admin/delivery" className="underline underline-offset-4 hover:text-dior-black">Administrar etapas</Link>
        </p>
      </div>

      {/* Global stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3 mb-8">
        {/* Total */}
        <div className="bg-white border border-dior-gray-200 px-4 py-4">
          <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] mb-1">TOTAL</p>
          <p className="font-display text-3xl font-light">{totalOrders}</p>
          <p className="font-body text-[11px] text-dior-gray-500 mt-1">${totalAmount.toFixed(2)}</p>
        </div>
        {groups.map(grp => {
          const rows   = orders.filter(grp.match)
          const amount = rows.reduce((a, o) => a + Number(o.total), 0)
          return (
            <div key={grp.key} className={`border ${grp.border} ${grp.bg} px-4 py-4`}>
              <p className={`label-dior text-[9px] tracking-[0.1em] mb-1 ${grp.color}`}>{grp.label.toUpperCase()}</p>
              <p className="font-display text-3xl font-light">{rows.length}</p>
              <p className="font-body text-[11px] text-dior-gray-500 mt-1">${amount.toFixed(2)}</p>
            </div>
          )
        })}
      </div>

      <OrdersTable initialOrders={tableOrders as any} stages={stages} />
    </div>
  )
}
