import { getServerSession } from 'next-auth'
import { redirect, notFound } from 'next/navigation'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import VideoPlayer from '@/components/VideoPlayer'
import Link from 'next/link'
import { formatDate, formatDuration, formatFileSize } from '@/lib/utils'

export async function generateMetadata({ params }) {
  const video = await prisma.video.findUnique({ where: { id: params.id } })
  return {
    title: video ? `${video.title} — StreamVault` : 'Video Not Found',
  }
}

export default async function WatchPage({ params }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.email) redirect('/login')

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  })

  if (!user) redirect('/login')
  if (user.status === 'PENDING') redirect('/invite')

  const isOwner = user.role === 'OWNER'
  const hasAccess =
    isOwner ||
    (user.subscriptionStatus === 'ACTIVE' &&
      user.subscriptionEnd &&
      new Date(user.subscriptionEnd) > new Date())

  if (!hasAccess) redirect('/subscribe')

  const video = await prisma.video.findUnique({
    where: { id: params.id },
  })

  if (!video) notFound()

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
      {/* Back link */}
      <Link href="/" className="text-gray-400 hover:text-white text-sm flex items-center gap-2 mb-4 w-fit">
        ← Back to Videos
      </Link>

      {/* Video player */}
      <VideoPlayer videoId={video.id} poster={video.thumbnail} />

      {/* Video info */}
      <div className="mt-6">
        <h1 className="text-xl sm:text-2xl font-bold text-white">{video.title}</h1>
        <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-gray-500">
          <span>{formatDate(video.createdAt)}</span>
          {video.duration && <span>{formatDuration(video.duration)}</span>}
          {video.size && <span>{formatFileSize(video.size)}</span>}
          {isOwner && (
            <DeleteButton videoId={video.id} />
          )}
        </div>
        {video.description && (
          <p className="text-gray-300 mt-4 leading-relaxed">{video.description}</p>
        )}
      </div>
    </div>
  )
}

// Client component for delete button — inline to avoid extra file
function DeleteButton({ videoId }) {
  return (
    <form action={`/api/videos/${videoId}`} method="DELETE">
      <Link
        href={`/api/videos/${videoId}/delete-confirm`}
        className="text-red-500 hover:text-red-400 text-xs border border-red-800 px-2 py-1 rounded"
      >
        Delete
      </Link>
    </form>
  )
}
