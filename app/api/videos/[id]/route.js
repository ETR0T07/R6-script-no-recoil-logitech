import { NextResponse } from 'next/server'
import { unlink } from 'fs/promises'
import { join } from 'path'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'

// GET /api/videos/[id] — get video metadata
export async function GET(request, { params }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  })

  const isOwner = user?.role === 'OWNER'
  const hasAccess =
    isOwner ||
    (user?.status === 'MEMBER' &&
      user?.subscriptionStatus === 'ACTIVE' &&
      user?.subscriptionEnd &&
      new Date(user.subscriptionEnd) > new Date())

  if (!hasAccess) {
    return NextResponse.json({ error: 'Subscription required' }, { status: 403 })
  }

  const video = await prisma.video.findUnique({
    where: { id: params.id },
  })

  if (!video) {
    return NextResponse.json({ error: 'Video not found' }, { status: 404 })
  }

  return NextResponse.json(video)
}

// DELETE /api/videos/[id] — delete a video (owner only)
export async function DELETE(request, { params }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  })

  if (!user || user.role !== 'OWNER') {
    return NextResponse.json({ error: 'Owner access required' }, { status: 403 })
  }

  const video = await prisma.video.findUnique({
    where: { id: params.id },
  })

  if (!video) {
    return NextResponse.json({ error: 'Video not found' }, { status: 404 })
  }

  // Delete file from disk
  try {
    await unlink(join(process.cwd(), 'public', 'uploads', 'videos', video.filename))
  } catch {
    // File may already be gone
  }

  if (video.thumbnail) {
    try {
      await unlink(join(process.cwd(), 'public', video.thumbnail))
    } catch {
      // Ignore
    }
  }

  await prisma.video.delete({ where: { id: params.id } })

  return NextResponse.json({ success: true })
}
