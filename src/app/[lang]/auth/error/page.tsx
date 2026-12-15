import Link from 'next/link'

export const metadata = { title: 'Authentication Error' }

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const _sp = await searchParams
  const messages: Record<string, string> = {
    Configuration: 'There is a problem with the server configuration.',
    AccessDenied: 'You do not have permission to sign in.',
    Verification: 'The verification link may have expired or already been used.',
    Default: 'An error occurred during authentication. Please try again.',
  }

  const message = messages[_sp.error ?? 'Default'] ?? messages.Default

  return (
    <div className="overflow-x-hidden w-full min-h-screen bg-dior-cream flex items-center justify-center px-6 py-20">
      <div className="max-w-md w-full text-center">
        <p className="font-display text-6xl font-light text-dior-gray-200 mb-6 select-none">!</p>
        <p className="section-label mb-4">Authentication Error</p>
        <h1 className="font-display text-3xl font-light mb-5">Sign In Failed</h1>
        <p className="font-body text-sm text-dior-gray-500 leading-relaxed mb-10 max-w-sm mx-auto">
          {message}
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/auth/login" className="btn-dior px-10 py-4 text-[11px]">Try Again</Link>
          <Link href="/" className="btn-dior-outline px-10 py-4 text-[11px]">Return Home</Link>
        </div>
      </div>
    </div>
  )
}
