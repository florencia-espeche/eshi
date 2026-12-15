import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import { isValidLocale, defaultLocale } from '@/i18n/config'

// Bare /collections route — redirect to the first available root category.
// Prevents 404 when links point to /collections without a specific slug.
export default async function CollectionsIndexPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: _pLang } = await params
  const lang = isValidLocale(_pLang) ? _pLang : defaultLocale

  const firstCategory = await safeQuery(() => prisma.category.findFirst({
    where:   { parentId: null },
    orderBy: { sortOrder: 'asc' },
    select:  { slug: true },
  }), null)

  if (firstCategory) {
    redirect(`/${lang}/collections/${firstCategory.slug}`)
  }

  // No categories at all — go home
  redirect(`/${lang}`)
}
