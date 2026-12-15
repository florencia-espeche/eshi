'use client'

import { MediaInput } from './MediaInput'

export interface SectionData {
  key: string
  mediaUrl: string
  posterUrl: string
  eyebrowEn: string; eyebrowEs: string; eyebrowFr: string; eyebrowIt: string
  titleEn: string;   titleEs: string;   titleFr: string;   titleIt: string
  bodyEn: string;    bodyEs: string;    bodyFr: string;    bodyIt: string
  linkHref: string
  linkLabelEn: string; linkLabelEs: string; linkLabelFr: string; linkLabelIt: string
}

const inputCls = "w-full border border-dior-gray-300 px-3 py-2 font-body text-[13px] outline-none focus:border-dior-black bg-white"
const textareaCls = inputCls + " resize-none"

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label-dior text-[9px] text-dior-gray-500 tracking-[0.15em] block mb-1">{label}</label>
      {children}
    </div>
  )
}

export function SectionBlock({
  data, onChange, label, mediaType, hasTitle = true, hasBody = false,
}: {
  data: SectionData
  onChange: (data: SectionData) => void
  label: string
  mediaType: 'video' | 'image' | 'none'
  hasTitle?: boolean
  hasBody?: boolean
}) {
  const set = (field: keyof SectionData, value: string) => onChange({ ...data, [field]: value })

  return (
    <details className="border border-dior-gray-200 bg-white" open>
      <summary className="px-5 py-3.5 cursor-pointer font-display text-base font-light bg-dior-gray-50 select-none">
        {label}
        <span className="label-dior text-[9px] text-dior-gray-400 ml-3 tracking-[0.1em]">({data.key})</span>
      </summary>
      <div className="p-5 space-y-4">
        {mediaType !== 'none' && (
          <div className="space-y-3">
            <Field label={mediaType === 'video' ? 'URL del video (webm o mp4)' : 'URL de la imagen'}>
              <MediaInput
                value={data.mediaUrl}
                onChange={(_r, url) => set('mediaUrl', url)}
                accept={mediaType === 'video' ? 'video' : 'image'}
                folder="dior/home"
              />
            </Field>
            {mediaType === 'video' && (
              <Field label="Poster (imagen de portada)">
                <MediaInput
                  value={data.posterUrl}
                  onChange={(_r, url) => set('posterUrl', url)}
                  accept="image"
                  folder="dior/home"
                />
              </Field>
            )}
          </div>
        )}

        {!hasBody && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Eyebrow (EN)"><input value={data.eyebrowEn} onChange={e => set('eyebrowEn', e.target.value)} className={inputCls} /></Field>
            <Field label="Eyebrow (ES)"><input value={data.eyebrowEs} onChange={e => set('eyebrowEs', e.target.value)} className={inputCls} /></Field>
            <Field label="Eyebrow (FR)"><input value={data.eyebrowFr} onChange={e => set('eyebrowFr', e.target.value)} className={inputCls} /></Field>
            <Field label="Eyebrow (IT)"><input value={data.eyebrowIt} onChange={e => set('eyebrowIt', e.target.value)} className={inputCls} /></Field>
          </div>
        )}

        {hasTitle && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={hasBody ? 'Autor / Firma (EN)' : 'Titulo (EN)'}><input value={data.titleEn} onChange={e => set('titleEn', e.target.value)} className={inputCls} /></Field>
            <Field label={hasBody ? 'Autor / Firma (ES)' : 'Titulo (ES)'}><input value={data.titleEs} onChange={e => set('titleEs', e.target.value)} className={inputCls} /></Field>
            <Field label={hasBody ? 'Autor / Firma (FR)' : 'Titulo (FR)'}><input value={data.titleFr} onChange={e => set('titleFr', e.target.value)} className={inputCls} /></Field>
            <Field label={hasBody ? 'Autor / Firma (IT)' : 'Titulo (IT)'}><input value={data.titleIt} onChange={e => set('titleIt', e.target.value)} className={inputCls} /></Field>
          </div>
        )}

        {hasBody && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Texto (EN)"><textarea rows={3} value={data.bodyEn} onChange={e => set('bodyEn', e.target.value)} className={textareaCls} /></Field>
            <Field label="Texto (ES)"><textarea rows={3} value={data.bodyEs} onChange={e => set('bodyEs', e.target.value)} className={textareaCls} /></Field>
            <Field label="Texto (FR)"><textarea rows={3} value={data.bodyFr} onChange={e => set('bodyFr', e.target.value)} className={textareaCls} /></Field>
            <Field label="Texto (IT)"><textarea rows={3} value={data.bodyIt} onChange={e => set('bodyIt', e.target.value)} className={textareaCls} /></Field>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Link (href)"><input value={data.linkHref} onChange={e => set('linkHref', e.target.value)} placeholder="/collections/women" className={inputCls} /></Field>
          <Field label="Texto del boton (EN)"><input value={data.linkLabelEn} onChange={e => set('linkLabelEn', e.target.value)} className={inputCls} /></Field>
          <Field label="Texto del boton (ES)"><input value={data.linkLabelEs} onChange={e => set('linkLabelEs', e.target.value)} className={inputCls} /></Field>
          <Field label="Texto del boton (FR)"><input value={data.linkLabelFr} onChange={e => set('linkLabelFr', e.target.value)} className={inputCls} /></Field>
          <Field label="Texto del boton (IT)"><input value={data.linkLabelIt} onChange={e => set('linkLabelIt', e.target.value)} className={inputCls} /></Field>
        </div>
      </div>
    </details>
  )
}
