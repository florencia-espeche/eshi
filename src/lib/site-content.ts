import { prisma } from '@/lib/prisma'
import { safeQuery } from '@/lib/db'
import { getDictionary, type Dictionary } from '@/i18n/dictionaries'
import type { Locale } from '@/i18n/config'
import { getSiteName } from '@/lib/site-name'
import { trField } from '@/i18n/fields'

// Recursively replace {{SITENAME}} in all string values of an object
function resolveSiteName(obj: any, siteName: string): any {
  if (typeof obj === 'string') return obj.replace(/\{\{SITENAME\}\}/g, siteName)
  if (Array.isArray(obj)) return obj.map(v => resolveSiteName(v, siteName))
  if (obj && typeof obj === 'object') {
    const out: any = {}
    for (const k of Object.keys(obj)) out[k] = resolveSiteName(obj[k], siteName)
    return out
  }
  return obj
}

// Cache the merged dictionary per-locale. Without this, every single page
// navigation re-ran a siteContent findMany plus a full deep-clone of the
// dictionary — a measurable chunk of the page-to-page delay.
const _dictCache = new Map<string, { value: Dictionary; at: number }>()
const DICT_TTL = 60_000

/** Clears the cached dictionaries — call after admin edits site content. */
export function invalidateDictionaryCache() {
  _dictCache.clear()
}

export async function getDbDictionary(lang: Locale): Promise<Dictionary> {
  const cached = _dictCache.get(lang)
  if (cached && Date.now() - cached.at < DICT_TTL) return cached.value

  const result = await buildDbDictionary(lang)
  _dictCache.set(lang, { value: result, at: Date.now() })
  return result
}

async function buildDbDictionary(lang: Locale): Promise<Dictionary> {
  const [base, siteName] = await Promise.all([
    Promise.resolve(getDictionary(lang)),
    getSiteName(),
  ])

  const rows = await safeQuery(() => prisma.siteContent.findMany(), [] as { key: string; valueEn: string; valueEs: string; valueFr?: string; valueIt?: string }[])

  let merged: any = JSON.parse(JSON.stringify(base))

  if (rows && rows.length > 0) {
    for (const row of rows) {
      const parts = row.key.split('.')
      let node = merged
      for (let i = 0; i < parts.length - 1; i++) {
        if (typeof node[parts[i]] !== 'object' || node[parts[i]] === null) node[parts[i]] = {}
        node = node[parts[i]]
      }
      const leaf  = parts[parts.length - 1]
      const value = trField<string>(row, 'value', lang, 'valueEn')
      if (value) node[leaf] = value
    }
  }

  // Resolve {{SITENAME}} in all string values
  merged = resolveSiteName(merged, siteName)

  return merged as Dictionary
}
