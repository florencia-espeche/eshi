// SOLO LECTURA: lista en qué categorías, textos de la home, páginas, menús y pie figura la palabra "Dior" (y qué nombres de producto
// la conservan), mostrando la frase alrededor. NO cambia nada en la base.
//
// Uso, parado en la carpeta del sitio:   node prisma/ver-dior-otros-lugares.js
// Para guardarlo en un archivo:           node prisma/ver-dior-otros-lugares.js > dior-otros-lugares.txt
//
// El sitio ya reemplaza "Dior" por el nombre de la tienda al mostrar el pie, los menús, la home, las colecciones y las páginas fijas
// (resolve-brand.ts). Esta lista sirve para decidir si además conviene limpiar la base (por ejemplo, para que la app no lo muestre).

const MAX_FILAS = 40
const EXCLUIR_MODELOS = /^(User|Account|Session|VerificationToken|PasswordResetToken|NewsletterSubscription|Order|OrderItem|Address|Review|ContactMessage|WishlistItem|ProductRelation|ProductImage)$/
const EXCLUIR_CAMPOS = /(^id$|Id$|url|image|video|slug|sku|token|email|password|cloudinary|color|size|href|link$|^key$|^group$|Src$|Poster$|Type$|phone|number)/i
const CAMPOS_YA_LIMPIOS = ['description', 'descriptionEs', 'accordionDetails', 'accordionDetailsEs', 'accordionShipping', 'accordionShippingEs', 'accordionPayment', 'accordionPaymentEs']

/** La frase alrededor de la primera aparición, con la palabra marcada entre «». Si es larga, se recorta y se avisa. */
function contexto(valor) {
  const i = valor.search(/dior/i)
  const ini = Math.max(0, i - 60), fin = Math.min(valor.length, i + 4 + 60)
  const recorte = ini > 0 || fin < valor.length
  const trozo = valor.slice(ini, fin).replace(/\s+/g, ' ')
  const j = trozo.search(/dior/i)
  return trozo.slice(0, j) + '«' + trozo.slice(j, j + 4) + '»' + trozo.slice(j + 4) + (recorte ? '  (texto recortado)' : '')
}

async function run(prisma, io = {}) {
  const log = io.log || console.log
  const modelos = io.modelos ?? (() => { try { return require('@prisma/client').Prisma.dmmf.datamodel.models } catch { return [] } })()
  const resumen = []
  for (const m of modelos) {
    if (EXCLUIR_MODELOS.test(m.name)) continue
    const delegado = m.name.charAt(0).toLowerCase() + m.name.slice(1)
    const ident = ['slug', 'key', 'id'].find(c => m.fields.some(f => f.name === c)) || 'id'
    for (const f of m.fields) {
      if (f.kind !== 'scalar' || f.type !== 'String' || EXCLUIR_CAMPOS.test(f.name)) continue
      if (m.name === 'Product' && CAMPOS_YA_LIMPIOS.includes(f.name)) continue
      let filas
      try {
        filas = await prisma[delegado].findMany({ where: { [f.name]: { contains: 'dior', mode: 'insensitive' } }, select: { [ident]: true, [f.name]: true }, take: MAX_FILAS + 1 })
      } catch { continue }
      if (!filas.length) continue
      resumen.push(`${m.name}.${f.name}: ${filas.length > MAX_FILAS ? MAX_FILAS + ' o más' : filas.length}`)
      log(`\n== ${m.name}.${f.name}  (${filas.length > MAX_FILAS ? 'se muestran los primeros ' + MAX_FILAS : filas.length + (filas.length === 1 ? ' fila' : ' filas')}) ==`)
      for (const r of filas.slice(0, MAX_FILAS)) log(`  [${r[ident]}]  ${contexto(String(r[f.name]))}`)
    }
  }
  log(resumen.length ? `\nRESUMEN\n  ${resumen.join('\n  ')}\n\nNo se cambió nada.` : '\nNo figura «dior» en ningún texto. No se cambió nada.')
  return { campos: resumen.length }
}

module.exports = { run, contexto }

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client')
  const prisma = new PrismaClient()
  run(prisma).catch(e => { console.error('ERROR:', e.message || e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
}
