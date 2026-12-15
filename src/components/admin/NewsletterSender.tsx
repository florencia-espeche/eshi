'use client'

import { useState, useEffect, useRef } from 'react'
import { TEMPLATES } from '@/lib/newsletter-templates'
import { useSiteName } from '@/components/SiteNameProvider'

const inp = "w-full border border-dior-gray-300 px-3 py-2.5 font-body text-sm outline-none focus:border-dior-black bg-white"
const ta  = inp + " resize-none"
type BodyMode = 'template' | 'html'
interface SendResult { ok?: boolean; sent?: number; failed?: number; total?: number; error?: string; errors?: string[]; message?: string }

export function NewsletterSender({ activeCount, activeEs, activeEn }: { activeCount: number; activeEs: number; activeEn: number }) {
  const siteName = useSiteName()
  const [bodyMode,    setBodyMode]    = useState<BodyMode>('template')
  const [customHtml,  setCustomHtml]  = useState('')
  const [htmlFile,    setHtmlFile]    = useState<File | null>(null)
  const [templateId,  setTemplateId]  = useState('editorial')
  const [subjectEn,   setSubjectEn]   = useState('')
  const [subjectEs,   setSubjectEs]   = useState('')
  const [bodyEn,      setBodyEn]      = useState('')
  const [bodyEs,      setBodyEs]      = useState('')
  const [imageUrl1,   setImageUrl1]   = useState('')
  const [imageUrl2,   setImageUrl2]   = useState('')
  const [imageUrl3,   setImageUrl3]   = useState('')
  const [ctaLabel,    setCtaLabel]    = useState('')
  const [ctaUrl,      setCtaUrl]      = useState('')
  const [audience,    setAudience]    = useState<'all'|'en'|'es'>('all')
  const [prevLang,    setPrevLang]    = useState<'en'|'es'>('en')
  const [previewHtml, setPreviewHtml] = useState('')
  const [sending,     setSending]     = useState(false)
  const [result,      setResult]      = useState<SendResult | null>(null)
  const [confirmed,   setConfirmed]   = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const template = TEMPLATES.find(t => t.id === templateId) ?? TEMPLATES[0]

  const handleHtmlFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setHtmlFile(file)
    const reader = new FileReader()
    reader.onload = ev => { const html = ev.target?.result as string; setCustomHtml(html); setPreviewHtml(html) }
    reader.readAsText(file, 'utf-8')
  }

  useEffect(() => {
    if (bodyMode === 'html') return
    const subj = prevLang === 'es' ? (subjectEs || subjectEn) : subjectEn
    const body = prevLang === 'es' ? (bodyEs    || bodyEn)    : bodyEn
    if (!subj && !body) { setPreviewHtml(''); return }
    setPreviewHtml(template.build({ siteName, subject: subj || '(sin asunto)', body: body || '(sin contenido)', imageUrl1: imageUrl1||undefined, imageUrl2: imageUrl2||undefined, imageUrl3: imageUrl3||undefined, ctaLabel: ctaLabel||undefined, ctaUrl: ctaUrl||'http://localhost:3000', lang: prevLang, appUrl: 'http://localhost:3000' }))
  }, [bodyMode, templateId, subjectEn, subjectEs, bodyEn, bodyEs, imageUrl1, imageUrl2, imageUrl3, ctaLabel, ctaUrl, prevLang, template])

  const handleSend = async () => {
    if (!confirmed) { setConfirmed(true); return }
    setSending(true); setResult(null); setConfirmed(false)
    try {
      const res = await fetch('/api/admin/newsletter/send', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bodyMode, customHtml: bodyMode==='html'?customHtml:undefined, templateId, subjectEn, subjectEs, bodyEn, bodyEs, imageUrl1, imageUrl2, imageUrl3, ctaLabel, ctaUrl, lang: audience }),
      })
      const data = await res.json()
      if (!res.ok) { setResult({ error: data.error ?? `Error ${res.status}` }); return }
      setResult(data)
    } catch (err: any) { setResult({ error: err.message }) }
    finally { setSending(false) }
  }

  const canSend = !!subjectEn && (bodyMode === 'html' ? !!customHtml : !!bodyEn)
  const mustFillEs = (audience === 'es') && bodyMode === 'template' && (!subjectEs?.trim() || !bodyEs?.trim())
  const audienceCount = audience === 'es' ? activeEs : audience === 'en' ? activeEn : activeCount
  const audienceLabel = audience === 'es' ? `Solo español (${activeEs})` : audience === 'en' ? `Solo inglés (${activeEn})` : `Todos (${activeCount})`
  const missingEs = (audience === 'es' || audience === 'all') && bodyMode === 'template' && (!subjectEs || !bodyEs)

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_420px] gap-8 max-w-6xl">
      <div className="space-y-6">

        {/* Body mode */}
        <section className="border border-dior-gray-200 bg-white p-5">
          <h3 className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em] mb-3">TIPO DE CONTENIDO</h3>
          <div className="flex gap-3">
            {([
              { val: 'template', title: 'Plantilla',            desc: 'Usar plantillas predefinidas' },
              { val: 'html',     title: 'HTML personalizado',   desc: 'Subir o pegar un archivo .html' },
            ] as const).map(o => (
              <label key={o.val} className={`flex items-start gap-3 p-4 border cursor-pointer flex-1 transition-colors ${bodyMode===o.val?'border-dior-black bg-dior-gray-50':'border-dior-gray-200 hover:border-dior-gray-300'}`}>
                <input type="radio" name="bodyMode" checked={bodyMode===o.val} onChange={()=>setBodyMode(o.val)} className="mt-0.5 shrink-0"/>
                <div>
                  <p className="font-body text-sm text-dior-black font-medium">{o.title}</p>
                  <p className="font-body text-[11px] text-dior-gray-500">{o.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </section>

        {/* Audience */}
        <section className="border border-dior-gray-200 bg-white p-5">
          <h3 className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em] mb-3">DESTINATARIOS</h3>
          <div className="flex gap-2 flex-wrap">
            {([
              {value:'all', label:`Todos activos (${activeCount})`},
              {value:'es',  label:`Solo español (${activeEs})`},
              {value:'en',  label:`Solo inglés (${activeEn})`},
            ] as const).map(o=>(
              <button key={o.value} onClick={()=>setAudience(o.value)}
                className={`label-dior text-[10px] px-4 py-2 border transition-colors ${audience===o.value?'bg-dior-black text-white border-dior-black':'border-dior-gray-300 text-dior-gray-600 hover:border-dior-black'}`}>
                {o.label}
              </button>
            ))}
          </div>
        </section>

        {/* Subject */}
        <section className="border border-dior-gray-200 bg-white p-5 space-y-3">
          <h3 className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em]">ASUNTO</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className="label-dior text-[9px] text-dior-gray-400 block mb-1.5">EN *</label><input value={subjectEn} onChange={e=>setSubjectEn(e.target.value)} className={inp}/></div>
            <div><label className="label-dior text-[9px] text-dior-gray-400 block mb-1.5">ES</label><input value={subjectEs} onChange={e=>setSubjectEs(e.target.value)} className={inp}/></div>
          </div>
        </section>

        {/* HTML upload */}
        {bodyMode === 'html' && (
          <section className="border border-dior-gray-200 bg-white p-5 space-y-4">
            <h3 className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em]">ARCHIVO HTML</h3>
            <div onClick={()=>fileRef.current?.click()}
              className={`border-2 border-dashed cursor-pointer text-center py-10 px-6 transition-colors ${htmlFile?'border-green-400 bg-green-50':'border-dior-gray-300 hover:border-dior-black bg-dior-gray-50'}`}>
              {htmlFile ? (
                <div>
                  <svg className="mx-auto mb-2 text-green-600" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20 6 9 17l-5-5"/></svg>
                  <p className="font-body text-sm text-green-700 font-medium">{htmlFile.name}</p>
                  <p className="font-body text-[11px] text-green-600 mt-1">{(htmlFile.size/1024).toFixed(1)} KB</p>
                  <button type="button" onClick={e=>{e.stopPropagation();setHtmlFile(null);setCustomHtml('');setPreviewHtml('');if(fileRef.current)fileRef.current.value=''}}
                    className="mt-2 label-dior text-[9px] text-red-500 underline">Quitar</button>
                </div>
              ) : (
                <div>
                  <svg className="mx-auto mb-2 text-dior-gray-400" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  <p className="font-body text-sm text-dior-black">Click para seleccionar un archivo .html</p>
                  <p className="font-body text-[11px] text-dior-gray-400 mt-1">o arrastralo aqui</p>
                </div>
              )}
            </div>
            <input ref={fileRef} type="file" accept=".html,text/html" onChange={handleHtmlFile} className="hidden"/>
            <div>
              <label className="label-dior text-[9px] text-dior-gray-400 block mb-1.5">O PEGAR HTML DIRECTAMENTE</label>
              <textarea rows={8} value={customHtml} onChange={e=>{setCustomHtml(e.target.value);setPreviewHtml(e.target.value)}} placeholder="<!DOCTYPE html><html>...</html>" className={ta + " font-mono text-[12px]"}/>
            </div>
          </section>
        )}

        {/* Template options */}
        {bodyMode === 'template' && (
          <>
            <section className="border border-dior-gray-200 bg-white p-5">
              <h3 className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em] mb-3">PLANTILLA</h3>
              <div className="space-y-2">
                {TEMPLATES.map(t=>(
                  <label key={t.id} className={`flex items-start gap-3 p-3 border cursor-pointer transition-colors ${templateId===t.id?'border-dior-black bg-dior-gray-50':'border-dior-gray-200 hover:border-dior-gray-300'}`}>
                    <input type="radio" name="template" checked={templateId===t.id} onChange={()=>setTemplateId(t.id)} className="mt-0.5 shrink-0"/>
                    <div><p className="font-body text-sm font-medium">{t.name}</p><p className="font-body text-[11px] text-dior-gray-500">{t.description}</p></div>
                  </label>
                ))}
              </div>
            </section>
            <section className="border border-dior-gray-200 bg-white p-5 space-y-4">
              <h3 className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em]">CONTENIDO</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="label-dior text-[9px] text-dior-gray-400 block mb-1.5">TEXTO EN *</label><textarea rows={6} value={bodyEn} onChange={e=>setBodyEn(e.target.value)} className={ta}/></div>
                <div><label className="label-dior text-[9px] text-dior-gray-400 block mb-1.5">TEXTO ES</label><textarea rows={6} value={bodyEs} onChange={e=>setBodyEs(e.target.value)} className={ta}/></div>
              </div>
            </section>
            {template.id !== 'minimal' && (
              <section className="border border-dior-gray-200 bg-white p-5 space-y-3">
                <h3 className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em]">IMAGENES</h3>
                {[{val:imageUrl1,set:setImageUrl1,lbl:'IMAGEN 1'},{val:imageUrl2,set:setImageUrl2,lbl:'IMAGEN 2'},...(template.id==='lookbook'?[{val:imageUrl3,set:setImageUrl3,lbl:'IMAGEN 3'}]:[])].map(({val,set,lbl})=>(
                  <div key={lbl}><label className="label-dior text-[9px] text-dior-gray-400 block mb-1">{lbl}</label><input value={val} onChange={e=>set(e.target.value)} placeholder="https://..." className={inp}/>{val&&<img src={val} alt="" className="mt-2 h-16 object-cover w-full bg-dior-gray-100" onError={e=>(e.currentTarget.style.display='none')}/>}</div>
                ))}
              </section>
            )}
            <section className="border border-dior-gray-200 bg-white p-5">
              <h3 className="label-dior text-[9px] text-dior-gray-500 tracking-[0.2em] mb-3">BOTON CTA</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="label-dior text-[9px] text-dior-gray-400 block mb-1">TEXTO</label><input value={ctaLabel} onChange={e=>setCtaLabel(e.target.value)} className={inp}/></div>
                <div><label className="label-dior text-[9px] text-dior-gray-400 block mb-1">URL</label><input value={ctaUrl} onChange={e=>setCtaUrl(e.target.value)} className={inp}/></div>
              </div>
            </section>
          </>
        )}

        {/* Send button */}
        <div className="flex items-center gap-4">
          {missingEs && (
            <div className="bg-amber-50 border border-amber-200 px-4 py-3 font-body text-[12px] text-amber-700">
              ⚠ Los campos en ES están vacíos — los destinatarios ES recibirán el contenido EN. Completá Asunto ES y Texto ES para enviar en español.
            </div>
          )}
          <button onClick={handleSend} disabled={sending || !canSend || mustFillEs}
            className={`btn-dior px-10 py-3 text-[11px] disabled:opacity-50 transition-colors ${confirmed?'bg-red-600 border-red-600':''}`}>
            {sending ? 'Enviando...' : confirmed
              ? `CONFIRMAR — ${audienceCount} ${audienceCount === 1 ? 'SUSCRIPTOR' : 'SUSCRIPTORES'}`
              : 'Enviar Newsletter'}
          </button>
          {confirmed&&<button onClick={()=>setConfirmed(false)} className="label-dior text-[10px] text-dior-gray-500 hover:text-dior-black">Cancelar</button>}
        </div>

        {result && (
          <div className={`border px-5 py-4 ${result.error?'bg-red-50 border-red-200':'bg-green-50 border-green-200'}`}>
            {result.error?<p className="font-body text-sm text-red-600">{result.error}</p>:(
              <div>
                <p className="font-body text-sm text-green-700 font-medium">{result.message??'Newsletter enviado.'}</p>
                {(result.total??0)>0&&<p className="font-body text-[12px] text-green-600">Enviados: {result.sent} / {result.total}{(result.failed??0)>0&&` | Fallidos: ${result.failed}`}</p>}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Preview */}
      <div className="xl:sticky xl:top-6">
        <div className="border border-dior-gray-200 bg-white">
          <div className="flex items-center justify-between px-4 py-3 bg-dior-gray-50 border-b border-dior-gray-200">
            <p className="label-dior text-[9px] text-dior-gray-500 tracking-[0.15em]">PREVIEW</p>
            {bodyMode==='template'?(
              <div className="flex gap-1">
                {(['en','es'] as const).map(l=>(
                  <button key={l} onClick={()=>setPrevLang(l)} className={`label-dior text-[9px] px-3 py-1 border transition-colors ${prevLang===l?'bg-dior-black text-white border-dior-black':'border-dior-gray-300 text-dior-gray-500'}`}>{l.toUpperCase()}</button>
                ))}
              </div>
            ):(htmlFile&&<span className="label-dior text-[9px] text-green-600">{htmlFile.name}</span>)}
          </div>
          <div style={{maxHeight:'80vh',overflow:'auto'}}>
            {previewHtml?(
              <iframe srcDoc={previewHtml} className="w-full border-0" style={{height:'600px'}} title="preview" sandbox="allow-same-origin"/>
            ):(
              <div className="flex items-center justify-center h-64 text-center px-6">
                <div>
                  <p className="font-display text-2xl font-light text-dior-gray-300 mb-2">{siteName.toUpperCase()}</p>
                  <p className="font-body text-sm text-dior-gray-400">{bodyMode==='html'?'Subi un .html para ver el preview.':'Completa asunto y texto.'}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
