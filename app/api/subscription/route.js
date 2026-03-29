import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'

// GET /api/subscription — get current user's subscription
export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: { subscription: true },
  })

  return NextResponse.json({
    subscriptionStatus: user?.subscriptionStatus ?? 'INACTIVE',
    subscriptionEnd: user?.subscriptionEnd ?? null,
    subscription: user?.subscription ?? null,
  })
}

// POST /api/subscription — activate subscription (Stripe webhook or manual for testing)
// In production: integrate Stripe webhooks here
export async function POST(request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const { action } = await request.json()

  // In production this would be triggered by Stripe webhook
  // For now this is the manual activation endpoint for testing
  if (action !== 'activate') {
    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  })

  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 })
  }

  const endDate = new Date()
  endDate.setMonth(endDate.getMonth() + 1)

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: {
        subscriptionStatus: 'ACTIVE',
        subscriptionEnd: endDate,
      },
    }),
    prisma.subscription.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        status: 'ACTIVE',
        amount: 999, // $9.99/month — change as needed
        startDate: new Date(),
        endDate,
      },
      update: {
        status: 'ACTIVE',
        startDate: new Date(),
        endDate,
      },
    }),
  ])

  return NextResponse.json({ success: true, endDate })
}
