#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const SPECS_DIR = path.join(ROOT, 'specs')
const TEMPLATES_DIR = path.join(SPECS_DIR, '_templates')

const rawArgs = process.argv.slice(2).filter(Boolean)
if (rawArgs.length === 0) {
  console.error('Uso: npm run spec:new -- <nombre-de-la-feature>')
  console.error('Ejemplo: npm run spec:new -- wishlist-card-button')
  process.exit(1)
}

const rawName = rawArgs.join(' ')
const slug = rawName
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')

if (!slug) {
  console.error('El nombre de la feature debe contener letras o números.')
  process.exit(1)
}

if (!fs.existsSync(TEMPLATES_DIR)) {
  console.error('No se encontró specs/_templates/.')
  process.exit(1)
}

const entries = fs.readdirSync(SPECS_DIR, { withFileTypes: true })
const numbers = entries
  .filter((e) => e.isDirectory())
  .map((e) => /^(\d+)-/.exec(e.name))
  .filter(Boolean)
  .map((m) => Number(m[1]))

const nextNum = String((numbers.length ? Math.max(...numbers) : 0) + 1).padStart(2, '0')
const folderName = `${nextNum}-${slug}`
const targetDir = path.join(SPECS_DIR, folderName)

if (fs.existsSync(targetDir)) {
  console.error(`Ya existe ${path.relative(ROOT, targetDir)}`)
  process.exit(1)
}

fs.mkdirSync(targetDir, { recursive: true })

const today = new Date().toISOString().slice(0, 10)
const title = rawName
  .split(/[-_\s]+/)
  .filter(Boolean)
  .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
  .join(' ')

for (const file of ['spec.md', 'plan.md', 'tasks.md']) {
  const src = path.join(TEMPLATES_DIR, file)
  const dst = path.join(targetDir, file)
  let content = fs.readFileSync(src, 'utf8')
  content = content
    .replaceAll('[Nombre de la funcionalidad / cambio]', title)
    .replaceAll('YYYY-MM-DD', today)
    .replace('Draft | Approved | Implemented', 'Draft')
  fs.writeFileSync(dst, content, 'utf8')
}

console.log(`Creada nueva spec SDD en specs/${folderName}/:`)
console.log(`  - specs/${folderName}/spec.md`)
console.log(`  - specs/${folderName}/plan.md`)
console.log(`  - specs/${folderName}/tasks.md`)
