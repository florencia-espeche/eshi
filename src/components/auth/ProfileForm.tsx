'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  user: { id: string; name: string | null; email: string; phone: string | null }
}

export function ProfileForm({ user }: Props) {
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
      setError('Could not save changes. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {success && (
        <div className="bg-green-50 border border-green-200 px-4 py-3">
          <p className="font-body text-xs text-green-700">Your information has been updated.</p>
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 px-4 py-3">
          <p className="font-body text-xs text-red-600">{error}</p>
        </div>
      )}

      {[
        { key: 'name', label: 'Full Name', type: 'text' },
        { key: 'email', label: 'Email Address', type: 'email' },
        { key: 'phone', label: 'Phone Number', type: 'tel' },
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
        {loading ? 'Saving...' : 'Save Changes'}
      </button>
    </form>
  )
}
