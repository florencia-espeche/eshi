import type { Locale } from './config'

// Sufijo de columna por idioma: name -> nameEs / nameFr / nameIt (en usa la columna base).
export function langSuffix(lang: Locale | string | undefined): 'Es' | 'Fr' | 'It' | '' {
  if (lang === 'es') return 'Es'
  if (lang === 'fr') return 'Fr'
  if (lang === 'it') return 'It'
  return ''
}

// Devuelve el texto de `base` en `lang` con respaldo al idioma base.
//   trField(cat, 'name', lang)               -> name / nameEs / nameFr / nameIt
//   trField(row, 'title', lang, 'titleEn')   -> titleEn / titleEs / titleFr / titleIt
export function trField<T = string | null>(
  rec: any, base: string, lang: Locale | string | undefined, baseKey: string = base,
): T {
  const suf = langSuffix(lang)
  if (suf) {
    const v = rec?.[base + suf]
    if (v !== undefined && v !== null && v !== '') return v as T
  }
  return rec?.[baseKey] as T
}
