import { NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'

// Disable Next.js body parser for file uploads
export const config = {
  api: { bodyParser: false },
}

// GET /api/videos — list all videos (requires auth + access)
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

  const isOwner = user.role === 'OWNER'
  const hasAccess =
    isOwner ||
    (user.status === 'MEMBER' &&
      user.subscriptionStatus === 'ACTIVE' &&
      user.subscriptionEnd &&
      new Date(user.subscriptionEnd) > new Date())

  if (!hasAccess) {
    return NextResponse.json({ error: 'Subscription required' }, { status: 403 })
  }

  const videos = await prisma.video.findMany({
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json(videos)
}

// POST /api/videos — upload a new video (owner only)
export async function POST(request) {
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

  const formData = await request.formData()
  const title = formData.get('title')
  const description = formData.get('description')
  const videoFile = formData.get('video')
  const thumbnailFile = formData.get('thumbnail')

  if (!title || !videoFile) {
    return NextResponse.json({ error: 'Title and video file are required' }, { status: 400 })
  }

  // Ensure upload directory exists
  const uploadDir = join(process.cwd(), 'public', 'uploads', 'videos')
  const thumbDir = join(process.cwd(), 'public', 'uploads', 'thumbnails')
  await mkdir(uploadDir, { recursive: true })
  await mkdir(thumbDir, { recursive: true })

  // Save video file
  const videoBuffer = Buffer.from(await videoFile.arrayBuffer())
  const videoExt = videoFile.name.split('.').pop()
  const videoFilename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${videoExt}`
  await writeFile(join(uploadDir, videoFilename), videoBuffer)

  // Save thumbnail if provided
  let thumbnailPath = null
  if (thumbnailFile && thumbnailFile.size > 0) {
    const thumbBuffer = Buffer.from(await thumbnailFile.arrayBuffer())
    const thumbExt = thumbnailFile.name.split('.').pop()
    const thumbFilename = `${Date.now()}-thumb.${thumbExt}`
    await writeFile(join(thumbDir, thumbFilename), thumbBuffer)
    thumbnailPath = `/uploads/thumbnails/${thumbFilename}`
  }

  const video = await prisma.video.create({
    data: {
      title,
      description: description || null,
      filename: videoFilename,
      thumbnail: thumbnailPath,
      size: videoBuffer.length,
      uploadedBy: user.id,
    },
  })

  return NextResponse.json(video, { status: 201 })
}
