import { requireAdmin } from '@/lib/require-admin'
import { listStagesWithCounts } from '@/lib/delivery-stages-db'
import { DeliveryStagesManager, type StageRow } from '@/components/admin/DeliveryStagesManager'

export const dynamic = 'force-dynamic'

export default async function AdminDeliveryPage() {
  await requireAdmin()

  let stages: StageRow[] = []
  let loadError = ''
  try {
    stages = (await listStagesWithCounts()).map(({ createdAt: _c, ...s }) => s)
  } catch (e) {
    console.error('[admin/delivery] no se pudieron leer las etapas:', e)
    loadError = 'No se pudieron leer las etapas. Si es la primera vez, falta crear las tablas nuevas (npx prisma db push).'
  }

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin</p>
        <h1 className="font-display text-3xl font-light">Delivery</h1>
        <p className="font-body text-sm text-dior-gray-500 mt-1">
          Etapas del seguimiento de envío de los pedidos.
        </p>
      </div>
      {loadError
        ? <p role="alert" className="font-body text-sm text-red-600 bg-red-50 border border-red-200 px-4 py-3 max-w-4xl">{loadError}</p>
        : <DeliveryStagesManager initialStages={stages} />}
    </div>
  )
}
