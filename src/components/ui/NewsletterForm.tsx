'use client'

import { useState } from 'react'

export function NewsletterForm() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return
    setLoading(true)
    await new Promise(r => setTimeout(r, 800))
    setSubmitted(true)
    setLoading(false)
  }

  if (submitted) {
    return (
      <div className="text-center py-2 animate-fade-in">
        <p className="font-display text-xl font-light text-white mb-2">
          Thank you for subscribing.
        </p>
        <p className="font-body text-[12px] text-white/50 tracking-wide">
          You will receive our latest news and exclusive offers.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-0 max-w-md mx-auto">
      <input
        type="email"
        required
        value={email}
        onChange={e => setEmail(e.target.value)}
        placeholder="Your email address"
        className="newsletter-form flex-1 bg-transparent border border-white/30 text-white font-body text-sm px-5 py-4 outline-none focus:border-white/70 placeholder-white/30 transition-colors"
      />
      <button
        type="submit"
        disabled={loading}
        className="bg-white text-dior-black font-body text-[10px] tracking-[0.22em] uppercase px-8 py-4 hover:bg-dior-gray-200 transition-colors shrink-0 disabled:opacity-60"
      >
        {loading ? '...' : 'Subscribe'}
      </button>
    </form>
  )
}
