import { requireAdmin } from '@/lib/require-admin'
import { prisma } from '@/lib/prisma'
import { AdminReviewsClient } from '@/components/admin/AdminReviewsClient'

export const dynamic = 'force-dynamic'

export default async function AdminReviewsPage() {
  await requireAdmin()

  const reviews = await prisma.review.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      user:    { select: { name: true, email: true } },
      product: { select: { name: true, slug: true } },
    },
  })

  const pending = reviews.filter(r => !r.approved).length

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      <div className="mb-8">
        <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">Admin</p>
        <h1 className="font-display text-3xl font-light">Reseñas</h1>
        <p className="font-body text-sm text-dior-gray-500 mt-1">
          {reviews.length} reseñas · <span className="text-amber-600">{pending} pendientes</span>
        </p>
      </div>
      <AdminReviewsClient initialReviews={reviews as any}/>
    </div>
  )
}
