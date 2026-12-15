'use client'

import { MediaInput } from './MediaInput'

export interface ImageRow {
  _key:                string
  url:                 string
  videoUrl?:           string
  color:               string
  position:            number
  cloudinaryPublicId?: string
}

export function ImageEditor({ images, onChange, knownColors }: {
  images: ImageRow[]; onChange: (images: ImageRow[]) => void; knownColors: string[]
}) {
  const updateMedia = (key: string, url: string, publicId?: string) =>
    onChange(images.map(img => img._key === key ? { ...img, url, cloudinaryPublicId: publicId ?? img.cloudinaryPublicId } : img))

  const updateVideo = (key: string, url: string) =>
    onChange(images.map(img => img._key === key ? { ...img, videoUrl: url } : img))

  const toggleVideo = (key: string) =>
    onChange(images.map(img => img._key === key
      ? { ...img, videoUrl: img.videoUrl !== undefined ? undefined : '' }
      : img))

  const update = (key: string, field: keyof ImageRow, value: string) =>
    onChange(images.map(img => img._key === key ? { ...img, [field]: value } : img))

  const remove = (key: string) => onChange(reindex(images.filter(img => img._key !== key)))

  const add = (color: string) => onChange([...images,
    { _key: crypto.randomUUID(), url: '', color, position: images.length }])

  const reindex = (list: ImageRow[]) => list.map((img, i) => ({ ...img, position: i }))

  const move = (key: string, dir: -1 | 1) => {
    const idx = images.findIndex(img => img._key === key)
    const t   = idx + dir
    if (t < 0 || t >= images.length) return
    const next = [...images];
    [next[idx], next[t]] = [next[t], next[idx]]
    onChange(reindex(next))
  }

  const colors   = knownColors.length > 0 ? knownColors : ['']
  const byColor  = colors.map(color => ({ color, items: images.filter(img => (img.color || '') === color) }))
  const orphaned = images.filter(img => !colors.includes(img.color || ''))

  const renderSlot = (img: ImageRow) => {
    const isVideo = img.videoUrl !== undefined
    return (
      <div key={img._key} className={`border p-3 space-y-2 ${isVideo ? 'border-blue-300 bg-blue-50/30' : 'border-dior-gray-200 bg-white'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="label-dior text-[8px] text-dior-gray-400">#{img.position + 1}</span>
            {isVideo && <span className="label-dior text-[8px] bg-dior-black text-white px-1.5 py-0.5">VIDEO</span>}
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => move(img._key, -1)} className="w-6 h-6 flex items-center justify-center border border-dior-gray-200 hover:border-dior-black text-dior-gray-400 hover:text-dior-black">
              <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m18 15-6-6-6 6"/></svg>
            </button>
            <button type="button" onClick={() => move(img._key, 1)} className="w-6 h-6 flex items-center justify-center border border-dior-gray-200 hover:border-dior-black text-dior-gray-400 hover:text-dior-black">
              <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6"/></svg>
            </button>
            <button type="button" onClick={() => toggleVideo(img._key)}
              title={isVideo ? 'Convertir a imagen' : 'Agregar video'}
              className={`w-6 h-6 flex items-center justify-center border transition-colors ${isVideo ? 'border-dior-black bg-dior-black text-white' : 'border-dior-gray-200 text-dior-gray-400 hover:border-dior-black hover:text-dior-black'}`}>
              <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>
            </button>
            <button type="button" onClick={() => remove(img._key)} className="w-6 h-6 flex items-center justify-center border border-dior-gray-200 hover:border-red-400 text-dior-gray-400 hover:text-red-500">
              <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>
        </div>
        <div>
          <label className="label-dior text-[8px] text-dior-gray-400 block mb-1">{isVideo ? 'Poster (miniatura)' : 'Imagen'}</label>
          <MediaInput value={img.url} publicId={img.cloudinaryPublicId}
            onChange={(_r, url) => updateMedia(img._key, url, _r?.publicId)}
            accept="image" folder="dior/products"/>
        </div>
        {isVideo && (
          <div>
            <label className="label-dior text-[8px] text-dior-gray-400 block mb-1">Video (mp4/webm)</label>
            <MediaInput value={img.videoUrl ?? ''} onChange={(_r, url) => updateVideo(img._key, url)}
              accept="video" folder="dior/products/videos"/>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {byColor.map(group => (
        <div key={group.color || 'nc'} className="border border-dior-gray-200 p-4 bg-dior-gray-50/50">
          <div className="flex items-center justify-between mb-3">
            <p className="label-dior text-[9px] text-dior-black tracking-[0.15em]">{group.color || 'Sin color'}</p>
            <button type="button" onClick={() => add(group.color)}
              className="label-dior text-[9px] text-dior-gray-500 hover:text-dior-black">+ Agregar</button>
          </div>
          {group.items.length === 0
            ? <p className="font-body text-[12px] text-dior-gray-400">Sin imagenes para este color.</p>
            : <div className="space-y-3">{group.items.map(renderSlot)}</div>}
        </div>
      ))}
      {orphaned.length > 0 && (
        <div className="border border-amber-300 bg-amber-50 p-4 space-y-3">
          <p className="label-dior text-[9px] text-amber-700 mb-2">Slots con color huerfano</p>
          {orphaned.map(img => (
            <div key={img._key} className="flex gap-2 items-start">
              <div className="flex-1">{renderSlot(img)}</div>
              <input value={img.color} onChange={e => update(img._key, 'color', e.target.value)}
                placeholder="color" className="border border-dior-gray-300 px-2 py-1.5 font-body text-[13px] outline-none w-24 bg-white mt-0.5"/>
            </div>
          ))}
        </div>
      )}
      {knownColors.length === 0 && (
        <p className="font-body text-[12px] text-dior-gray-400">Agrega variantes con color primero.</p>
      )}
    </div>
  )
}
