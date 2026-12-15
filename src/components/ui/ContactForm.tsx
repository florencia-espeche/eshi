'use client'

import { useState } from 'react'

const SUBJECTS = [
  'Order enquiry',
  'Product information',
  'Returns & exchanges',
  'Delivery',
  'Boutique services',
  'Other',
]

export function ContactForm() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' })
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const set = (k: string) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    await new Promise(r => setTimeout(r, 1000))
    setSent(true)
    setLoading(false)
  }

  if (sent) {
    return (
      <div className="py-12 text-center">
        <div className="w-12 h-12 rounded-full bg-dior-gray-100 flex items-center justify-center mx-auto mb-5">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <p className="font-display text-xl font-light text-dior-black mb-2">Message Sent</p>
        <p className="font-body text-sm text-dior-gray-500">
          Thank you for contacting us. We will respond within 48 hours.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block tracking-[0.2em]">Full Name</label>
          <input required value={form.name} onChange={set('name')} type="text"
            className="w-full border border-dior-gray-200 px-4 py-3.5 font-body text-sm outline-none focus:border-dior-black transition-colors bg-white" />
        </div>
        <div>
          <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block tracking-[0.2em]">Email Address</label>
          <input required value={form.email} onChange={set('email')} type="email"
            className="w-full border border-dior-gray-200 px-4 py-3.5 font-body text-sm outline-none focus:border-dior-black transition-colors bg-white" />
        </div>
      </div>
      <div>
        <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block tracking-[0.2em]">Subject</label>
        <select required value={form.subject} onChange={set('subject')}
          className="w-full border border-dior-gray-200 px-4 py-3.5 font-body text-sm outline-none focus:border-dior-black transition-colors bg-white">
          <option value="">Select a subject</option>
          {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div>
        <label className="label-dior text-[9px] text-dior-gray-500 mb-2 block tracking-[0.2em]">Message</label>
        <textarea required value={form.message} onChange={set('message')} rows={5}
          className="w-full border border-dior-gray-200 px-4 py-3.5 font-body text-sm outline-none focus:border-dior-black transition-colors bg-white resize-none" />
      </div>
      <button type="submit" disabled={loading} className="btn-dior px-12 py-4 text-[11px] disabled:opacity-60">
        {loading ? 'Sending...' : 'Send Message'}
      </button>
    </form>
  )
}
