'use client'

import { useState, useRef } from 'react'
import Image from 'next/image'
import { useRouter, useParams } from 'next/navigation'
import { pick4 } from '@/i18n/pick'

interface Props {
  currentImage: string | null
  userName:     string | null
}

export function AvatarUpload({ currentImage, userName, dict }: Props & { dict?: any }) {
  const [preview,    setPreview]    = useState<string | null>(currentImage)
  const [uploading,  setUploading]  = useState(false)
  const [error,      setError]      = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const router   = useRouter()
  const _params  = useParams()
  const lang     = typeof _params?.lang === 'string' ? _params.lang : 'en'

  const initials = userName
    ? userName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'D'

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) { setError(pick4(lang, 'Seleccioná un archivo de imagen', 'Please select an image file', 'Veuillez sélectionner un fichier image', 'Seleziona un file immagine')); return }
    if (file.size > 5 * 1024 * 1024)    { setError(pick4(lang, 'El tamaño máximo es 5 MB', 'Max file size is 5MB', 'La taille maximale est de 5 Mo', 'La dimensione massima è 5 MB')); return }
    setError('')

    // Local preview immediately
    const reader = new FileReader()
    reader.onload = e => setPreview(e.target?.result as string)
    reader.readAsDataURL(file)

    // Upload
    setUploading(true)
    try {
      const form = new FormData()
      form.append('avatar', file)
      const res  = await fetch('/api/account/avatar', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) { setError(pick4(lang, 'No se pudo subir', 'Upload failed', 'Échec du téléchargement', 'Caricamento non riuscito')); return }
      setPreview(data.url)
      router.refresh()
    } catch {
      setError(pick4(lang, 'No se pudo subir. Revisá tu conexión.', 'Upload failed. Check your connection.', 'Échec du téléchargement. Vérifiez votre connexion.', 'Caricamento non riuscito. Controlla la connessione.'))
    } finally {
      setUploading(false)
    }
  }

  const handleRemove = async () => {
    if (!confirm(pick4(lang, '¿Quitar tu foto de perfil?', 'Remove your profile photo?', 'Supprimer votre photo de profil ?', 'Rimuovere la tua foto del profilo?'))) return
    setUploading(true)
    try {
      await fetch('/api/account/avatar', { method: 'DELETE' })
      setPreview(null)
      router.refresh()
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Avatar circle */}
      <div
        className="relative w-28 h-28 rounded-full overflow-hidden bg-dior-gray-100 cursor-pointer group border border-dior-gray-200"
        onClick={() => inputRef.current?.click()}>
        {preview ? (
          <Image src={preview} alt={userName ?? 'Avatar'} fill className="object-cover" sizes="112px"/>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="font-display text-3xl font-light text-dior-gray-400">{initials}</span>
          </div>
        )}
        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          {uploading ? (
            <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"/>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="label-dior text-[9px] tracking-[0.2em] text-dior-black underline underline-offset-2 hover:opacity-50 transition-opacity disabled:opacity-30">
          {preview ? dict?.changePhoto ?? pick4(lang, 'Cambiar foto', 'Change photo', 'Changer la photo', 'Cambia foto') : dict?.uploadPhoto ?? pick4(lang, 'Subir foto', 'Upload photo', 'Ajouter une photo', 'Carica foto')}
        </button>
        {preview && (
          <>
            <span className="text-dior-gray-300">|</span>
            <button
              onClick={handleRemove}
              disabled={uploading}
              className="label-dior text-[9px] tracking-[0.2em] text-dior-gray-400 hover:text-red-500 transition-colors disabled:opacity-30">
              {pick4(lang, 'Quitar', 'Remove', 'Supprimer', 'Rimuovi')}
            </button>
          </>
        )}
      </div>

      {error && <p className="font-body text-xs text-red-500">{error}</p>}

      {/* Hidden file input */}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
      />
    </div>
  )
}
