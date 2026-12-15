// Pure JSON helpers shared by server pages and client components.
// Deliberately has NO 'use client' directive so it can be called from
// Server Components (e.g. admin product edit page) as well as from
// client components like AccordionEditor.

export function parseItems(json: string | null | undefined): string[] {
  if (!json) return []
  try {
    const p = JSON.parse(json)
    return Array.isArray(p) ? p : []
  } catch {
    return []
  }
}

export function serializeItems(items: string[]): string {
  return JSON.stringify(items.filter(s => s.trim() !== ''))
}
