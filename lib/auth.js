import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'

export async function getSession() {
  return await getServerSession(authOptions)
}

export async function getCurrentUser() {
  const session = await getSession()
  if (!session?.user?.email) return null

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: { subscription: true },
  })
  return user
}

export function isOwner(user) {
  if (!user) return false
  return (
    user.role === 'OWNER' ||
    user.email === process.env.OWNER_EMAIL
  )
}

export function hasActiveSubscription(user) {
  if (!user) return false
  if (isOwner(user)) return true
  if (user.subscriptionStatus === 'ACTIVE' && user.subscriptionEnd) {
    return new Date(user.subscriptionEnd) > new Date()
  }
  return false
}

export function canAccessContent(user) {
  if (!user) return false
  if (isOwner(user)) return true
  if (user.status !== 'MEMBER') return false
  return hasActiveSubscription(user)
}
