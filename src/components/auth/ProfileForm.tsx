'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { pick4 } from '@/i18n/pick'

interface Props {
  user: { id: string; name: string | null; email: string; phone: string | null }
  lang?: string
}

export function ProfileForm({ user, lang = 'en' }: Props) {
  const router = useRouter()
  const [form, setForm] = useState({
    name: user.name ?? '',
    email: user.email,
    phone: user.phone ?? '',
  })
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true); setError(''); setSuccess(false)
    try {
      const res = await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) throw new Error('Failed to update')
      setSuccess(true)
      router.refresh()
    } catch {
      setError(pick4(lang, 'No se pudieron guardar los cambios. Intentá de nuevo.', 'Could not save changes. Please try again.', 'Impossible d\'enregistrer les modifications. Veuillez réessayer.', 'Impossibile salvare le modifiche. Riprova.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {success && (
        <div className="bg-green-50 border border-green-200 px-4 py-3">
          <p className="font-body text-xs text-green-700">{pick4(lang, 'Tus datos fueron actualizados.', 'Your information has been updated.', 'Vos informations ont été mises à jour.', 'I tuoi dati sono stati aggiornati.')}</p>
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 px-4 py-3">
          <p className="font-body text-xs text-red-600">{error}</p>
        </div>
      )}

      {[
        { key: 'name', label: pick4(lang, 'Nombre completo', 'Full Name', 'Nom complet', 'Nome completo'), type: 'text' },
        { key: 'email', label: pick4(lang, 'Correo electrónico', 'Email Address', 'Adresse e-mail', 'Indirizzo email'), type: 'email' },
        { key: 'phone', label: pick4(lang, 'Teléfono', 'Phone Number', 'Numéro de téléphone', 'Numero di telefono'), type: 'tel' },
      ].map(({ key, label, type }) => (
        <div key={key}>
          <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block tracking-[0.2em]">
            {label}
          </label>
          <input
            type={type}
            value={form[key as keyof typeof form]}
            onChange={set(key)}
            className="w-full border border-dior-gray-200 px-4 py-3.5 font-body text-sm text-dior-black outline-none focus:border-dior-black transition-colors bg-white"
          />
        </div>
      ))}

      <button
        type="submit"
        disabled={loading}
        className="btn-dior w-full py-4 text-[11px] disabled:opacity-60"
      >
        {loading ? pick4(lang, 'Guardando...', 'Saving...', 'Enregistrement...', 'Salvataggio...') : pick4(lang, 'Guardar cambios', 'Save Changes', 'Enregistrer les modifications', 'Salva modifiche')}
      </button>
    </form>
  )
}
