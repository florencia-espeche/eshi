'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { StarRating, StarPicker } from './StarRating'

interface Review {
  id: string; rating: number; title: string | null; body: string
  verified: boolean; createdAt: string
  user: { name: string | null } | null
}
interface Dist { stars: number; count: number }

const inp = "w-full border border-dior-gray-300 px-3 py-2.5 font-body text-sm outline-none focus:border-dior-black bg-white"

export function ProductReviews({ productId, lang }: { productId: string; lang: string }) {
  const { data: session } = useSession()
  const isEs = lang === 'es'

  const [reviews,  setReviews]  = useState<Review[]>([])
  const [avg,      setAvg]      = useState(0)
  const [total,    setTotal]    = useState(0)
  const [dist,     setDist]     = useState<Dist[]>([])
  const [loading,  setLoading]  = useState(true)
  const [showForm, setShowForm] = useState(false)

  // Form state - kept for compatibility but not shown (form is in /account/reviews)
  const [rating,   setRating]   = useState(0)
  const [title,    setTitle]    = useState('')
  const [body,     setBody]     = useState('')
  const [sending,  setSending]  = useState(false)
  const [sent,     setSent]     = useState(false)
  const [error,    setError]    = useState('')

  useEffect(() => {
    fetch(`/api/reviews?productId=${productId}`)
      .then(r => r.json())
      .then(d => { setReviews(d.reviews); setAvg(d.avg); setTotal(d.total); setDist(d.dist) })
      .finally(() => setLoading(false))
  }, [productId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rating) { setError(isEs ? 'Selecciona una puntuacion' : 'Please select a rating'); return }
    if (!body.trim()) { setError(isEs ? 'Escribe tu resena' : 'Please write your review'); return }
    setSending(true); setError('')
    try {
      const res  = await fetch('/api/reviews', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, rating, title, body }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error); return }
      setSent(true); setShowForm(false)
    } catch { setError(isEs ? 'Error de red' : 'Network error') }
    finally { setSending(false) }
  }

  const maxCount = Math.max(...dist.map(d => d.count), 1)

  return (
    <section className="border-t border-dior-gray-200 py-16 px-6 md:px-10 lg:px-16 max-w-screen-xl mx-auto">

      {/* Header */}
      <div className="flex items-start justify-between mb-12 flex-wrap gap-4">
        <div>
          <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">
            {isEs ? 'OPINIONES DE CLIENTES' : 'CLIENT REVIEWS'}
          </p>
          <h2 className="font-display text-3xl font-light">
            {isEs ? 'Reseñas' : 'Reviews'}
          </h2>
        </div>
        {session && (
          <Link href={`/${lang}/account/reviews`}
            className="btn-dior px-8 py-3 text-[11px] shrink-0">
            {isEs ? 'Escribir Reseña' : 'Write a Review'}
          </Link>
        )}
        {!session && (
          <Link href={`/${lang}/auth/login`}
            className="border border-dior-gray-300 px-8 py-3 label-dior text-[11px] hover:border-dior-black transition-colors shrink-0">
            {isEs ? 'Iniciar sesión para opinar' : 'Sign in to review'}
          </Link>
        )}
      </div>

      {/* Summary */}
      {total > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-14 max-w-2xl">
          {/* Average */}
          <div className="text-center md:text-left">
            <p className="font-display text-7xl font-light leading-none mb-2">{avg.toFixed(1)}</p>
            <StarRating rating={avg} size="lg" />
            <p className="font-body text-sm text-dior-gray-500 mt-2">
              {total} {isEs ? 'reseñas' : 'reviews'}
            </p>
          </div>
          {/* Distribution */}
          <div className="space-y-2">
            {dist.map(d => (
              <div key={d.stars} className="flex items-center gap-3">
                <span className="font-body text-[12px] text-dior-gray-500 w-3 shrink-0">{d.stars}</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="#000" stroke="#000" strokeWidth="1.5">
                  <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/>
                </svg>
                <div className="flex-1 h-1 bg-dior-gray-100">
                  <div className="h-full bg-dior-black transition-all duration-500"
                    style={{ width: `${(d.count / maxCount) * 100}%` }}/>
                </div>
                <span className="font-body text-[12px] text-dior-gray-400 w-6 text-right">{d.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Review form */}
      {showForm && (
        <div className="border border-dior-gray-200 bg-white p-8 mb-12 max-w-2xl">
          <h3 className="font-display text-xl font-light mb-6">
            {isEs ? 'Tu Opinión' : 'Your Review'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && <p className="font-body text-sm text-red-500">{error}</p>}
            <div>
              <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] block mb-2">
                {isEs ? 'PUNTUACION *' : 'RATING *'}
              </label>
              <StarPicker value={rating} onChange={setRating}/>
            </div>
            <div>
              <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] block mb-2">
                {isEs ? 'TITULO' : 'TITLE'}
              </label>
              <input value={title} onChange={e => setTitle(e.target.value)}
                placeholder={isEs ? 'Resume tu experiencia' : 'Summarize your experience'} className={inp}/>
            </div>
            <div>
              <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] block mb-2">
                {isEs ? 'COMENTARIO *' : 'COMMENT *'}
              </label>
              <textarea rows={5} value={body} onChange={e => setBody(e.target.value)}
                placeholder={isEs ? 'Comparte tu experiencia con este producto...' : 'Share your experience with this product...'}
                className={inp + ' resize-none'}/>
            </div>
            <div className="flex gap-4">
              <button type="submit" disabled={sending} className="btn-dior px-8 py-3 text-[11px] disabled:opacity-50">
                {sending ? '...' : (isEs ? 'Enviar Reseña' : 'Submit Review')}
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                className="font-body text-sm text-dior-gray-400 hover:text-dior-black transition-colors">
                {isEs ? 'Cancelar' : 'Cancel'}
              </button>
            </div>
            <p className="font-body text-[11px] text-dior-gray-400">
              {isEs ? 'Tu reseña será visible tras aprobación.' : 'Your review will appear after moderation.'}
            </p>
          </form>
        </div>
      )}

      {/* Sent confirmation */}
      {sent && (
        <div className="border border-green-200 bg-green-50 px-6 py-4 mb-12 max-w-2xl">
          <p className="font-body text-sm text-green-700">
            {isEs ? '¡Gracias! Tu reseña está pendiente de aprobación.' : 'Thank you! Your review is pending approval.'}
          </p>
        </div>
      )}

      {/* Reviews list */}
      {loading ? (
        <div className="space-y-6">
          {[1,2].map(i => <div key={i} className="h-32 bg-dior-gray-50 animate-pulse"/>)}
        </div>
      ) : total === 0 ? (
        <div className="text-center py-16">
          <p className="font-display text-2xl font-light text-dior-gray-300 mb-3">
            {isEs ? 'Sin reseñas todavía' : 'No reviews yet'}
          </p>
          <p className="font-body text-sm text-dior-gray-400">
            {isEs ? 'Sé el primero en compartir tu experiencia.' : 'Be the first to share your experience.'}
          </p>
        </div>
      ) : (
        <div className="space-y-0 divide-y divide-dior-gray-100 max-w-3xl">
          {reviews.map(r => (
            <article key={r.id} className="py-10">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <StarRating rating={r.rating} size="sm"/>
                  {r.title && (
                    <h4 className="font-display text-lg font-light mt-2">{r.title}</h4>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <p className="font-body text-[12px] text-dior-gray-500">
                    {r.user?.name ?? (isEs ? 'Cliente' : 'Client')}
                  </p>
                  <p className="font-body text-[11px] text-dior-gray-400">
                    {new Date(r.createdAt).toLocaleDateString(lang === 'es' ? 'es-AR' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                  {r.verified && (
                    <span className="label-dior text-[8px] text-green-700 bg-green-50 px-2 py-0.5 mt-1 inline-block">
                      {isEs ? 'Compra verificada' : 'Verified purchase'}
                    </span>
                  )}
                </div>
              </div>
              <p className="font-body text-[14px] text-dior-gray-600 leading-relaxed">{r.body}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
