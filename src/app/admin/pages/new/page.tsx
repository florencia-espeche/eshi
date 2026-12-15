import { requireAdmin } from '@/lib/require-admin'
import { PageForm } from '@/components/admin/PageForm'

export default async function NewPageAdmin() {
  await requireAdmin()

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin / Paginas</p>
        <h1 className="font-display text-3xl font-light">Nueva Pagina</h1>
      </div>
      <PageForm />
    </div>
  )
}
