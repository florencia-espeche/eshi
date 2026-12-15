import { trField } from '@/i18n/fields'
import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import { isValidLocale, defaultLocale } from '@/i18n/config'
import { WishlistGrid } from '@/components/account/WishlistGrid'
import { pick4 } from '@/i18n/pick'

export const dynamic = 'force-dynamic'

export default async function WishlistPage({ params }: { params: Promise<{ lang: string }> }) {
  const session = await auth()
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale
  if (!session?.user?.id) redirect(`/${lang}/auth/login`)

  const es = lang === 'es'

  const items = await safeQuery(() => prisma.wishlistItem.findMany({
    where:   { userId: session.user.id },
    include: { product: { include: { images: { orderBy: { position: 'asc' } } } } },
    orderBy: { createdAt: 'desc' },
  }), [])

  const localizedItems = items.map((i: any) => ({
    color: i.color ?? null,
    product: {
      ...i.product,
      name:  trField<string>(i.product, 'name', lang),
      price: i.product.price, // Always USD — useFormatPrice hook converts client-side
    }
  }))

  return (
    <div className="overflow-x-hidden w-full min-h-screen bg-[#f9f8f6]">
      <div className="max-w-screen-lg mx-auto px-6 md:px-10 py-16">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-10 gap-2">
          <h1 className="font-display text-3xl sm:text-4xl font-light leading-tight">
            {pick4(lang, 'Lista de Deseos', 'Wishlist', 'Liste de souhaits', 'Lista dei desideri')}
          </h1>
          {items.length > 0 && (
            <p className="font-body text-sm text-dior-gray-500">
              {items.length} {items.length === 1
                ? (pick4(lang, 'articulo', 'item', 'article', 'articolo'))
                : (pick4(lang, 'articulos', 'items', 'articles', 'articoli'))}
            </p>
          )}
        </div>

        <WishlistGrid
          initialItems={localizedItems}
          lang={lang}
        />
      </div>
    </div>
  )
}
