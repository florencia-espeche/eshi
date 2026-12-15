'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { pick4 } from '@/i18n/pick'

export function WishlistButton({
  productId, initialInWishlist = false, initialWishlistColor = null, lang = 'en', color,
}: {
  productId: string
  color?: string
  initialInWishlist?: boolean
  initialWishlistColor?: string | null
  lang?: string
}) {
  const [inWishlist, setInWishlist] = useState(initialInWishlist)
  const [savedColor, setSavedColor] = useState<string | null>(initialWishlistColor)
  // Corazón lleno solo si el color guardado es el que se está viendo
  const filled = inWishlist && (!savedColor || !color || savedColor === color)
  // Está guardado con otro color: tocar el corazón cambia el color guardado
  const switching = inWishlist && !filled
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')
  const { data: session, status } = useSession()
  const router = useRouter()

  const showMsg = (text: string) => {
    setMsg(text)
    setTimeout(() => setMsg(''), 5000)
  }

  const handleToggle = async () => {
    setMsg('')
    if (status === 'loading') return
    if (!session?.user) {
      router.push(`/${lang}/auth/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`)
      return
    }
    const prev = inWishlist
    const prevColor = savedColor
    const useDelete = prev && !switching
    setInWishlist(useDelete ? false : true) // optimista
    if (!useDelete) setSavedColor(color ?? null)
    setLoading(true)
    try {
      const res = await fetch('/api/wishlist', {
        method: useDelete ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, color, updateColor: true }),
      })
      if (!res.ok) {
        setInWishlist(prev)
        setSavedColor(prevColor)
        const data = await res.json().catch(() => ({} as any))
        if (res.status === 401) {
          showMsg(pick4(lang, 'Tu sesión no es válida en este sitio. Cerrá sesión y volvé a ingresar.', 'Your session is not valid on this site. Sign out and sign in again.', 'Votre session n\'est pas valide sur ce site. Déconnectez-vous puis reconnectez-vous.', 'La tua sessione non è valida su questo sito. Esci e accedi di nuovo.'))
        } else {
          showMsg((pick4(lang, 'No se pudo guardar: ', 'Could not save: ', 'Enregistrement impossible : ', 'Impossibile salvare: ')) + (data?.error ?? res.status))
        }
      }
    } catch {
      setInWishlist(prev)
      setSavedColor(prevColor)
      showMsg(pick4(lang, 'Error de red. Intentá de nuevo.', 'Network error. Please try again.', 'Erreur réseau. Veuillez réessayer.', 'Errore di rete. Riprova.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative shrink-0">
      <button type="button" onClick={handleToggle} disabled={loading}
        aria-pressed={filled}
        title={filled ? (pick4(lang, 'Quitar de la lista de deseos', 'Remove from wishlist', 'Retirer de la liste de souhaits', 'Rimuovi dalla lista dei desideri')) : switching ? (pick4(lang, 'Guardar este color en la lista de deseos', 'Save this colour to your wishlist', 'Enregistrer cette couleur dans la liste de souhaits', 'Salva questo colore nella lista dei desideri')) : (pick4(lang, 'Agregar a la lista de deseos', 'Add to wishlist', 'Ajouter à la liste de souhaits', 'Aggiungi alla lista dei desideri'))}
        className={`flex h-12 w-12 items-center justify-center rounded-full border transition-all duration-200 ${
          filled
            ? 'border-[#fa3e25] text-[#fa3e25]'
            : 'border-dior-gray-300 text-dior-gray-600 hover:border-dior-black hover:text-dior-black'
        } disabled:opacity-50`}>
        <svg width="22" height="22" viewBox="0 0 24 24"
          fill={filled ? 'currentColor' : 'none'}
          stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      </button>
      {msg && (
        <p role="alert" className="absolute right-0 top-full z-40 mt-2 w-64 rounded bg-dior-black px-3 py-2 text-[12px] leading-snug text-white shadow-lg">{msg}</p>
      )}
    </div>
  )
}
