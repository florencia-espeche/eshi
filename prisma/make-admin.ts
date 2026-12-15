import { PrismaClient } from '@prisma/client'
const db = new PrismaClient()

// Usage: npx tsx prisma/make-admin.ts your@email.com
async function main() {
  const email = process.argv[2]
  if (!email) {
    console.error('Usage: npx tsx prisma/make-admin.ts your@email.com')
    process.exit(1)
  }

  const user = await db.user.findUnique({ where: { email } })
  if (!user) {
    console.error(`No user found with email: ${email}`)
    console.error('Register an account first, then run this script.')
    process.exit(1)
  }

  await db.user.update({
    where: { email },
    data: { isAdmin: true },
  })

  console.log(`Done: ${email} is now an admin.`)
}

main().catch(e => { console.error(e); process.exit(1) }).finally(() => db.$disconnect())
