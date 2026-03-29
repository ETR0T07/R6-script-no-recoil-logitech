import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'

// POST /api/invite — redeem an invite code
export async function POST(request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const { code } = await request.json()
  if (!code) {
    return NextResponse.json({ error: 'Invite code is required' }, { status: 400 })
  }

  const normalizedCode = code.trim().toUpperCase()

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  })

  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 })
  }

  if (user.status === 'MEMBER' || user.role === 'OWNER') {
    return NextResponse.json({ error: 'Already a member' }, { status: 400 })
  }

  const inviteCode = await prisma.inviteCode.findUnique({
    where: { code: normalizedCode },
  })

  if (!inviteCode) {
    return NextResponse.json({ error: 'Invalid invite code' }, { status: 400 })
  }

  if (inviteCode.used) {
    return NextResponse.json({ error: 'This invite code has already been used' }, { status: 400 })
  }

  if (new Date(inviteCode.expiresAt) < new Date()) {
    return NextResponse.json({ error: 'This invite code has expired' }, { status: 400 })
  }

  // Redeem the code — mark user as MEMBER and code as used
  await prisma.$transaction([
    prisma.inviteCode.update({
      where: { id: inviteCode.id },
      data: { used: true },
    }),
    prisma.user.update({
      where: { id: user.id },
      data: {
        status: 'MEMBER',
        usedInviteCodeId: inviteCode.id,
      },
    }),
  ])

  return NextResponse.json({ success: true, message: 'Invite code accepted! Please subscribe to access content.' })
}
