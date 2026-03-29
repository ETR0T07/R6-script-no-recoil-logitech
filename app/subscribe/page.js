'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'

const PRICE = '$9.99'
const FEATURES = [
  'Unlimited access to all movies & videos',
  'New releases as they drop',
  'Watch on any device — phone, tablet, computer',
  'One invite code per month to bring a friend',
  'HD streaming quality',
]

export default function SubscribePage() {
  const { data: session } = useSession()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // In production this button would redirect to a Stripe checkout URL.
  // For testing/development it hits the manual activation endpoint.
  async function handleSubscribe() {
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'activate' }),
      })

      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Something went wrong')
      } else {
        router.push('/')
      }
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-400">Please sign in first.</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="max-w-lg w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white">Subscribe to StreamVault</h1>
          <p className="text-gray-400 mt-2">
            Unlock exclusive private content from our independent productions.
          </p>
        </div>

        <div className="card">
          {/* Price */}
          <div className="text-center mb-6 pb-6 border-b border-dark-border">
            <div className="text-5xl font-bold text-white">{PRICE}</div>
            <div className="text-gray-400 text-sm mt-1">per month · cancel anytime</div>
          </div>

          {/* Features */}
          <ul className="space-y-3 mb-8">
            {FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-3 text-gray-300 text-sm">
                <span className="text-green-400 mt-0.5 flex-shrink-0">✓</span>
                {f}
              </li>
            ))}
          </ul>

          {error && (
            <div className="bg-red-900/30 border border-red-700 rounded-lg p-3 text-red-400 text-sm text-center mb-4">
              {error}
            </div>
          )}

          <button
            onClick={handleSubscribe}
            disabled={loading}
            className="btn-primary w-full py-3 text-base"
          >
            {loading ? 'Processing...' : `Subscribe for ${PRICE}/month`}
          </button>

          <p className="text-gray-600 text-xs text-center mt-4">
            Secure payment · Cancel any time · Invite-only platform
          </p>
        </div>

        <p className="text-gray-600 text-xs text-center mt-4">
          Note: Payment integration (Stripe) is configured server-side.
          Contact the platform owner if you have billing issues.
        </p>
      </div>
    </div>
  )
}
