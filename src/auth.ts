import NextAuth from 'next-auth'
import { PrismaAdapter } from '@auth/prisma-adapter'
import Credentials from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { authConfig } from '@/auth.config'
import { approveGoogleSignIn } from '@/lib/google-link'

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
})

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  trustHost: true,
  adapter: PrismaAdapter(prisma),
  callbacks: {
    ...authConfig.callbacks,
    // Regla de seguridad para unir Google con una cuenta existente del mismo correo (ver src/lib/google-link.ts)
    async signIn({ account, profile }) {
      if (account?.provider !== 'google') return true
      return approveGoogleSignIn(prisma, profile as any)
    },
  },
  providers: [
    ...authConfig.providers,
    Credentials({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials)
        if (!parsed.success) return null

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email },
        })
        if (!user || !user.password) return null

        const valid = await bcrypt.compare(parsed.data.password, user.password)
        if (!valid) return null

        // Block login if email not verified
        if (!user.emailVerified) {
          throw new Error('EMAIL_NOT_VERIFIED')
        }

        return { id: user.id, email: user.email, name: user.name, image: user.image, isAdmin: user.isAdmin }
      },
    }),
  ],
})
