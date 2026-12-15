// Inicio de sesión con Google cuando el correo YA tiene una cuenta (por ejemplo, creada con contraseña).
//
// Por defecto Auth.js se niega a unir las dos cuentas (error OAuthAccountNotLinked) para que nadie pueda apropiarse de una cuenta ajena. Se habilita
// la unión (allowDangerousEmailAccountLinking en auth.config.ts) PERO solo después de pasar por esta regla, que corre en el callback signIn:
//   1. Google tiene que confirmar el correo (email_verified). Si no lo confirma, no se entra.
//   2. Si la cuenta existente ya verificó su correo, se une sin tocar nada (conserva su contraseña).
//   3. Si la cuenta existente NUNCA verificó su correo, pudo haberla creado otra persona con el correo de un tercero. Google demuestra que el correo
//      es de quien entra, así que se marca como verificado y se BORRA la contraseña de esa cuenta (la persona puede entrar con Google, o crear una
//      contraseña nueva con «Olvidé mi contraseña»).
// Si el correo no tiene ninguna cuenta, no se hace nada: Auth.js crea la cuenta nueva.

export interface GoogleProfileLike {
  email?: string | null
  email_verified?: boolean | null
}

interface ExistingUser { id: string; emailVerified: Date | null }

/** Lo mínimo que se necesita de Prisma (así se puede probar sin base de datos). */
export interface GoogleLinkDb {
  user: {
    findFirst(args: { where: { email: { equals: string; mode: 'insensitive' } }; select: { id: true; emailVerified: true } }): Promise<ExistingUser | null>
    update(args: { where: { id: string }; data: { emailVerified: Date; password: null } }): Promise<unknown>
  }
}

/** true = se permite entrar con Google; false = se rechaza (Auth.js muestra AccessDenied). */
export async function approveGoogleSignIn(db: GoogleLinkDb, profile: GoogleProfileLike | null | undefined): Promise<boolean> {
  const email = profile?.email?.trim()
  if (!email || profile?.email_verified !== true) return false

  const existing = await db.user.findFirst({
    where: { email: { equals: email, mode: 'insensitive' } },
    select: { id: true, emailVerified: true },
  })
  if (!existing) return true
  if (existing.emailVerified) return true

  await db.user.update({ where: { id: existing.id }, data: { emailVerified: new Date(), password: null } })
  return true
}
