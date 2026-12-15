import { PrismaClient } from '@prisma/client'
import { getDictionary } from '../src/i18n/dictionaries'

const db = new PrismaClient()

function flatten(obj: any, prefix = ''): Record<string, string> {
  let out: Record<string, string> = {}
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k
    if (v !== null && typeof v === 'object') {
      out = { ...out, ...flatten(v, key) }
    } else {
      out[key] = String(v)
    }
  }
  return out
}

async function main() {
  const en = flatten(getDictionary('en'))
  const es = flatten(getDictionary('es'))

  const keys = Object.keys(en)
  console.log(`Flattened ${keys.length} UI string keys`)

  let upserted = 0
  for (const key of keys) {
    const group   = key.split('.')[0]
    const valueEn = en[key]
    const valueEs = es[key] ?? valueEn

    await db.siteContent.upsert({
      where:  { key },
      update: { valueEn, valueEs, group },
      create: { key, group, valueEn, valueEs },
    })
    process.stdout.write('.')
    upserted++
  }

  console.log(`\nSiteContent rows upserted: ${upserted}`)
  console.log(`Total in DB: ${await db.siteContent.count()}`)
}

main().catch(e => { console.error(e); process.exit(1) }).finally(() => db.$disconnect())
