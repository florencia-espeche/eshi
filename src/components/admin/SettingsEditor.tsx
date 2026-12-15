'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface Settings {
  siteName:     string
  instagramUrl: string; facebookUrl: string; pinterestUrl: string
  youtubeUrl: string;   tiktokUrl: string
  footerCountryEn: string; footerCountryEs: string; footerCountryFr: string; footerCountryIt: string
  supportEmail: string; supportPhone: string
  whatsappNumber: string
  announcementEnabled: boolean
}

const inp = "w-full border border-dior-gray-300 px-3 py-2.5 font-body text-sm outline-none focus:border-dior-black bg-white"

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label className="label-dior text-[9px] text-dior-gray-500 tracking-[0.15em] block mb-1.5">{label}</label>
      {children}
      {hint && <p className="font-body text-[11px] text-dior-gray-400 mt-1">{hint}</p>}
    </div>
  )
}

export function SettingsEditor({ initial }: { initial: Settings }) {
  const [data, setData] = useState<Settings>(initial)
  const [saving, setSaving] = useState(false)
  const [saved,  setSaved]  = useState(false)
  const [error,  setError]  = useState('')
  const router = useRouter()

  const set = (k: keyof Settings, v: string | boolean) => { setData(p => ({ ...p, [k]: v })); setSaved(false) }

  const handleSave = async () => {
    setSaving(true); setError(''); setSaved(false)
    try {
      const res  = await fetch('/api/admin/settings', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error ?? 'Error al guardar'); return }
      setSaved(true)
      router.refresh()
    } catch { setError('Error de red al guardar') }
    finally { setSaving(false) }
  }

  return (
    <div className="max-w-2xl space-y-10">
      {error && <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 font-body">{error}</div>}

      {/* Site Identity */}
      <section>
        <h2 className="font-display text-lg font-light mb-4 border-b border-dior-gray-200 pb-3">Identidad del Sitio</h2>
        <Field label="Nombre del Sitio" hint='Se usa en el logo, titulo del navegador, emails y pie de pagina.'>
          <input value={data.siteName} onChange={e => set('siteName', e.target.value)}
            placeholder="Nombre de tu tienda" className={inp}/>
        </Field>
      </section>

      {/* Announcement bar */}
      <section>
        <h2 className="font-display text-lg font-light mb-4 border-b border-dior-gray-200 pb-3">Barra de Anuncio</h2>
        <label className="flex items-center gap-3 font-body text-sm cursor-pointer">
          <input type="checkbox" checked={data.announcementEnabled}
            onChange={e => set('announcementEnabled', e.target.checked)} className="w-4 h-4" />
          Mostrar la barra de anuncio en el sitio
        </label>
        <p className="font-body text-[12px] text-dior-gray-400 mt-2">
          Los textos de la barra se editan en Textos del Sitio → grupo "footer".
        </p>
      </section>

      {/* Social */}
      <section>
        <h2 className="font-display text-lg font-light mb-4 border-b border-dior-gray-200 pb-3">Redes Sociales</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Instagram URL"><input value={data.instagramUrl} onChange={e => set('instagramUrl', e.target.value)} placeholder="https://instagram.com/dior" className={inp}/></Field>
          <Field label="Facebook URL"><input value={data.facebookUrl}  onChange={e => set('facebookUrl',  e.target.value)} placeholder="https://facebook.com/tu-marca" className={inp}/></Field>
          <Field label="Pinterest URL"><input value={data.pinterestUrl} onChange={e => set('pinterestUrl', e.target.value)} placeholder="https://pinterest.com/dior" className={inp}/></Field>
          <Field label="YouTube URL"><input value={data.youtubeUrl}   onChange={e => set('youtubeUrl',   e.target.value)} placeholder="https://youtube.com/dior"   className={inp}/></Field>
          <Field label="TikTok URL"><input  value={data.tiktokUrl}    onChange={e => set('tiktokUrl',    e.target.value)} placeholder="https://tiktok.com/@dior"    className={inp}/></Field>
        </div>
      </section>

      {/* Footer country */}
      <section>
        <h2 className="font-display text-lg font-light mb-4 border-b border-dior-gray-200 pb-3">Pais / Idioma del Footer</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Texto EN" hint="Ej: United Kingdom - English">
            <input value={data.footerCountryEn} onChange={e => set('footerCountryEn', e.target.value)} className={inp}/>
          </Field>
          <Field label="Texto ES" hint="Ej: Argentina - Espanol">
            <input value={data.footerCountryEs} onChange={e => set('footerCountryEs', e.target.value)} className={inp}/>
          </Field>
          <Field label="Texto FR" hint="Ex : France - Français">
            <input value={data.footerCountryFr} onChange={e => set('footerCountryFr', e.target.value)} className={inp}/>
          </Field>
          <Field label="Texto IT" hint="Es: Italia - Italiano">
            <input value={data.footerCountryIt} onChange={e => set('footerCountryIt', e.target.value)} className={inp}/>
          </Field>
        </div>
      </section>

      {/* Contact */}
      <section>
        <h2 className="font-display text-lg font-light mb-4 border-b border-dior-gray-200 pb-3">Contacto</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Email de soporte"><input value={data.supportEmail} onChange={e => set('supportEmail', e.target.value)} placeholder="client.care@example.com" className={inp}/></Field>
          <Field label="Telefono de soporte"><input value={data.supportPhone} onChange={e => set('supportPhone', e.target.value)} placeholder="+54 (11) 5555-0100" className={inp}/></Field>
          <Field label="WhatsApp" hint="Formato internacional sin espacios: +5491112345678. Aparece como widget flotante en el sitio.">
            <input value={data.whatsappNumber} onChange={e => set('whatsappNumber', e.target.value)} placeholder="+5491112345678" className={inp}/>
          </Field>
        </div>
      </section>

      <div className="flex items-center gap-4 pt-4 border-t border-dior-gray-200">
        <button onClick={handleSave} disabled={saving} className="btn-dior px-10 py-3 text-[11px] disabled:opacity-50">
          {saving ? 'Guardando...' : 'Guardar Configuracion'}
        </button>
        {saved && <span className="font-body text-[12px] text-green-700">Guardado correctamente.</span>}
      </div>
    </div>
  )
}
