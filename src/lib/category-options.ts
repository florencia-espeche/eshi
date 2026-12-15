export interface CategoryOption {
  id:       string
  name:     string
  slug:     string
  parentId: string | null
  depth:    number
  label:    string  // indented display name
}

interface RawCat { id: string; name: string; slug: string; parentId: string | null }

// Builds a flat ordered list with depth info for use in <select>
export function buildCategoryOptions(cats: RawCat[]): CategoryOption[] {
  const byParent: Record<string, RawCat[]> = {}
  for (const c of cats) {
    const key = c.parentId ?? '__root__'
    if (!byParent[key]) byParent[key] = []
    byParent[key].push(c)
  }

  const result: CategoryOption[] = []

  function walk(parentId: string | null, depth: number) {
    const key      = parentId ?? '__root__'
    const children = byParent[key] ?? []
    children.sort((a, b) => a.name.localeCompare(b.name))
    for (const c of children) {
      let prefix = ''
      if (depth === 0) prefix = ''
      else if (depth === 1) prefix = '\u00A0\u00A0\u00A0\u00A0└ '
      else prefix = '\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0└ '
      result.push({ ...c, depth, label: prefix + c.name })
      walk(c.id, depth + 1)
    }
  }

  walk(null, 0)
  return result
}
