import { catalogColorNameEs, catalogColorName } from '@/lib/colors'
import { COLOR_NAMES_FR_IT } from '@/lib/color-names-fr-it'

// Common color name translations EN → ES
const COLOR_MAP: Record<string, string> = {
  // Basic
  'black':      'Negro',
  'white':      'Blanco',
  'red':        'Rojo',
  'blue':       'Azul',
  'green':      'Verde',
  'yellow':     'Amarillo',
  'orange':     'Naranja',
  'pink':       'Rosa',
  'purple':     'Violeta',
  'brown':      'Marrón',
  'grey':       'Gris',
  'gray':       'Gris',
  'beige':      'Beige',
  'cream':      'Crema',
  'ivory':      'Marfil',
  'navy':       'Azul Marino',
  'gold':       'Dorado',
  'silver':     'Plateado',
  'bronze':     'Bronce',
  'camel':      'Camel',
  'taupe':      'Taupe',
  'khaki':      'Khaki',
  'nude':       'Nude',
  'coral':      'Coral',
  'mint':       'Menta',
  'turquoise':  'Turquesa',
  'burgundy':   'Borgoña',
  'wine':       'Vino',
  'champagne':  'Champagne',
  'rose':       'Rosa',
  'blush':      'Rubor',
  'sand':       'Arena',
  'tan':        'Tostado',
  'charcoal':   'Carbón',
  'off-white':  'Blanco Roto',
  'off white':  'Blanco Roto',
  'light blue': 'Azul Claro',
  'dark blue':  'Azul Oscuro',
  'light grey': 'Gris Claro',
  'dark grey':  'Gris Oscuro',
  'light gray': 'Gris Claro',
  'dark gray':  'Gris Oscuro',
  'light pink': 'Rosa Claro',
  'hot pink':   'Rosa Fuerte',
  'dark green': 'Verde Oscuro',
  'olive':      'Oliva',
  'cobalt':     'Cobalto',
  'electric':   'Eléctrico',
  'metallic':   'Metálico',
  'multicolor': 'Multicolor',
  'multi':      'Multicolor',
  'natural':    'Natural',
  'cognac':     'Coñac',
  'tobacco':    'Tabaco',
  'ecru':       'Crudo',
  'fuchsia':    'Fucsia',
  'lavender':   'Lavanda',
  'lilac':      'Lila',
  'maroon':     'Granate',
  'peach':      'Durazno',
  'salmon':     'Salmón',
  'scarlet':    'Escarlata',
  'teal':       'Verde Azulado',
  'violet':     'Violeta',
  'indigo':     'Índigo',
  'chocolate':  'Chocolate',
  'copper':     'Cobre',
  'pearl':      'Perla',
  'ruby':       'Rubí',
  'sapphire':   'Zafiro',
  'emerald':    'Esmeralda',
}

export function translateColor(color: string | null | undefined, lang: string): string {
  if (!color) return ''
  if (lang === 'fr' || lang === 'it') return translateColorFrIt(color, lang)
  if (lang !== 'es') return color

  const lower = color.toLowerCase().trim()
  // Direct match
  if (COLOR_MAP[lower]) return COLOR_MAP[lower]

  // Catálogo de colores (@/lib/colors): cubre los más de 170 colores que ofrece el admin
  const fromCatalog = catalogColorNameEs(color)
  if (fromCatalog) return fromCatalog

  // Try to find partial match (e.g. "Light Blue" contains "blue")
  for (const [en, es] of Object.entries(COLOR_MAP)) {
    if (lower.includes(en)) return color.replace(new RegExp(en, 'gi'), es)
  }

  // Return original if no translation found
  return color
}

// Francés / italiano: primero el catálogo de colores, luego reemplazo por palabras
// (por ejemplo "Light Blue Metal" -> "Bleu clair Metal").
function translateColorFrIt(color: string, lang: 'fr' | 'it'): string {
  const exact = catalogColorName(color, lang)
  if (exact) return exact
  const idx = lang === 'fr' ? 0 : 1
  const keys = Object.keys(COLOR_NAMES_FR_IT).sort((a, b) => b.length - a.length)
  let out = color
  for (const key of keys) {
    const re = new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi')
    if (re.test(out)) out = out.replace(re, COLOR_NAMES_FR_IT[key][idx])
  }
  return out
}
