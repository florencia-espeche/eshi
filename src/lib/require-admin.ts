import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { NextResponse } from 'next/server'

// Call at the top of any admin server component or route handler.
// Redirects non-admins away; returns the session if the user is an admin.
export async function requireAdmin() {
  const session = await auth()
  if (!session?.user) {
    redirect('/auth/login?callbackUrl=/admin')
  }
  if (!(session.user as any).isAdmin) {
    redirect('/')
  }
  return session
}

// Call at the top of any admin API route handler.
// Returns a NextResponse (401/403) to short-circuit if not an admin, or
// null if the request is authorized and the handler should proceed.
export async function requireAdminApi() {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!(session.user as any).isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  return null
}
