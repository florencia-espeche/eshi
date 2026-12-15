'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { StarRating, StarPicker } from '@/components/product/StarRating'
import { pick4 } from '@/i18n/pick'

interface Product {
  id: string; name: string; slug: string; image: string | null
  reviewed: boolean; review: any
}

const inp = "w-full border border-dior-gray-300 px-3 py-2.5 font-body text-sm outline-none focus:border-dior-black bg-white transition-colors"

export function AccountReviews({ products, lang }: { products: Product[]; lang: string }) {
  const isEs = lang === 'es'
  const [activeId, setActiveId] = useState<string | null>(null)
  const [reviews,  setReviews]  = useState<Record<string, any>>(
    Object.fromEntries(products.filter(p => p.review).map(p => [p.id, p.review]))
  )
  const [forms, setForms] = useState<Record<string, { rating: number; title: string; body: string }>>({})
  const [sending, setSending] = useState<string | null>(null)
  const [sent,    setSent]    = useState<Set<string>>(new Set())
  const [errors,  setErrors]  = useState<Record<string, string>>({})

  const getForm = (id: string) => forms[id] ?? { rating: 0, title: '', body: '' }
  const setForm = (id: string, field: string, value: any) =>
    setForms(prev => ({ ...prev, [id]: { ...getForm(id), [field]: value } }))

  const submit = async (productId: string) => {
    const form = getForm(productId)
    if (!form.rating) { setErrors(e => ({ ...e, [productId]: pick4(lang, 'Selecciona una puntuación', 'Please select a rating', 'Veuillez sélectionner une note', 'Seleziona una valutazione') })); return }
    if (!form.body.trim()) { setErrors(e => ({ ...e, [productId]: pick4(lang, 'Escribe tu reseña', 'Please write your review', 'Veuillez écrire votre avis', 'Scrivi la tua recensione') })); return }

    setSending(productId); setErrors(e => ({ ...e, [productId]: '' }))
    try {
      const res  = await fetch('/api/reviews', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, ...form }),
      })
      const data = await res.json()
      if (!res.ok) { setErrors(e => ({ ...e, [productId]: res.status === 401 ? pick4(lang, 'Iniciá sesión para escribir una reseña.', 'Please sign in to write a review.', 'Connectez-vous pour écrire un avis.', 'Accedi per scrivere una recensione.')
        : res.status === 403 ? pick4(lang, 'Solo los compradores verificados pueden reseñar este producto.', 'Only verified buyers can review this product.', 'Seuls les acheteurs vérifiés peuvent évaluer ce produit.', 'Solo gli acquirenti verificati possono recensire questo prodotto.')
        : res.status === 409 ? pick4(lang, 'Ya reseñaste este producto.', 'You have already reviewed this product.', 'Vous avez déjà évalué ce produit.', 'Hai già recensito questo prodotto.')
        : pick4(lang, 'No se pudo enviar la reseña.', 'Could not submit your review.', 'Impossible d\'envoyer votre avis.', 'Impossibile inviare la recensione.') })); return }
      setSent(prev => new Set([...prev, productId]))
      setActiveId(null)
    } catch { setErrors(e => ({ ...e, [productId]: pick4(lang, 'Error de red', 'Network error', 'Erreur réseau', 'Errore di rete') })) }
    finally { setSending(null) }
  }

  const pendingProducts  = products.filter(p => !p.reviewed && !sent.has(p.id))
  const reviewedProducts = products.filter(p => p.reviewed || sent.has(p.id))

  return (
    <div className="space-y-12">

      {/* Products to review */}
      {pendingProducts.length > 0 && (
        <section>
          <h2 className="font-display text-xl font-light mb-6 pb-3 border-b border-dior-gray-200">
            {pick4(lang, 'Productos para reseñar', 'Products to Review', 'Produits à évaluer', 'Prodotti da recensire')}
            <span className="font-body text-[13px] text-dior-gray-400 ml-3">({pendingProducts.length})</span>
          </h2>
          <div className="space-y-4">
            {pendingProducts.map(p => (
              <div key={p.id} className="border border-dior-gray-200 bg-white">
                {/* Product row */}
                <div className="flex items-start gap-4 p-4 sm:p-5">
                  <div className="relative w-14 h-18 sm:w-16 sm:h-20 bg-dior-cream shrink-0 overflow-hidden" style={{ minWidth: '56px', height: '72px' }}>
                    {p.image
                      ? <Image src={p.image} alt={p.name} fill className="object-cover" sizes="64px"/>
                      : <div className="w-full h-full bg-dior-gray-100"/>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link href={`/${lang}/product/${p.slug}`}
                      className="font-display text-sm sm:text-base font-light text-dior-black hover:text-dior-gray-500 transition-colors line-clamp-2 block mb-1">
                      {p.name}
                    </Link>
                    <p className="font-body text-[11px] text-green-700 flex items-center gap-1 mb-3">
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 6 9 17l-5-5"/></svg>
                      {pick4(lang, 'Compra verificada', 'Verified purchase', 'Achat vérifié', 'Acquisto verificato')}
                    </p>
                    <button
                      onClick={() => setActiveId(activeId === p.id ? null : p.id)}
                      className={`label-dior text-[10px] px-4 py-2 border transition-colors ${
                        activeId === p.id
                          ? 'bg-dior-black text-white border-dior-black'
                          : 'border-dior-gray-300 hover:border-dior-black'
                      }`}>
                      {activeId === p.id
                        ? (pick4(lang, 'Cancelar', 'Cancel', 'Annuler', 'Annulla'))
                        : (pick4(lang, 'Escribir Reseña', 'Write Review', 'Écrire un avis', 'Scrivi una recensione'))}
                    </button>
                  </div>
                </div>

                {/* Review form - collapsible */}
                {activeId === p.id && (
                  <div className="border-t border-dior-gray-100 px-5 pb-6 pt-5 bg-dior-gray-50">
                    <div className="space-y-4 max-w-xl">
                      {errors[p.id] && <p className="font-body text-sm text-red-500">{errors[p.id]}</p>}

                      <div>
                        <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] block mb-2">
                          {pick4(lang, 'PUNTUACIÓN *', 'RATING *', 'NOTE *', 'VALUTAZIONE *')}
                        </label>
                        <StarPicker value={getForm(p.id).rating} onChange={v => setForm(p.id, 'rating', v)}/>
                      </div>

                      <div>
                        <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] block mb-2">
                          {pick4(lang, 'TÍTULO', 'TITLE', 'TITRE', 'TITOLO')}
                        </label>
                        <input value={getForm(p.id).title} onChange={e => setForm(p.id, 'title', e.target.value)}
                          placeholder={pick4(lang, 'Resume tu experiencia', 'Summarize your experience', 'Résumez votre expérience', 'Riassumi la tua esperienza')}
                          className={inp}/>
                      </div>

                      <div>
                        <label className="label-dior text-[9px] text-dior-gray-400 tracking-[0.15em] block mb-2">
                          {pick4(lang, 'RESEÑA *', 'REVIEW *', 'AVIS *', 'RECENSIONE *')}
                        </label>
                        <textarea rows={4} value={getForm(p.id).body} onChange={e => setForm(p.id, 'body', e.target.value)}
                          placeholder={pick4(lang, 'Comparte tu experiencia con este producto...', 'Share your experience with this product...', 'Partagez votre expérience avec ce produit...', 'Condividi la tua esperienza con questo prodotto...')}
                          className={inp + ' resize-none'}/>
                      </div>

                      <div className="flex items-center gap-4">
                        <button onClick={() => submit(p.id)} disabled={sending === p.id}
                          className="btn-dior px-8 py-2.5 text-[11px] disabled:opacity-50">
                          {sending === p.id ? '...' : (pick4(lang, 'Enviar Reseña', 'Submit Review', 'Envoyer l\'avis', 'Invia la recensione'))}
                        </button>
                        <p className="font-body text-[11px] text-dior-gray-400">
                          {pick4(lang, 'Visible tras aprobación.', 'Visible after approval.', 'Visible après validation.', 'Visibile dopo l\'approvazione.')}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sent confirmations */}
      {[...sent].map(id => {
        const p = products.find(x => x.id === id)
        if (!p) return null
        return (
          <div key={`sent-${id}`} className="border border-green-200 bg-green-50 p-4 flex items-center gap-3">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2"><path d="M20 6 9 17l-5-5"/></svg>
            <p className="font-body text-sm text-green-700">
              {pick4(lang, `Reseña de "${p.name}" enviada — pendiente de aprobación.`, `Review for "${p.name}" submitted — pending approval.`, `Avis sur « ${p.name} » envoyé — en attente de validation.`, `Recensione di "${p.name}" inviata — in attesa di approvazione.`)}
            </p>
          </div>
        )
      })}

      {/* Already reviewed */}
      {reviewedProducts.filter(p => !sent.has(p.id)).length > 0 && (
        <section>
          <h2 className="font-display text-xl font-light mb-6 pb-3 border-b border-dior-gray-200">
            {pick4(lang, 'Reseñas publicadas', 'Published Reviews', 'Avis publiés', 'Recensioni pubblicate')}
          </h2>
          <div className="space-y-4">
            {reviewedProducts.filter(p => !sent.has(p.id)).map(p => (
              <div key={p.id} className="border border-dior-gray-200 bg-white p-4 sm:p-5">
                <div className="flex items-start gap-4">
                  <div className="relative bg-dior-cream shrink-0 overflow-hidden" style={{ minWidth: '56px', width: '56px', height: '72px' }}>
                    {p.image
                      ? <Image src={p.image} alt={p.name} fill className="object-cover" sizes="56px"/>
                      : <div className="w-full h-full bg-dior-gray-100"/>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link href={`/${lang}/product/${p.slug}`}
                      className="font-display text-sm sm:text-base font-light text-dior-black hover:text-dior-gray-500 transition-colors line-clamp-2 block mb-2">
                      {p.name}
                    </Link>
                    {p.review && (
                      <div className="space-y-1">
                        <StarRating rating={p.review.rating} size="sm"/>
                        {p.review.title && <p className="font-body text-sm font-medium text-dior-black">{p.review.title}</p>}
                        <p className="font-body text-[12px] text-dior-gray-600 leading-relaxed line-clamp-3">{p.review.body}</p>
                        <span className={`label-dior text-[8px] px-2 py-0.5 inline-block mt-1 ${p.review.approved ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                          {p.review.approved
                            ? (pick4(lang, 'Publicada', 'Published', 'Publié', 'Pubblicata'))
                            : (pick4(lang, 'Pendiente de aprobación', 'Pending approval', 'En attente de validation', 'In attesa di approvazione'))}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Empty */}
      {pendingProducts.length === 0 && reviewedProducts.filter(p => !sent.has(p.id)).length === 0 && sent.size === 0 && (
        <div className="text-center py-12">
          <p className="font-body text-sm text-dior-gray-400">
            {pick4(lang, 'Ya reseñaste todos tus productos.', 'You have reviewed all your products.', 'Vous avez déjà évalué tous vos produits.', 'Hai già recensito tutti i tuoi prodotti.')}
          </p>
        </div>
      )}
    </div>
  )
}
