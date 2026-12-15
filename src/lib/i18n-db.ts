import type { Locale } from '@/i18n/config'

// Return localized name/description from a DB record (Category or Product)
export function localizeCategory<T extends { name: string; description?: string | null; nameEs?: string | null; descriptionEs?: string | null }>(
  cat: T, lang: Locale,
): T {
  return {
    ...cat,
    name:        (lang === 'es' && cat.nameEs)        ? cat.nameEs        : cat.name,
    description: (lang === 'es' && cat.descriptionEs) ? cat.descriptionEs : cat.description,
  }
}

export function localizeProduct<T extends { name: string; description?: string | null; nameEs?: string | null; descriptionEs?: string | null }>(
  product: T, lang: Locale,
): T {
  return {
    ...product,
    name:        (lang === 'es' && product.nameEs)        ? product.nameEs        : product.name,
    description: (lang === 'es' && product.descriptionEs) ? product.descriptionEs : product.description,
  }
}

export function localizeMany<T>(items: T[], lang: Locale, fn: (item: T, lang: Locale) => T): T[] {
  return items.map(item => fn(item, lang))
}
