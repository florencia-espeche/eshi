import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import { ProfileForm } from '@/components/auth/ProfileForm'

export const metadata = { title: 'Personal Information' }

export default async function ProfilePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const session = await auth()
  if (!session?.user?.id) redirect('/auth/login')

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, phone: true },
  })

  if (!user) redirect('/auth/login')

  return (
    <div className="overflow-x-hidden w-full min-h-screen bg-dior-cream">
      <div className="bg-white border-b border-dior-gray-200">
        <div className="max-w-8xl mx-auto px-6 md:px-10 lg:px-16 py-10 md:py-14">
          <Link href="/account" className="label-dior text-[9px] text-dior-gray-400 hover:text-dior-black transition-colors mb-6 block">
            Back to My Account
          </Link>
          <p className="section-label mb-3">My Account</p>
          <h1 className="font-display text-4xl font-light">Personal Information</h1>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-6 md:px-10 py-12 md:py-16">
        <div className="bg-white p-8 md:p-10">
          <ProfileForm user={user} />
        </div>

        <p className="mt-8 text-center">
          <Link href={`/${lang}/delete-account`} className="label-dior text-[9px] text-dior-gray-400 hover:text-dior-black underline transition-colors">
            {lang === 'es' ? 'Eliminar mi cuenta' : 'Delete my account'}
          </Link>
        </p>
      </div>
    </div>
  )
}
