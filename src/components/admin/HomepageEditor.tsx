'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { SectionBlock, type SectionData } from './SectionBlock'

const SECTION_META: { key: string; label: string; mediaType: 'video' | 'image' | 'none'; hasTitle?: boolean; hasBody?: boolean }[] = [
  { key: 'hero',         label: '1. Hero (video de apertura)',      mediaType: 'video' },
  { key: 'gap1',         label: '2. Gap - texto editorial',         mediaType: 'none',  hasBody: true },
  { key: 'section2',     label: '3. Imagen - Ready-To-Wear',        mediaType: 'image' },
  { key: 'gap2',         label: '4. Gap - texto editorial',         mediaType: 'none',  hasBody: true },
  { key: 'section3',     label: '5. Imagen - Bolsos',                mediaType: 'image' },
  { key: 'gap3',         label: '6. Gap - texto editorial',         mediaType: 'none',  hasBody: true },
  { key: 'section4',     label: '7. Imagen - Bolso Icónico',             mediaType: 'image' },
  { key: 'gap4',         label: '8. Gap - texto editorial',         mediaType: 'none',  hasBody: true },
  { key: 'section5',     label: '9. Video - Hombre',                 mediaType: 'video' },
  { key: 'gap5',         label: '10. Gap - texto editorial',        mediaType: 'none',  hasBody: true },
  { key: 'section6',     label: '11. Imagen - Joyeria',              mediaType: 'image' },
  { key: 'gap6',         label: '12. Gap - texto editorial',        mediaType: 'none',  hasBody: true },
  { key: 'quote',        label: '13. Cita del Fundador',       mediaType: 'none',  hasBody: true, hasTitle: true },
  { key: 'sectionClose', label: '14. Video de cierre',              mediaType: 'video' },
]

function emptySection(key: string): SectionData {
  return {
    key, mediaUrl: '', posterUrl: '',
    eyebrowEn: '', eyebrowEs: '', eyebrowFr: '', eyebrowIt: '',
    titleEn: '', titleEs: '', titleFr: '', titleIt: '',
    bodyEn: '', bodyEs: '', bodyFr: '', bodyIt: '',
    linkHref: '', linkLabelEn: '', linkLabelEs: '', linkLabelFr: '', linkLabelIt: '',
  }
}

export function HomepageEditor({ initialSections }: { initialSections: Record<string, SectionData> }) {
  const [sections, setSections] = useState<Record<string, SectionData>>(() => {
    const map: Record<string, SectionData> = {}
    for (const meta of SECTION_META) map[meta.key] = initialSections[meta.key] ?? emptySection(meta.key)
    return map
  })
  const [saving, setSaving] = useState(false)
  const [error, setError]   = useState('')
  const [saved, setSaved]   = useState(false)
  const router = useRouter()

  const updateSection = (key: string, data: SectionData) => {
    setSections(prev => ({ ...prev, [key]: data }))
    setSaved(false)
  }

  const handleSave = async () => {
    setSaving(true); setError(''); setSaved(false)
    try {
      const res = await fetch('/api/admin/home-sections', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sections: Object.values(sections) }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Error al guardar'); return }
      setSaved(true)
      router.refresh()
    } catch {
      setError('Error de red al guardar')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-4xl">
      <div className="sticky top-0 z-10 bg-[#f9f8f6] py-4 mb-2 flex items-center gap-4 border-b border-dior-gray-200">
        <button onClick={handleSave} disabled={saving} className="btn-dior px-10 py-3 text-[11px] disabled:opacity-50">
          {saving ? 'Guardando...' : 'Guardar Todos los Cambios'}
        </button>
        {saved && <span className="font-body text-[12px] text-green-700">Guardado correctamente.</span>}
        {error && <span className="font-body text-[12px] text-red-600">{error}</span>}
      </div>

      <div className="space-y-4 pb-10">
        {SECTION_META.map(meta => (
          <SectionBlock
            key={meta.key}
            data={sections[meta.key]}
            onChange={d => updateSection(meta.key, d)}
            label={meta.label}
            mediaType={meta.mediaType}
            hasTitle={meta.hasTitle ?? true}
            hasBody={meta.hasBody ?? false}
          />
        ))}
      </div>
    </div>
  )
}
