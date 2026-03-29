'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'

export default function InvitePage() {
  const { data: session } = useSession()
  const router = useRouter()
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Invalid invite code')
      } else {
        setSuccess(true)
        setTimeout(() => router.push('/subscribe'), 2000)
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
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="card max-w-md w-full">
        <div className="text-center mb-6">
          <div className="text-4xl mb-3">🔐</div>
          <h1 className="text-2xl font-bold text-white">Enter Invite Code</h1>
          <p className="text-gray-400 text-sm mt-2">
            Hi {session.user.name?.split(' ')[0]}! This platform is invite-only.
            Enter the code you received from an existing member.
          </p>
        </div>

        {success ? (
          <div className="bg-green-900/30 border border-green-700 rounded-lg p-4 text-center">
            <div className="text-2xl mb-2">✅</div>
            <p className="text-green-400 font-semibold">Code accepted!</p>
            <p className="text-gray-400 text-sm mt-1">Redirecting to subscription page...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Invite Code
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="XXXX-XXXX"
                className="input-field text-center text-xl tracking-widest font-mono uppercase"
                maxLength={9}
                required
              />
            </div>

            {error && (
              <div className="bg-red-900/30 border border-red-700 rounded-lg p-3 text-red-400 text-sm text-center">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || code.length < 4}
              className="btn-primary w-full py-3"
            >
              {loading ? 'Checking...' : 'Submit Code'}
            </button>
          </form>
        )}

        <p className="text-gray-600 text-xs text-center mt-4">
          Don&apos;t have a code? Ask a current member to share theirs.
          Each member gets one invite code per month.
        </p>
      </div>
    </div>
  )
}
