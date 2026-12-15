import Link from 'next/link'
export default function NotFound() {
  return (
    <div className="overflow-x-hidden w-full min-h-screen bg-dior-cream flex flex-col items-center justify-center text-center px-6">
      <p className="label-dior text-[9px] text-dior-gray-400 tracking-[0.4em] mb-4">404</p>
      <h1 className="font-display text-5xl font-light mb-6">Page Not Found</h1>
      <p className="font-body text-sm text-dior-gray-500 mb-10">The page you are looking for does not exist.</p>
      <Link href="/" className="btn-dior px-12 py-4 text-[11px]">Return Home</Link>
    </div>
  )
}
