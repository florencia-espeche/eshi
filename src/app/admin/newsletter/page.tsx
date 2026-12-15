import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import { NewsletterList } from '@/components/admin/NewsletterList'
import { NewsletterSender } from '@/components/admin/NewsletterSender'

export const dynamic = 'force-dynamic'

export default async function AdminNewsletterPage() {
  await requireAdmin()

  const [total, active, inactive, activeEs, activeEn] = await Promise.all([
    prisma.newsletterSubscription.count(),
    prisma.newsletterSubscription.count({ where: { active: true } }),
    prisma.newsletterSubscription.count({ where: { active: false } }),
    prisma.newsletterSubscription.count({ where: { active: true, locale: 'es' } }),
    prisma.newsletterSubscription.count({ where: { active: true, locale: 'en' } }),
  ])

  const recent = await prisma.newsletterSubscription.findMany({
    orderBy: { subscribedAt: 'desc' },
    take: 50,
  })

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin</p>
        <h1 className="font-display text-3xl font-light">Newsletter</h1>
        <p className="font-body text-sm text-dior-gray-500 mt-1">
          Gestion de suscriptores y envio de campanas.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-10 max-w-lg">
        {[
          { label: 'Total',    value: total    },
          { label: 'Activos',  value: active   },
          { label: 'Inactivos',value: inactive },
        ].map(s => (
          <div key={s.label} className="bg-white border border-dior-gray-200 px-5 py-4">
            <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] mb-1">{s.label.toUpperCase()}</p>
            <p className="font-display text-3xl font-light">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="space-y-12">
        {/* Send newsletter */}
        <section>
          <h2 className="font-display text-xl font-light mb-6 pb-3 border-b border-dior-gray-200">
            Enviar Newsletter
          </h2>
          {active === 0 ? (
            <p className="font-body text-sm text-dior-gray-400">
              No hay suscriptores activos todavia.
            </p>
          ) : (
            <NewsletterSender activeCount={active} activeEs={activeEs} activeEn={activeEn} />
          )}
        </section>

        {/* Subscribers list */}
        <section>
          <h2 className="font-display text-xl font-light mb-6 pb-3 border-b border-dior-gray-200">
            Suscriptores ({total})
          </h2>
          <NewsletterList initialSubs={recent} />
        </section>
      </div>
    </div>
  )
}
