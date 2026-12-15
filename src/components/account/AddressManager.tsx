'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CountrySelect } from '@/components/ui/CountrySelect'
import { countryName } from '@/lib/countries'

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
const emptyFor = (lang: string) => ({ ...EMPTY, country: lang === 'es' ? 'AR' : 'US' })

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
          <p className="font-display text-xl font-light text-dior-gray-400 mb-3">{isEs ? 'Sin direcciones guardadas' : 'No saved addresses'}</p>
          <p className="font-body text-sm text-dior-gray-400 mb-8">{isEs ? 'Agregá una dirección para un checkout más rápido.' : 'Add a delivery address for faster checkout.'}</p>
        </div>
      )}

      {addresses.map(addr => (
        <div key={addr.id} className="bg-white p-7 flex items-start justify-between gap-6">
          <div>
            {addr.isDefault && (
              <span className="label-dior text-[8px] bg-dior-black text-white px-2 py-0.5 mb-3 inline-block tracking-[0.2em]">
                {isEs ? "Predeterminada" : "Default"}
              </span>
            )}
            <p className="font-body text-sm text-dior-black font-medium mb-1">
              {addr.firstName} {addr.lastName}
            </p>
            <address className="not-italic font-body text-sm text-dior-gray-500 leading-relaxed">
              {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}<br />
              {addr.city}, {addr.postalCode}<br />
              {countryName(addr.country, isEs ? 'es' : 'en')}
            </address>
          </div>
          <div className="flex flex-col gap-2 shrink-0 items-end">
            {!addr.isDefault && (
              <button onClick={() => handleDefault(addr.id)}
                className="label-dior text-[9px] text-dior-gray-500 hover:text-dior-black underline transition-colors">
                {isEs ? 'Predeterminar' : 'Set as default'}
              </button>
            )}
            <button onClick={() => handleDelete(addr.id)}
              className="label-dior text-[9px] text-dior-gray-400 hover:text-red-600 underline transition-colors">
              {isEs ? 'Eliminar' : 'Remove'}
            </button>
          </div>
        </div>
      ))}

      {adding ? (
        <div className="bg-white p-8">
          <p className="section-label mb-6">{isEs ? "Nueva Dirección" : "New Address"}</p>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {['firstName', 'lastName'].map(k => (
                <div key={k}>
                  <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block tracking-[0.2em]">
                    {k === 'firstName' ? isEs ? 'Nombre' : 'First Name' : isEs ? 'Apellido' : 'Last Name'}
                  </label>
                  <input required value={form[k as keyof typeof form] as string} onChange={set(k)}
                    className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors" />
                </div>
              ))}
            </div>
            {[
              { k: 'line1', label: isEs ? 'Dirección' : 'Address Line 1' },
              { k: 'line2', label: isEs ? 'Depto/Piso (opcional)' : 'Address Line 2 (optional)' },
            ].map(({ k, label }) => (
              <div key={k}>
                <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block tracking-[0.2em]">{label}</label>
                <input value={form[k as keyof typeof form] as string} onChange={set(k)}
                  required={k === 'line1'}
                  className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors" />
              </div>
            ))}
            <div className="grid grid-cols-2 gap-4">
              {[{ k: 'city', label: isEs ? 'Ciudad' : 'City' }, { k: 'postalCode', label: isEs ? 'Código Postal' : 'Postal Code' }].map(({ k, label }) => (
                <div key={k}>
                  <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block tracking-[0.2em]">{label}</label>
                  <input required value={form[k as keyof typeof form] as string} onChange={set(k)}
                    className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors" />
                </div>
              ))}
            </div>
            <div>
              <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block tracking-[0.2em]">{isEs ? 'País' : 'Country'}</label>
              <CountrySelect value={form.country} onChange={set('country')} lang={isEs ? 'es' : 'en'}
                className="w-full border border-dior-gray-200 px-4 py-3 font-body text-sm outline-none focus:border-dior-black transition-colors bg-white" />
            </div>
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={loading} className="btn-dior px-10 py-3.5 text-[11px] disabled:opacity-60">
                {loading ? isEs ? 'Guardando...' : 'Saving...' : isEs ? 'Guardar Dirección' : 'Save Address'}
              </button>
              <button type="button" onClick={() => { setAdding(false); setForm(emptyFor(lang)) }}
                className="btn-dior-outline px-10 py-3.5 text-[11px]">
                {isEs ? "Cancelar" : "Cancel"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <button onClick={() => setAdding(true)} className="btn-dior-outline w-full py-4 text-[11px]">
          {isEs ? "+ Agregar Dirección" : "+ Add New Address"}
        </button>
      )}
    </div>
  )
}
