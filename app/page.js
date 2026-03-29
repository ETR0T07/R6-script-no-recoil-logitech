import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import VideoCard from '@/components/VideoCard'
import Link from 'next/link'

export default async function HomePage() {
  const session = await getServerSession(authOptions)

  // Not logged in — show landing page
  if (!session?.user?.email) {
    return <LandingPage />
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  })

  if (!user) redirect('/login')

  // New user — needs invite code
  if (user.status === 'PENDING') {
    redirect('/invite')
  }

  const isOwner = user.role === 'OWNER'
  const hasAccess =
    isOwner ||
    (user.subscriptionStatus === 'ACTIVE' &&
      user.subscriptionEnd &&
      new Date(user.subscriptionEnd) > new Date())

  // Member without active subscription
  if (!hasAccess) {
    redirect('/subscribe')
  }

  // Fetch videos
  const videos = await prisma.video.findMany({
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-white">Videos</h1>
        {isOwner && (
          <Link href="/upload" className="btn-primary text-sm">
            + Upload Video
          </Link>
        )}
      </div>

      {videos.length === 0 ? (
        <div className="text-center py-24">
          <div className="text-6xl mb-4">🎬</div>
          <h2 className="text-xl font-semibold text-gray-300 mb-2">No videos yet</h2>
          {isOwner ? (
            <p className="text-gray-500 mb-6">Upload your first video to get started.</p>
          ) : (
            <p className="text-gray-500">Check back soon for new content.</p>
          )}
          {isOwner && (
            <Link href="/upload" className="btn-primary inline-block">
              Upload a Video
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {videos.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      )}
    </div>
  )
}

function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 text-center">
      <div className="max-w-2xl">
        <h1 className="text-4xl sm:text-6xl font-bold text-white mb-4">
          Stream
          <span className="text-brand-500">Vault</span>
        </h1>
        <p className="text-gray-400 text-lg sm:text-xl mb-8">
          An exclusive invite-only platform for private video content.
          Sign in with your Google account to get started.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/login"
            className="btn-primary text-lg py-3 px-8 rounded-xl"
          >
            Sign In with Google
          </Link>
        </div>
        <p className="text-gray-600 text-sm mt-8">
          Invite-only · Subscription required · Private content
        </p>
      </div>
    </div>
  )
}
