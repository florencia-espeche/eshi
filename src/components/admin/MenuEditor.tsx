'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { MediaInput } from './MediaInput'

interface CatData {
  id: string; name: string; slug: string; parentId: string | null
  parent?: { name: string; slug: string } | null
  menuCard1Type: string|null; menuCard1Src: string|null; menuCard1Poster: string|null; menuCard1Label: string|null; menuCard1LabelEs: string|null; menuCard1LabelFr?: string|null; menuCard1LabelIt?: string|null; menuCard1Href: string|null
  menuCard2Type: string|null; menuCard2Src: string|null; menuCard2Poster: string|null; menuCard2Label: string|null; menuCard2LabelEs: string|null; menuCard2LabelFr?: string|null; menuCard2LabelIt?: string|null; menuCard2Href: string|null
  menuCard3Type: string|null; menuCard3Src: string|null; menuCard3Poster: string|null; menuCard3Label: string|null; menuCard3LabelEs: string|null; menuCard3LabelFr?: string|null; menuCard3LabelIt?: string|null; menuCard3Href: string|null
  menuCard4Type: string|null; menuCard4Src: string|null; menuCard4Poster: string|null; menuCard4Label: string|null; menuCard4LabelEs: string|null; menuCard4LabelFr?: string|null; menuCard4LabelIt?: string|null; menuCard4Href: string|null
}

interface CardData { type: string; src: string; poster: string; label: string; labelEs: string; labelFr: string; labelIt: string; href: string }

const inp = "w-full border border-dior-gray-300 px-2.5 py-1.5 font-body text-[13px] outline-none focus:border-dior-black bg-white"

function getCards(cat: CatData): CardData[] {
  return [1,2,3,4].map(i => ({
    type:    (cat as any)[`menuCard${i}Type`]    ?? '',
    src:     (cat as any)[`menuCard${i}Src`]     ?? '',
    poster:  (cat as any)[`menuCard${i}Poster`]  ?? '',
    label:   (cat as any)[`menuCard${i}Label`]   ?? '',
    labelEs: (cat as any)[`menuCard${i}LabelEs`] ?? '',
    labelFr: (cat as any)[`menuCard${i}LabelFr`] ?? '',
    labelIt: (cat as any)[`menuCard${i}LabelIt`] ?? '',
    href:    (cat as any)[`menuCard${i}Href`]    ?? '',
  }))
}

function cardsToPayload(id: string, cards: CardData[]) {
  const p: any = { id }
  cards.forEach((c, i) => {
    const n = i + 1
    p[`menuCard${n}Type`]    = c.type    || null
    p[`menuCard${n}Src`]     = c.src     || null
    p[`menuCard${n}Poster`]  = c.poster  || null
    p[`menuCard${n}Label`]   = c.label   || null
    p[`menuCard${n}LabelEs`] = c.labelEs || null
    p[`menuCard${n}LabelFr`] = c.labelFr || null
    p[`menuCard${n}LabelIt`] = c.labelIt || null
    p[`menuCard${n}Href`]    = c.href    || null
  })
  return p
}

function CardEditor({ index, card, onChange }: { index: number; card: CardData; onChange: (c: CardData) => void }) {
  const s = (k: keyof CardData, v: string) => onChange({ ...card, [k]: v })
  const folder = 'dior/menu'

  return (
    <div className="border border-dior-gray-200 p-4 bg-dior-gray-50/40 space-y-3">
      <p className="label-dior text-[9px] text-dior-black tracking-[0.15em]">Card {index}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="label-dior text-[9px] text-dior-gray-400 block mb-1">Tipo</label>
          <select value={card.type} onChange={e => s('type', e.target.value)} className={inp}>
            <option value="">-- ninguno --</option>
            <option value="image">Imagen</option>
            <option value="video">Video</option>
          </select>
        </div>
        <div>
          <label className="label-dior text-[9px] text-dior-gray-400 block mb-1">Href</label>
          <input value={card.href} onChange={e => s('href', e.target.value)} placeholder="/collections/..." className={inp}/>
        </div>
      </div>

      {card.type && (
        <>
          <div>
            <label className="label-dior text-[9px] text-dior-gray-400 block mb-1">
              {card.type === 'video' ? 'URL Video (mp4)' : 'URL Imagen'}
            </label>
            <MediaInput
              value={card.src}
              onChange={(_r, url) => s('src', url)}
              accept={card.type === 'video' ? 'video' : 'image'}
              folder={folder}
            />
          </div>
          {card.type === 'video' && (
            <div>
              <label className="label-dior text-[9px] text-dior-gray-400 block mb-1">Poster (imagen de portada)</label>
              <MediaInput
                value={card.poster}
                onChange={(_r, url) => s('poster', url)}
                accept="image"
                folder={folder}
              />
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label-dior text-[9px] text-dior-gray-400 block mb-1">Label (EN)</label>
              <input value={card.label} onChange={e => s('label', e.target.value)} className={inp}/>
            </div>
            <div>
              <label className="label-dior text-[9px] text-dior-gray-400 block mb-1">Label (ES)</label>
              <input value={card.labelEs} onChange={e => s('labelEs', e.target.value)} className={inp}/>
            </div>
            <div>
              <label className="label-dior text-[9px] text-dior-gray-400 block mb-1">Label (FR)</label>
              <input value={card.labelFr} onChange={e => s('labelFr', e.target.value)} className={inp}/>
            </div>
            <div>
              <label className="label-dior text-[9px] text-dior-gray-400 block mb-1">Label (IT)</label>
              <input value={card.labelIt} onChange={e => s('labelIt', e.target.value)} className={inp}/>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function CatRow({ cat }: { cat: CatData }) {
  const [cards, setCards] = useState<CardData[]>(() => getCards(cat))
  const [open,  setOpen]  = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved,  setSaved]  = useState(false)
  const [error,  setError]  = useState('')
  const router = useRouter()

  const save = async () => {
    setSaving(true); setError(''); setSaved(false)
    try {
      const res  = await fetch('/api/admin/menu-cards', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cardsToPayload(cat.id, cards)),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Error al guardar'); return }
      setSaved(true)
      router.refresh()
    } catch { setError('Error de red') }
    finally { setSaving(false) }
  }

  const isRoot = !cat.parentId
  const breadcrumb = cat.parent ? `${cat.parent.name} / ${cat.name}` : cat.name
  const hasCards = cards.some(c => c.src)

  return (
    <div className={`border ${isRoot ? 'border-dior-black' : 'border-dior-gray-200'} bg-white`}>
      <button type="button" onClick={() => setOpen(o => !o)}
        className={`w-full flex items-center justify-between px-5 py-3 text-left ${isRoot ? 'bg-dior-black text-white' : 'bg-dior-gray-50 hover:bg-dior-gray-100'} transition-colors`}>
        <div className="flex items-center gap-3">
          {!isRoot && <span className="w-4 h-px bg-dior-gray-300 shrink-0"/>}
          <div>
            <span className={`font-display text-sm font-light ${isRoot ? 'text-white' : 'text-dior-black'}`}>
              {breadcrumb}
            </span>
            <span className={`label-dior text-[8px] ml-3 ${isRoot ? 'text-white/60' : 'text-dior-gray-400'}`}>
              ({cat.slug})
            </span>
          </div>
          {hasCards && (
            <span className={`label-dior text-[8px] px-2 py-0.5 rounded ${isRoot ? 'bg-white/20 text-white' : 'bg-green-100 text-green-700'}`}>
              {cards.filter(c => c.src).length} cards
            </span>
          )}
        </div>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={isRoot ? 'white' : 'currentColor'} strokeWidth="1.5"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }}>
          <path d="m6 9 6 6 6-6"/>
        </svg>
      </button>

      {open && (
        <div className="p-5 space-y-4">
          <p className="font-body text-[12px] text-dior-gray-500">
            Estas 4 cards aparecen en la grilla derecha del mega-menu cuando el usuario navega a esta categoria.
            Tipo imagen o video, label EN/ES, link.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {cards.map((card, i) => (
              <CardEditor key={i} index={i+1} card={card}
                onChange={c => setCards(prev => prev.map((cd, idx) => idx === i ? c : cd))}/>
            ))}
          </div>
          <div className="flex items-center gap-4 pt-2">
            <button onClick={save} disabled={saving}
              className="btn-dior px-8 py-2.5 text-[11px] disabled:opacity-50">
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
            {saved  && <span className="font-body text-[12px] text-green-700">Guardado.</span>}
            {error  && <span className="font-body text-[12px] text-red-600">{error}</span>}
          </div>
        </div>
      )}
    </div>
  )
}

export function MenuEditor({ initialCategories }: { initialCategories: CatData[] }) {
  // Group: roots first, then children grouped under their parent
  const roots    = initialCategories.filter(c => !c.parentId)
  const children = initialCategories.filter(c => !!c.parentId)

  // Build tree order: root, then its children, then next root...
  const ordered: CatData[] = []
  for (const root of roots) {
    ordered.push(root)
    const kids = children.filter(c => c.parentId === root.id)
    ordered.push(...kids)
    // Also add grandchildren
    for (const kid of kids) {
      const grandkids = initialCategories.filter(c => c.parentId === kid.id)
      ordered.push(...grandkids)
    }
  }

  return (
    <div className="space-y-2 max-w-4xl">
      {ordered.map(cat => (
        <CatRow key={cat.id} cat={cat}/>
      ))}
    </div>
  )
}
