#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const SPECS_DIR = path.join(ROOT, 'specs')

let errors = 0
let warnings = 0

function fail(msg) {
  console.error(`❌ ${msg}`)
  errors++
}

function warn(msg) {
  console.warn(`⚠️  ${msg}`)
  warnings++
}

function ok(msg) {
  console.log(`✅ ${msg}`)
}

// 1. Core SDD files
const requiredCore = [
  'AGENTS.md',
  '.agents/skills/sdd-workflow/SKILL.md',
  'specs/README.md',
  'specs/constitution.md',
  'specs/_templates/spec.md',
  'specs/_templates/plan.md',
  'specs/_templates/tasks.md',
]

for (const rel of requiredCore) {
  if (!fs.existsSync(path.join(ROOT, rel))) {
    fail(`Falta archivo obligatorio de SDD: ${rel}`)
  }
}

if (errors === 0) ok('Archivos base de SDD presentes (AGENTS.md, skill, constitution y templates).')

// 2. Inspect domain/feature spec directories
const dirs = fs.existsSync(SPECS_DIR)
  ? fs.readdirSync(SPECS_DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith('_'))
      .map((d) => d.name)
      .sort()
  : []

for (const dir of dirs) {
  const full = path.join(SPECS_DIR, dir)
  const specPath = path.join(full, 'spec.md')

  if (!fs.existsSync(specPath)) {
    fail(`specs/${dir}/ no contiene spec.md`)
    continue
  }

  const specText = fs.readFileSync(specPath, 'utf8')
  const isBaseline = /-\s*\*\*Estado\*\*:\s*Baseline/i.test(specText)

  if (isBaseline) {
    ok(`specs/${dir}/ (Baseline)`)
    continue
  }

  // Feature specs must have spec.md, plan.md, and tasks.md
  for (const required of ['plan.md', 'tasks.md']) {
    if (!fs.existsSync(path.join(full, required))) {
      fail(`specs/${dir}/ falta ${required}`)
    }
  }

  if (specText.includes('[Nombre de la funcionalidad / cambio]')) {
    warn(`specs/${dir}/spec.md todavía tiene placeholders sin completar`)
  }

  const tasksPath = path.join(full, 'tasks.md')
  if (fs.existsSync(tasksPath)) {
    const tasksText = fs.readFileSync(tasksPath, 'utf8')
    const total = (tasksText.match(/^- \[[ xX]\]/gm) || []).length
    const done = (tasksText.match(/^- \[[xX]\]/gm) || []).length
    ok(`specs/${dir}/ (Feature — tareas: ${done}/${total})`)
  }
}

console.log('')
if (errors > 0) {
  console.error(`SDD check falló con ${errors} error(es) y ${warnings} advertencia(s).`)
  process.exit(1)
}
console.log(`SDD check OK (${dirs.length} carpeta(s) en specs/, ${warnings} advertencia(s)).`)
