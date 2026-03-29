import NextAuth from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import { PrismaAdapter } from '@next-auth/prisma-adapter'
import { prisma } from '@/lib/db'

export const authOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  callbacks: {
    async signIn({ user }) {
      try {
        const existingUser = await prisma.user.findUnique({
          where: { email: user.email },
        })

        if (!existingUser) {
          // Check if this is the owner email — auto-approve as owner
          const isOwnerEmail = user.email === process.env.OWNER_EMAIL

          // Check if this is the very first user ever (becomes owner)
          const userCount = await prisma.user.count()
          const isFirstUser = userCount === 0

          if (isOwnerEmail || isFirstUser) {
            // Will be created by adapter; update role after
            // We flag this so the adapter creates user, then we update below
            user.role = 'OWNER'
            user.status = 'MEMBER'
          } else {
            // New user — set as PENDING until they enter invite code
            user.role = 'MEMBER'
            user.status = 'PENDING'
          }
        }
        return true
      } catch {
        return true
      }
    },

    async session({ session, user }) {
      if (session.user && user) {
        // Fetch latest user data
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          include: { subscription: true },
        })

        if (dbUser) {
          session.user.id = dbUser.id
          session.user.role = dbUser.role
          session.user.status = dbUser.status
          session.user.subscriptionStatus = dbUser.subscriptionStatus
          session.user.subscriptionEnd = dbUser.subscriptionEnd
        }
      }
      return session
    },
  },

  events: {
    async createUser({ user }) {
      // After adapter creates the user, set correct role/status
      const isOwnerEmail = user.email === process.env.OWNER_EMAIL
      const userCount = await prisma.user.count()
      // userCount includes this newly created user, so firstUser = count === 1
      const isFirstOrOwner = isOwnerEmail || userCount === 1

      await prisma.user.update({
        where: { id: user.id },
        data: {
          role: isFirstOrOwner ? 'OWNER' : 'MEMBER',
          status: isFirstOrOwner ? 'MEMBER' : 'PENDING',
        },
      })
    },
  },

  pages: {
    signIn: '/login',
    error: '/login',
  },

  session: {
    strategy: 'database',
  },
}

const handler = NextAuth(authOptions)
export { handler as GET, handler as POST }
