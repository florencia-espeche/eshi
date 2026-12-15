'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CountrySelect } from '@/components/ui/CountrySelect'
import { countryName } from '@/lib/countries'
import { pick4 } from '@/i18n/pick'

interface Address {
  id: string
  firstName: string
  lastName: string
  line1: string
  line2: string | null
  city: string
  state: string
  postalCode: string
  country: string
  isDefault: boolean
}

const EMPTY = { firstName: '', lastName: '', line1: '', line2: '', city: '', state: '', postalCode: '', country: 'GB', isDefault: false }

// País por defecto de una dirección nueva: Argentina en español, Estados Unidos en inglés (se puede cambiar)
const emptyFor = (lang: string) => ({ ...EMPTY, country: pick4(lang, 'AR', 'US', 'FR', 'IT') })

export function AddressManager({ addresses, lang = 'en' }: { addresses: Address[]; lang?: string }) {
  const isEs = lang === 'es'
  const router = useRouter()
  const [adding, setAdding] = useState(false)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState(emptyFor(lang))

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await fetch('/api/account/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      setAdding(false)
      setForm(emptyFor(lang))
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    await fetch(`/api/account/addresses/${id}`, { method: 'DELETE' })
    router.refresh()
  }

  const handleDefault = async (id: string) => {
    await fetch(`/api/account/addresses/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isDefault: true }),
    })
    router.refresh()
  }

  return (
    <div className="space-y-4">
      {addresses.length === 0 && !adding && (
        <div className="bg-white p-10 text-center">
          <p className="font-display text-xl font-light text-dior-gray-400 mb-3">{pick4(lang, 'Sin direcciones guardadas', 'No saved addresses', 'Aucune adresse enregistrée', 'Nessun indirizzo salvato')}</p>
          <p className="font-body text-sm text-dior-gray-400 mb-8">{pick4(lang, 'Agregá una dirección para un checkout más rápido.', 'Add a delivery address for faster checkout.', 'Ajoutez une adresse pour un paiement plus rapide.', 'Aggiungi un indirizzo per un checkout più veloce.')}</p>
        </div>
      )}

      {addresses.map(addr => (
        <div key={addr.id} className="bg-white p-7 flex items-start justify-between gap-6">
          <div>
            {addr.isDefault && (
              <span className="label-dior text-[8px] bg-dior-black text-white px-2 py-0.5 mb-3 inline-block tracking-[0.2em]">
                {pick4(lang, "Predeterminada", "Default", 'Par défaut', 'Predefinito')}
              </span>
            )}
            <p className="font-body text-sm text-dior-black font-medium mb-1">
              {addr.firstName} {addr.lastName}
            </p>
            <address className="not-italic font-body text-sm text-dior-gray-500 leading-relaxed">
              {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}<br />
              {addr.city}, {addr.postalCode}<br />
              {countryName(addr.country, lang)}
            </address>
          </div>
          <div className="flex flex-col gap-2 shrink-0 items-end">
            {!addr.isDefault && (
              <button onClick={() => handleDefault(addr.id)}
                className="label-dior text-[9px] text-dior-gray-500 hover:text-dior-black underline transition-colors">
                {pick4(lang, 'Predeterminar', 'Set as default', 'Définir par défaut', 'Imposta come predefinito')}
              </button>
            )}
            <button onClick={() => handleDelete(addr.id)}
              className="label-dior text-[9px] text-dior-gray-400 hover:text-red-600 underline transition-colors">
              {pick4(lang, 'Eliminar', 'Remove', 'Supprimer', 'Rimuovi')}
            </button>
          </div>
        </div>
      ))}

      {adding ? (
        <div className="bg-white p-8">
          <p className="section-label mb-6">{pick4(lang, "Nueva Dirección", "New Address", 'Nouvelle adresse', 'Nuovo indirizzo')}</p>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {['firstName', 'lastName'].map(k => (
                <div key={k}>
                  <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block tracking-[0.2em]">
                    {k === 'firstName' ? pick4(lang, 'Nombre', 'First Name', 'Prénom', 'Nome') : pick4(lang, 'Apellido', 'Last Name', 'Nom', 'Cognome')}
                  </label>
                  <input required value={form[k as keyof typeof form] as string} onChange={set(k)}
                    className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors" />
                </div>
              ))}
            </div>
            {[
              { k: 'line1', label: pick4(lang, 'Dirección', 'Address Line 1', 'Adresse', 'Indirizzo') },
              { k: 'line2', label: pick4(lang, 'Depto/Piso (opcional)', 'Address Line 2 (optional)', 'Appartement/Étage (facultatif)', 'Interno/Piano (facoltativo)') },
            ].map(({ k, label }) => (
              <div key={k}>
                <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block tracking-[0.2em]">{label}</label>
                <input value={form[k as keyof typeof form] as string} onChange={set(k)}
                  required={k === 'line1'}
                  className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors" />
              </div>
            ))}
            <div className="grid grid-cols-2 gap-4">
              {[{ k: 'city', label: pick4(lang, 'Ciudad', 'City', 'Ville', 'Città') }, { k: 'postalCode', label: pick4(lang, 'Código Postal', 'Postal Code', 'Code postal', 'CAP') }].map(({ k, label }) => (
                <div key={k}>
                  <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block tracking-[0.2em]">{label}</label>
                  <input required value={form[k as keyof typeof form] as string} onChange={set(k)}
                    className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors" />
                </div>
              ))}
            </div>
            <div>
              <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block tracking-[0.2em]">{pick4(lang, 'País', 'Country', 'Pays', 'Paese')}</label>
              <CountrySelect value={form.country} onChange={set('country')} lang={lang}
                className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors bg-white" />
            </div>
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={loading} className="btn-dior px-10 py-3.5 text-[11px] disabled:opacity-60">
                {loading ? pick4(lang, 'Guardando...', 'Saving...', 'Enregistrement...', 'Salvataggio...') : pick4(lang, 'Guardar Dirección', 'Save Address', 'Enregistrer l\'adresse', 'Salva indirizzo')}
              </button>
              <button type="button" onClick={() => { setAdding(false); setForm(emptyFor(lang)) }}
                className="btn-dior-outline px-10 py-3.5 text-[11px]">
                {pick4(lang, "Cancelar", "Cancel", 'Annuler', 'Annulla')}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <button onClick={() => setAdding(true)} className="btn-dior-outline w-full py-4 text-[11px]">
          {pick4(lang, "+ Agregar Dirección", "+ Add New Address", '+ Ajouter une adresse', '+ Aggiungi un indirizzo')}
        </button>
      )}
    </div>
  )
}
