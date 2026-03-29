import { NextResponse } from 'next/server'
import { createReadStream, statSync } from 'fs'
import { join } from 'path'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'

// GET /api/videos/[id]/stream — stream video with range request support
export async function GET(request, { params }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.email) {
    return new NextResponse('Unauthorized', { status: 401 })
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
    return new NextResponse('Subscription required', { status: 403 })
  }

  const video = await prisma.video.findUnique({
    where: { id: params.id },
  })

  if (!video) {
    return new NextResponse('Video not found', { status: 404 })
  }

  const filePath = join(process.cwd(), 'public', 'uploads', 'videos', video.filename)

  let fileSize
  try {
    const stat = statSync(filePath)
    fileSize = stat.size
  } catch {
    return new NextResponse('File not found', { status: 404 })
  }

  const rangeHeader = request.headers.get('range')

  if (rangeHeader) {
    // Parse range: "bytes=start-end"
    const parts = rangeHeader.replace(/bytes=/, '').split('-')
    const start = parseInt(parts[0], 10)
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1
    const chunkSize = end - start + 1

    const stream = createReadStream(filePath, { start, end })

    // Convert Node.js ReadStream to Web ReadableStream
    const webStream = new ReadableStream({
      start(controller) {
        stream.on('data', (chunk) => controller.enqueue(chunk))
        stream.on('end', () => controller.close())
        stream.on('error', (err) => controller.error(err))
      },
    })

    return new NextResponse(webStream, {
      status: 206,
      headers: {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': String(chunkSize),
        'Content-Type': 'video/mp4',
      },
    })
  } else {
    const stream = createReadStream(filePath)

    const webStream = new ReadableStream({
      start(controller) {
        stream.on('data', (chunk) => controller.enqueue(chunk))
        stream.on('end', () => controller.close())
        stream.on('error', (err) => controller.error(err))
      },
    })

    return new NextResponse(webStream, {
      status: 200,
      headers: {
        'Content-Length': String(fileSize),
        'Content-Type': 'video/mp4',
        'Accept-Ranges': 'bytes',
      },
    })
  }
}
