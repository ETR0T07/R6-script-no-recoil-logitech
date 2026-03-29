import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import { generateInviteCode } from '@/lib/utils'

// POST /api/invite/generate — generate a monthly invite code
// Only members with active subscriptions (or owner) can generate
export async function POST() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: { subscription: true },
  })

  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 })
  }

  const isOwner = user.role === 'OWNER' || user.email === process.env.OWNER_EMAIL
  const hasActiveSub =
    user.subscriptionStatus === 'ACTIVE' &&
    user.subscriptionEnd &&
    new Date(user.subscriptionEnd) > new Date()

  if (!isOwner && !hasActiveSub) {
    return NextResponse.json(
      { error: 'Active subscription required to generate invite codes' },
      { status: 403 }
    )
  }

  // Check if user already has an unused, non-expired code generated this month
  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  const existingCode = await prisma.inviteCode.findFirst({
    where: {
      createdById: user.id,
      used: false,
      createdAt: { gte: startOfMonth },
    },
  })

  if (existingCode) {
    return NextResponse.json({
      code: existingCode.code,
      expiresAt: existingCode.expiresAt,
      alreadyExisted: true,
    })
  }

  // Generate a new invite code that expires in 30 days
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + 30)

  // Ensure unique code
  let code
  let attempts = 0
  while (attempts < 10) {
    const candidate = generateInviteCode()
    const exists = await prisma.inviteCode.findUnique({ where: { code: candidate } })
    if (!exists) {
      code = candidate
      break
    }
    attempts++
  }

  if (!code) {
    return NextResponse.json({ error: 'Failed to generate code, please try again' }, { status: 500 })
  }

  const inviteCode = await prisma.inviteCode.create({
    data: {
      code,
      createdById: user.id,
      expiresAt,
    },
  })

  return NextResponse.json({
    code: inviteCode.code,
    expiresAt: inviteCode.expiresAt,
    alreadyExisted: false,
  })
}

// GET /api/invite/generate — get current active code if any
export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  })

  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 })
  }

  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  const existingCode = await prisma.inviteCode.findFirst({
    where: {
      createdById: user.id,
      used: false,
      createdAt: { gte: startOfMonth },
    },
  })

  return NextResponse.json({ code: existingCode || null })
}
