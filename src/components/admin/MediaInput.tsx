'use client'

import { useRef, useState } from 'react'

export interface UploadResult {
  url:       string
  publicId:  string
  resourceType: 'image' | 'video' | 'raw'
}

interface Props {
  value:        string
  publicId?:    string               // current Cloudinary public_id (for tracking/deletion)
  onChange:     (result: UploadResult | null, url: string) => void
  accept?:      'image' | 'video' | 'both'
  folder?:      string
  placeholder?: string
  className?:   string
}

const ACCEPT_MAP = {
  image: 'image/*',
  video: 'video/*',
  both:  'image/*,video/*',
}

export function MediaInput({
  value, publicId, onChange,
  accept = 'image',
  folder = 'dior/products',
  placeholder = 'https://',
  className = '',
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error,     setError]     = useState('')

  const isVideo = value && (
    value.includes('/video/upload/') ||
    /\.(mp4|webm|mov|avi)(\?|$)/i.test(value)
  )

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true); setError('')
    try {
      const form = new FormData()
      form.append('file', file)
      form.append('folder', folder)
      const res  = await fetch('/api/admin/upload', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Error al subir'); return }
      onChange({ url: data.url, publicId: data.publicId, resourceType: data.resourceType }, data.url)
    } catch {
      setError('Error de red al subir el archivo')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const handleUrlChange = (url: string) => {
    // Manual URL: no publicId (not a Cloudinary asset)
    onChange(null, url)
  }

  const handleClear = () => {
    onChange(null, '')
  }

  const inp = "border border-dior-gray-300 px-2.5 py-2 font-body text-[13px] outline-none focus:border-dior-black bg-white"

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex gap-2">
        {/* URL input */}
        <input
          type="url"
          value={value}
          onChange={e => handleUrlChange(e.target.value)}
          placeholder={placeholder}
          className={`${inp} flex-1 min-w-0`}
        />

        {/* Upload button */}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          title="Subir a Cloudinary"
          className={`shrink-0 flex items-center gap-1.5 px-3 py-2 border transition-colors label-dior text-[9px] tracking-[0.1em] ${
            uploading
              ? 'border-dior-gray-200 text-dior-gray-400 cursor-not-allowed'
              : 'border-dior-gray-300 hover:border-dior-black text-dior-gray-600 hover:text-dior-black'
          }`}>
          {uploading ? (
            <svg className="animate-spin" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
            </svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
          )}
          {uploading ? 'Subiendo...' : 'Subir'}
        </button>

        {/* Clear */}
        {value && (
          <button
            type="button"
            onClick={handleClear}
            title="Limpiar"
            className="shrink-0 w-8 h-8 flex items-center justify-center border border-dior-gray-200 hover:border-red-400 text-dior-gray-400 hover:text-red-500 transition-colors">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12"/>
            </svg>
          </button>
        )}
      </div>

      {/* Hidden file input */}
      <input
        ref={fileRef}
        type="file"
        accept={ACCEPT_MAP[accept]}
        onChange={handleFile}
        className="hidden"
      />

      {/* publicId badge - shows when asset is tracked in Cloudinary */}
      {publicId && (
        <p className="font-body text-[10px] text-dior-gray-400 flex items-center gap-1">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>
          </svg>
          Cloudinary: <span className="font-mono text-[10px] text-dior-gray-500 truncate max-w-[240px]">{publicId}</span>
        </p>
      )}

      {/* Error */}
      {error && (
        <p className="font-body text-[11px] text-red-500">{error}</p>
      )}

      {/* Preview */}
      {value && !uploading && (
        <div className="mt-1">
          {isVideo ? (
            <video
              src={value}
              muted autoPlay loop playsInline
              className="h-24 object-cover bg-dior-gray-100 w-full max-w-[200px]"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt="preview"
              className="h-24 object-cover bg-dior-gray-100"
              onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
            />
          )}
        </div>
      )}
    </div>
  )
}
