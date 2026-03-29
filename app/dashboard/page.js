import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import InviteCodeSection from '@/components/InviteCodeSection'
import { formatDate } from '@/lib/utils'
import Image from 'next/image'

export const metadata = { title: 'Dashboard — StreamVault' }

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.email) redirect('/login')

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: {
      subscription: true,
      inviteCodesCreated: {
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
    },
  })

  if (!user) redirect('/login')
  if (user.status === 'PENDING') redirect('/invite')

  const isOwner = user.role === 'OWNER'
  const hasActiveSub =
    isOwner ||
    (user.subscriptionStatus === 'ACTIVE' &&
      user.subscriptionEnd &&
      new Date(user.subscriptionEnd) > new Date())

  // Count all members (for owner)
  const memberCount = isOwner ? await prisma.user.count({ where: { status: 'MEMBER' } }) : null

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <h1 className="text-2xl sm:text-3xl font-bold text-white">Dashboard</h1>

      {/* Profile card */}
      <div className="card flex items-center gap-4">
        {user.image && (
          <Image
            src={user.image}
            alt={user.name ?? 'Avatar'}
            width={56}
            height={56}
            className="rounded-full"
          />
        )}
        <div>
          <div className="font-semibold text-white">{user.name}</div>
          <div className="text-gray-400 text-sm">{user.email}</div>
          <div className="flex items-center gap-2 mt-1">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
              isOwner
                ? 'bg-brand-900 text-brand-300'
                : 'bg-gray-800 text-gray-300'
            }`}>
              {isOwner ? 'Owner' : 'Member'}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
              hasActiveSub
                ? 'bg-green-900 text-green-300'
                : 'bg-red-900 text-red-300'
            }`}>
              {hasActiveSub ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>
      </div>

      {/* Subscription info */}
      {!isOwner && (
        <div className="card">
          <h2 className="text-lg font-semibold text-white mb-4">Subscription</h2>
          {hasActiveSub ? (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Status</span>
                <span className="text-green-400 font-medium">Active</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Renews</span>
                <span className="text-white">{formatDate(user.subscriptionEnd)}</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <p className="text-gray-400 text-sm">No active subscription.</p>
              <a href="/subscribe" className="btn-primary text-sm">
                Subscribe Now
              </a>
            </div>
          )}
        </div>
      )}

      {/* Invite code */}
      <div className="card">
        <h2 className="text-lg font-semibold text-white mb-1">Monthly Invite Code</h2>
        <p className="text-gray-400 text-sm mb-4">
          {hasActiveSub
            ? 'Share this code with one person to invite them. You get a new code each month.'
            : 'Subscribe to unlock your monthly invite code.'}
        </p>
        {hasActiveSub ? (
          <InviteCodeSection />
        ) : (
          <div className="bg-dark-bg border border-dark-border rounded-lg p-4 text-center">
            <p className="text-gray-500 text-sm">Invite codes are available for active subscribers.</p>
          </div>
        )}
      </div>

      {/* Owner: member stats */}
      {isOwner && (
        <div className="card">
          <h2 className="text-lg font-semibold text-white mb-4">Platform Overview</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <Stat label="Total Members" value={memberCount} />
          </div>
        </div>
      )}

      {/* Invite history */}
      {user.inviteCodesCreated.length > 0 && (
        <div className="card">
          <h2 className="text-lg font-semibold text-white mb-4">Invite History</h2>
          <div className="space-y-2">
            {user.inviteCodesCreated.map((ic) => (
              <div
                key={ic.id}
                className="flex items-center justify-between text-sm py-2 border-b border-dark-border last:border-0"
              >
                <span className="font-mono text-gray-300">{ic.code}</span>
                <div className="flex items-center gap-3">
                  <span className="text-gray-500">{formatDate(ic.createdAt)}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    ic.used
                      ? 'bg-green-900 text-green-400'
                      : new Date(ic.expiresAt) < new Date()
                        ? 'bg-gray-800 text-gray-500'
                        : 'bg-yellow-900 text-yellow-400'
                  }`}>
                    {ic.used ? 'Used' : new Date(ic.expiresAt) < new Date() ? 'Expired' : 'Active'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="bg-dark-bg rounded-lg p-4 text-center">
      <div className="text-2xl font-bold text-white">{value ?? '—'}</div>
      <div className="text-gray-500 text-xs mt-1">{label}</div>
    </div>
  )
}
