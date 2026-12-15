'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { StarRating, StarPicker } from './StarRating'
import { pick4 } from '@/i18n/pick'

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
    if (!rating) { setError(pick4(lang, 'Selecciona una puntuacion', 'Please select a rating', 'Veuillez sélectionner une note', 'Seleziona una valutazione')); return }
    if (!body.trim()) { setError(pick4(lang, 'Escribe tu resena', 'Please write your review', 'Veuillez écrire votre avis', 'Scrivi la tua recensione')); return }
    setSending(true); setError('')
    try {
      const res  = await fetch('/api/reviews', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, rating, title, body }),
      })
      const data = await res.json()
      if (!res.ok) { setError(res.status === 401 ? pick4(lang, 'Iniciá sesión para escribir una reseña.', 'Please sign in to write a review.', 'Connectez-vous pour écrire un avis.', 'Accedi per scrivere una recensione.')
        : res.status === 403 ? pick4(lang, 'Solo los compradores verificados pueden reseñar este producto.', 'Only verified buyers can review this product.', 'Seuls les acheteurs vérifiés peuvent évaluer ce produit.', 'Solo gli acquirenti verificati possono recensire questo prodotto.')
        : res.status === 409 ? pick4(lang, 'Ya reseñaste este producto.', 'You have already reviewed this product.', 'Vous avez déjà évalué ce produit.', 'Hai già recensito questo prodotto.')
        : pick4(lang, 'No se pudo enviar la reseña.', 'Could not submit your review.', 'Impossible d\'envoyer votre avis.', 'Impossibile inviare la recensione.')); return }
      setSent(true); setShowForm(false)
    } catch { setError(pick4(lang, 'Error de red', 'Network error', 'Erreur réseau', 'Errore di rete')) }
    finally { setSending(false) }
  }

  const maxCount = Math.max(...dist.map(d => d.count), 1)

  return (
    <section className="border-t border-dior-gray-200 py-16 px-6 md:px-10 lg:px-16 max-w-screen-xl mx-auto">

      {/* Header */}
      <div className="flex items-start justify-between mb-12 flex-wrap gap-4">
        <div>
          <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.3em] mb-2">
            {pick4(lang, 'OPINIONES DE CLIENTES', 'CLIENT REVIEWS', 'AVIS DES CLIENTS', 'RECENSIONI DEI CLIENTI')}
          </p>
          <h2 className="font-display text-3xl font-light">
            {pick4(lang, 'Reseñas', 'Reviews', 'Avis', 'Recensioni')}
          </h2>
        </div>
        {session && (
          <Link href={`/${lang}/account/reviews`}
            className="btn-dior px-8 py-3 text-[11px] shrink-0">
            {pick4(lang, 'Escribir Reseña', 'Write a Review', 'Écrire un avis', 'Scrivi una recensione')}
          </Link>
        )}
        {!session && (
          <Link href={`/${lang}/auth/login`}
            className="border border-dior-gray-300 px-8 py-3 label-dior text-[11px] hover:border-dior-black transition-colors shrink-0">
            {pick4(lang, 'Iniciar sesión para opinar', 'Sign in to review', 'Connectez-vous pour donner votre avis', 'Accedi per recensire')}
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
              {total} {pick4(lang, 'reseñas', 'reviews', 'avis', 'recensioni')}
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
            {pick4(lang, 'Tu Opinión', 'Your Review', 'Votre avis', 'La tua recensione')}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && <p className="font-body text-sm text-red-500">{error}</p>}
            <div>
              <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] block mb-2">
                {pick4(lang, 'PUNTUACION *', 'RATING *', 'NOTE *', 'VALUTAZIONE *')}
              </label>
              <StarPicker value={rating} onChange={setRating}/>
            </div>
            <div>
              <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] block mb-2">
                {pick4(lang, 'TITULO', 'TITLE', 'TITRE', 'TITOLO')}
              </label>
              <input value={title} onChange={e => setTitle(e.target.value)}
                placeholder={pick4(lang, 'Resume tu experiencia', 'Summarize your experience', 'Résumez votre expérience', 'Riassumi la tua esperienza')} className={inp}/>
            </div>
            <div>
              <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] block mb-2">
                {pick4(lang, 'COMENTARIO *', 'COMMENT *', 'COMMENTAIRE *', 'COMMENTO *')}
              </label>
              <textarea rows={5} value={body} onChange={e => setBody(e.target.value)}
                placeholder={pick4(lang, 'Comparte tu experiencia con este producto...', 'Share your experience with this product...', 'Partagez votre expérience avec ce produit...', 'Condividi la tua esperienza con questo prodotto...')}
                className={inp + ' resize-none'}/>
            </div>
            <div className="flex gap-4">
              <button type="submit" disabled={sending} className="btn-dior px-8 py-3 text-[11px] disabled:opacity-50">
                {sending ? '...' : (pick4(lang, 'Enviar Reseña', 'Submit Review', 'Envoyer l\'avis', 'Invia la recensione'))}
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                className="font-body text-sm text-dior-gray-400 hover:text-dior-black transition-colors">
                {pick4(lang, 'Cancelar', 'Cancel', 'Annuler', 'Annulla')}
              </button>
            </div>
            <p className="font-body text-[11px] text-dior-gray-400">
              {pick4(lang, 'Tu reseña será visible tras aprobación.', 'Your review will appear after moderation.', 'Votre avis sera visible après modération.', 'La tua recensione sarà visibile dopo la moderazione.')}
            </p>
          </form>
        </div>
      )}

      {/* Sent confirmation */}
      {sent && (
        <div className="border border-green-200 bg-green-50 px-6 py-4 mb-12 max-w-2xl">
          <p className="font-body text-sm text-green-700">
            {pick4(lang, '¡Gracias! Tu reseña está pendiente de aprobación.', 'Thank you! Your review is pending approval.', 'Merci ! Votre avis est en attente de validation.', 'Grazie! La tua recensione è in attesa di approvazione.')}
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
            {pick4(lang, 'Sin reseñas todavía', 'No reviews yet', 'Aucun avis pour le moment', 'Ancora nessuna recensione')}
          </p>
          <p className="font-body text-sm text-dior-gray-400">
            {pick4(lang, 'Sé el primero en compartir tu experiencia.', 'Be the first to share your experience.', 'Soyez le premier à partager votre expérience.', 'Sii il primo a condividere la tua esperienza.')}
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
                    {r.user?.name ?? (pick4(lang, 'Cliente', 'Client', 'Client', 'Cliente'))}
                  </p>
                  <p className="font-body text-[11px] text-dior-gray-400">
                    {new Date(r.createdAt).toLocaleDateString(pick4(lang, 'es-AR', 'en-US', 'fr-FR', 'it-IT'), { year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                  {r.verified && (
                    <span className="label-dior text-[8px] text-green-700 bg-green-50 px-2 py-0.5 mt-1 inline-block">
                      {pick4(lang, 'Compra verificada', 'Verified purchase', 'Achat vérifié', 'Acquisto verificato')}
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
