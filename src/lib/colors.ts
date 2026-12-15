// Catálogo de colores para los productos. Archivo generado: se usa igual en el sitio y en la app.
//  - El nombre que se guarda en cada variante es el del catálogo en inglés ("Black", "Navy"...), como siempre.
//  - Se reconoce en mayúsculas o minúsculas, con o sin acentos y también en español ("negro", "Azul Marino").
//  - Un color que no está en el catálogo (escrito a mano en el admin) sigue funcionando: se dibuja con el color
//    más parecido que contenga su nombre ("Light Navy" → Navy), o en gris si no se parece a ninguno.

import { COLOR_NAMES_FR_IT } from '@/lib/color-names-fr-it'
export interface ColorEntry { en: string; es: string; hex: string }

export const COLOR_CATALOG: ColorEntry[] = [
  { en: "White", es: "Blanco", hex: "#f5f5f5" },
  { en: "Off White", es: "Blanco Roto", hex: "#f8f4ec" },
  { en: "Ivory", es: "Marfil", hex: "#fffff0" },
  { en: "Cream", es: "Crema", hex: "#f3ead3" },
  { en: "Bone", es: "Hueso", hex: "#e3dac9" },
  { en: "Ecru", es: "Crudo", hex: "#e6dcc3" },
  { en: "Pearl", es: "Perla", hex: "#ece6d8" },
  { en: "Linen", es: "Lino", hex: "#e9dfcf" },
  { en: "Vanilla", es: "Vainilla", hex: "#f3e5c3" },
  { en: "Almond", es: "Almendra", hex: "#e4cfb0" },
  { en: "Oatmeal", es: "Avena", hex: "#d8cfba" },
  { en: "Wheat", es: "Trigo", hex: "#e1c699" },
  { en: "Black", es: "Negro", hex: "#1a1a1a" },
  { en: "Jet Black", es: "Negro Azabache", hex: "#0a0a0a" },
  { en: "Grey", es: "Gris", hex: "#9e9e9e" },
  { en: "Light Grey", es: "Gris Claro", hex: "#d3d3d3" },
  { en: "Dark Grey", es: "Gris Oscuro", hex: "#555555" },
  { en: "Charcoal", es: "Carbón", hex: "#36454f" },
  { en: "Anthracite", es: "Antracita", hex: "#293133" },
  { en: "Graphite", es: "Grafito", hex: "#41424c" },
  { en: "Gunmetal", es: "Gris Metálico", hex: "#2a3439" },
  { en: "Slate", es: "Pizarra", hex: "#708090" },
  { en: "Steel", es: "Acero", hex: "#7b8794" },
  { en: "Smoke", es: "Humo", hex: "#848884" },
  { en: "Ash", es: "Ceniza", hex: "#b2beb5" },
  { en: "Silver", es: "Plateado", hex: "#c0c0c0" },
  { en: "Platinum", es: "Platino", hex: "#e5e4e2" },
  { en: "Pewter", es: "Peltre", hex: "#8e9196" },
  { en: "Beige", es: "Beige", hex: "#d4b896" },
  { en: "Light Beige", es: "Beige Claro", hex: "#e6d5b8" },
  { en: "Dark Beige", es: "Beige Oscuro", hex: "#b59d7d" },
  { en: "Sand", es: "Arena", hex: "#d9c3a0" },
  { en: "Champagne", es: "Champagne", hex: "#f7e7ce" },
  { en: "Nude", es: "Nude", hex: "#e3bc9a" },
  { en: "Taupe", es: "Taupe", hex: "#a39081" },
  { en: "Stone", es: "Piedra", hex: "#b7ad9c" },
  { en: "Mushroom", es: "Hongo", hex: "#b6a99a" },
  { en: "Camel", es: "Camel", hex: "#c19a6b" },
  { en: "Tan", es: "Tostado", hex: "#d2b48c" },
  { en: "Caramel", es: "Caramelo", hex: "#b8793a" },
  { en: "Honey", es: "Miel", hex: "#c9902f" },
  { en: "Cognac", es: "Coñac", hex: "#9a463d" },
  { en: "Hazelnut", es: "Avellana", hex: "#8e6b4a" },
  { en: "Cinnamon", es: "Canela", hex: "#a0522d" },
  { en: "Khaki", es: "Khaki", hex: "#bdb76b" },
  { en: "Tobacco", es: "Tabaco", hex: "#71543b" },
  { en: "Brown", es: "Marrón", hex: "#6f4e37" },
  { en: "Light Brown", es: "Marrón Claro", hex: "#a47551" },
  { en: "Dark Brown", es: "Marrón Oscuro", hex: "#3e2723" },
  { en: "Chocolate", es: "Chocolate", hex: "#4b2e1e" },
  { en: "Cocoa", es: "Cacao", hex: "#5a3a2a" },
  { en: "Coffee", es: "Café", hex: "#4b3621" },
  { en: "Espresso", es: "Espresso", hex: "#3b2a20" },
  { en: "Mocha", es: "Moca", hex: "#7b5a44" },
  { en: "Walnut", es: "Nogal", hex: "#5d432c" },
  { en: "Chestnut", es: "Castaño", hex: "#954535" },
  { en: "Mahogany", es: "Caoba", hex: "#6b2f1f" },
  { en: "Rosewood", es: "Palisandro", hex: "#65000b" },
  { en: "Rust", es: "Óxido", hex: "#b7410e" },
  { en: "Terracotta", es: "Terracota", hex: "#c8643c" },
  { en: "Brick", es: "Ladrillo", hex: "#a0452d" },
  { en: "Ginger", es: "Jengibre", hex: "#b06500" },
  { en: "Gold", es: "Dorado", hex: "#d4af37" },
  { en: "Rose Gold", es: "Oro Rosa", hex: "#b76e79" },
  { en: "Bronze", es: "Bronce", hex: "#a97142" },
  { en: "Copper", es: "Cobre", hex: "#b87333" },
  { en: "Red", es: "Rojo", hex: "#c0392b" },
  { en: "Dark Red", es: "Rojo Oscuro", hex: "#8b0000" },
  { en: "Scarlet", es: "Escarlata", hex: "#d1232a" },
  { en: "Crimson", es: "Carmesí", hex: "#dc143c" },
  { en: "Poppy", es: "Amapola", hex: "#e03c31" },
  { en: "Tomato", es: "Tomate", hex: "#e34234" },
  { en: "Ruby", es: "Rubí", hex: "#9b111e" },
  { en: "Cherry", es: "Cereza", hex: "#9b1c31" },
  { en: "Raspberry", es: "Frambuesa", hex: "#b3123f" },
  { en: "Burgundy", es: "Borgoña", hex: "#800020" },
  { en: "Wine", es: "Vino", hex: "#722f37" },
  { en: "Maroon", es: "Granate", hex: "#7b1e2d" },
  { en: "Bordeaux", es: "Burdeos", hex: "#5e1224" },
  { en: "Coral", es: "Coral", hex: "#ff7f50" },
  { en: "Salmon", es: "Salmón", hex: "#fa8072" },
  { en: "Blood Orange", es: "Naranja Sanguina", hex: "#d1380f" },
  { en: "Blush", es: "Rubor", hex: "#e9c4c0" },
  { en: "Powder Pink", es: "Rosa Empolvado", hex: "#e8cfd0" },
  { en: "Baby Pink", es: "Rosa Bebé", hex: "#f4c2c2" },
  { en: "Light Pink", es: "Rosa Claro", hex: "#f8d7da" },
  { en: "Ice Pink", es: "Rosa Hielo", hex: "#fbe4ec" },
  { en: "Pink", es: "Rosa", hex: "#e8b4b8" },
  { en: "Rose", es: "Rosa", hex: "#d9a3a5" },
  { en: "Dusty Rose", es: "Rosa Viejo", hex: "#c08081" },
  { en: "Hot Pink", es: "Rosa Fuerte", hex: "#ff2d8a" },
  { en: "Neon Pink", es: "Rosa Neón", hex: "#ff6ec7" },
  { en: "Fuchsia", es: "Fucsia", hex: "#d6247f" },
  { en: "Magenta", es: "Magenta", hex: "#c2185b" },
  { en: "Mauve", es: "Malva", hex: "#a8788f" },
  { en: "Orange", es: "Naranja", hex: "#e67e22" },
  { en: "Burnt Orange", es: "Naranja Quemado", hex: "#cc5500" },
  { en: "Neon Orange", es: "Naranja Neón", hex: "#ff5f1f" },
  { en: "Tangerine", es: "Mandarina", hex: "#f28500" },
  { en: "Pumpkin", es: "Calabaza", hex: "#d9822b" },
  { en: "Peach", es: "Durazno", hex: "#ffcba4" },
  { en: "Apricot", es: "Damasco", hex: "#fbceb1" },
  { en: "Amber", es: "Ámbar", hex: "#ffbf00" },
  { en: "Saffron", es: "Azafrán", hex: "#f4a300" },
  { en: "Mustard", es: "Mostaza", hex: "#d4a017" },
  { en: "Sunflower", es: "Girasol", hex: "#f2b705" },
  { en: "Yellow", es: "Amarillo", hex: "#f1c40f" },
  { en: "Light Yellow", es: "Amarillo Claro", hex: "#fdf3a7" },
  { en: "Lemon", es: "Limón", hex: "#f7e03c" },
  { en: "Butter", es: "Manteca", hex: "#f3e5ab" },
  { en: "Neon Yellow", es: "Amarillo Neón", hex: "#e5ff00" },
  { en: "Green", es: "Verde", hex: "#2e8b57" },
  { en: "Light Green", es: "Verde Claro", hex: "#a8d5a2" },
  { en: "Dark Green", es: "Verde Oscuro", hex: "#1e4d2b" },
  { en: "Forest Green", es: "Verde Bosque", hex: "#2d5a27" },
  { en: "Bottle Green", es: "Verde Botella", hex: "#0b3d2e" },
  { en: "Hunter Green", es: "Verde Cazador", hex: "#355e3b" },
  { en: "Pine", es: "Pino", hex: "#1f4d3a" },
  { en: "Army Green", es: "Verde Militar", hex: "#4b5320" },
  { en: "Olive", es: "Oliva", hex: "#708238" },
  { en: "Moss", es: "Musgo", hex: "#8a9a5b" },
  { en: "Sage", es: "Salvia", hex: "#9caf88" },
  { en: "Dusty Green", es: "Verde Grisáceo", hex: "#8fa18c" },
  { en: "Pistachio", es: "Pistacho", hex: "#93c572" },
  { en: "Lime", es: "Lima", hex: "#a8d82f" },
  { en: "Neon Green", es: "Verde Neón", hex: "#39ff14" },
  { en: "Mint", es: "Menta", hex: "#a8e6cf" },
  { en: "Seafoam", es: "Espuma de Mar", hex: "#9fe2bf" },
  { en: "Emerald", es: "Esmeralda", hex: "#1f9d6b" },
  { en: "Jade", es: "Jade", hex: "#00a86b" },
  { en: "Blue", es: "Azul", hex: "#2f6db5" },
  { en: "Light Blue", es: "Azul Claro", hex: "#a7c7e7" },
  { en: "Dark Blue", es: "Azul Oscuro", hex: "#1a2f5a" },
  { en: "Sky Blue", es: "Celeste", hex: "#87ceeb" },
  { en: "Baby Blue", es: "Celeste Bebé", hex: "#bcd8f0" },
  { en: "Powder Blue", es: "Azul Polvo", hex: "#b0c4de" },
  { en: "Ice Blue", es: "Azul Hielo", hex: "#d6ecf7" },
  { en: "Dusty Blue", es: "Azul Grisáceo", hex: "#7a9cb5" },
  { en: "Slate Blue", es: "Azul Pizarra", hex: "#6a7fa6" },
  { en: "Steel Blue", es: "Azul Acero", hex: "#4682b4" },
  { en: "Cornflower", es: "Aciano", hex: "#6495ed" },
  { en: "Periwinkle", es: "Pervinca", hex: "#8e9ee8" },
  { en: "Denim", es: "Denim", hex: "#4a6fa5" },
  { en: "Royal Blue", es: "Azul Rey", hex: "#2c4fa3" },
  { en: "Cobalt", es: "Cobalto", hex: "#0047ab" },
  { en: "Sapphire", es: "Zafiro", hex: "#0f52ba" },
  { en: "Lapis", es: "Lapislázuli", hex: "#26619c" },
  { en: "Navy", es: "Azul Marino", hex: "#1b2a4a" },
  { en: "Midnight Blue", es: "Azul Medianoche", hex: "#191970" },
  { en: "Indigo", es: "Índigo", hex: "#3a3a8c" },
  { en: "Ocean", es: "Océano", hex: "#1d5f8a" },
  { en: "Petrol", es: "Petróleo", hex: "#1c4e5c" },
  { en: "Peacock", es: "Pavo Real", hex: "#006d77" },
  { en: "Teal", es: "Verde Azulado", hex: "#008080" },
  { en: "Lagoon", es: "Laguna", hex: "#2a9d8f" },
  { en: "Turquoise", es: "Turquesa", hex: "#2cc5b9" },
  { en: "Aqua", es: "Aqua", hex: "#7fdbda" },
  { en: "Cyan", es: "Cian", hex: "#00bcd4" },
  { en: "Electric Blue", es: "Azul Eléctrico", hex: "#0a75ff" },
  { en: "Purple", es: "Violeta", hex: "#7d3c98" },
  { en: "Violet", es: "Violeta", hex: "#8f4bd6" },
  { en: "Dark Purple", es: "Violeta Oscuro", hex: "#4a235a" },
  { en: "Light Purple", es: "Violeta Claro", hex: "#b39ddb" },
  { en: "Lavender", es: "Lavanda", hex: "#b57edc" },
  { en: "Lilac", es: "Lila", hex: "#c8a2c8" },
  { en: "Wisteria", es: "Glicina", hex: "#c9a0dc" },
  { en: "Orchid", es: "Orquídea", hex: "#da70d6" },
  { en: "Amethyst", es: "Amatista", hex: "#9966cc" },
  { en: "Grape", es: "Uva", hex: "#6f2da8" },
  { en: "Plum", es: "Ciruela", hex: "#5e2750" },
  { en: "Aubergine", es: "Berenjena", hex: "#3b1f3b" },
]

export const FALLBACK_COLOR = '#cccccc'

/** Minúsculas, sin acentos ni signos: así "Azul Marino", "azul  marino" y "AZUL-MARINO" son lo mismo. */
export function normalizeColorName(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

const BY_KEY: Record<string, ColorEntry> = {}
for (const c of COLOR_CATALOG) {
  const kEn = normalizeColorName(c.en)
  const kEs = normalizeColorName(c.es)
  BY_KEY[kEn] = c
  if (!(kEs in BY_KEY)) BY_KEY[kEs] = c          // si dos colores comparten nombre en español (Violeta), gana el primero del catálogo
}
const ALIASES: Record<string, string> = {"gray":"Grey","light gray":"Light Grey","dark gray":"Dark Grey","off-white":"Off White","offwhite":"Off White","navy blue":"Navy","marine":"Navy","bordo":"Burgundy","rosado":"Pink","morado":"Purple","celeste claro":"Baby Blue","marron":"Brown","cafe":"Coffee","caqui":"Khaki","turquesa":"Turquoise","beige claro":"Light Beige","dorado":"Gold","plateado":"Silver","violeta":"Purple","celeste":"Sky Blue"}
for (const [alias, en] of Object.entries(ALIASES)) {
  const k = normalizeColorName(alias)
  if (!(k in BY_KEY)) BY_KEY[k] = BY_KEY[normalizeColorName(en)]
}

// Para colores compuestos que no están: se busca el nombre del catálogo que aparezca primero como palabra entera
// (y, a igual posición, el más largo: "Rose Gold Metal" → Rose Gold y no Rose).
const ALL_KEYS = Object.keys(BY_KEY).filter(k => k)

/** El color del catálogo que corresponde a lo escrito (exacto), o null. */
export function findColor(name: string | null | undefined): ColorEntry | null {
  if (!name) return null
  return BY_KEY[normalizeColorName(name)] ?? null
}

/** Tono para dibujar el círculo de un color. Si no se conoce, el más parecido, o gris. */
export function colorHex(name: string | null | undefined): string {
  if (!name) return FALLBACK_COLOR
  const exact = findColor(name)
  if (exact) return exact.hex
  const n = ' ' + normalizeColorName(name) + ' '
  let best: { at: number; len: number; hex: string } | null = null
  for (const k of ALL_KEYS) {
    const at = n.indexOf(' ' + k + ' ')
    if (at < 0) continue
    if (!best || at < best.at || (at === best.at && k.length > best.len)) best = { at, len: k.length, hex: BY_KEY[k].hex }
  }
  return best ? best.hex : FALLBACK_COLOR
}

/** Nombre en español de un color del catálogo (o null si no es del catálogo). */
export function catalogColorNameEs(name: string | null | undefined): string | null {
  return findColor(name)?.es ?? null
}

/** Nombre para mostrar según el idioma: en español el del catálogo, en inglés el del catálogo también si lo escribieron en español. */
export function colorLabel(name: string | null | undefined, lang: string): string {
  if (!name) return ''
  const c = findColor(name)
  if (!c) return name
  if (lang === 'es') return c.es
  if (lang === 'fr' || lang === 'it') return catalogColorName(name, lang) ?? c.en
  return c.en
}

/** Nombre en francés o italiano de un color del catálogo (o null si no es del catálogo). */
export function catalogColorName(name: string | null | undefined, lang: 'fr' | 'it'): string | null {
  const c = findColor(name)
  if (!c) return null
  const pair = COLOR_NAMES_FR_IT[c.en]
  return pair ? pair[lang === 'fr' ? 0 : 1] : null
}

/** Para las sugerencias del admin: valor en inglés (lo que se guarda) y etiqueta en español. */
export function colorOptions(): { value: string; label: string; hex: string }[] {
  return COLOR_CATALOG.map(c => ({ value: c.en, label: c.es, hex: c.hex }))
}
