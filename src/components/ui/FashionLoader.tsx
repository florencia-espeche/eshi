import { getSiteName } from '@/lib/site-name'

/**
 * Full-screen loading state, styled to match the boutique aesthetic:
 * cream backdrop, wide-tracked display type, and a slow hairline sweep
 * instead of a spinner — closer to a couture house than a web app.
 */
export async function FashionLoader() {
  const siteName = await getSiteName()

  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-dior-cream">
      {/* Wordmark */}
      <p
        className="font-display font-light text-dior-black select-none"
        style={{
          fontSize: 'clamp(22px, 5vw, 34px)',
          letterSpacing: '0.42em',
          textIndent: '0.42em',
          animation: 'fl-fade 2.4s ease-in-out infinite',
        }}
      >
        {siteName.toUpperCase()}
      </p>

      {/* Hairline sweep */}
      <div
        className="relative mt-7 overflow-hidden"
        style={{ width: 'clamp(120px, 22vw, 180px)', height: '1px', background: 'rgba(0,0,0,0.10)' }}
      >
        <span
          className="absolute inset-y-0 left-0 block bg-dior-black"
          style={{ width: '38%', animation: 'fl-sweep 1.6s cubic-bezier(0.65,0,0.35,1) infinite' }}
        />
      </div>

      {/* Caption */}
      <p
        className="label-dior text-dior-gray-400 mt-6"
        style={{ fontSize: '8px', letterSpacing: '0.34em' }}
      >
        UN INSTANT
      </p>
    </div>
  )
}
