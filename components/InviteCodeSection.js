'use client'

import { useState, useEffect } from 'react'

export default function InviteCodeSection() {
  const [codeData, setCodeData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/invite/generate')
      .then((r) => r.json())
      .then((d) => {
        setCodeData(d.code)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  async function generateCode() {
    setGenerating(true)
    setError('')
    try {
      const res = await fetch('/api/invite/generate', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to generate code')
      } else {
        setCodeData(data)
      }
    } catch {
      setError('Failed to generate code')
    } finally {
      setGenerating(false)
    }
  }

  async function copyCode() {
    if (!codeData?.code) return
    await navigator.clipboard.writeText(codeData.code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) {
    return <div className="animate-pulse h-16 bg-dark-bg rounded-lg" />
  }

  const isExpired = codeData?.expiresAt && new Date(codeData.expiresAt) < new Date()

  return (
    <div className="space-y-3">
      {codeData && !isExpired ? (
        <div className="bg-dark-bg border border-dark-border rounded-xl p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-mono text-2xl font-bold text-white tracking-widest">
                {codeData.code}
              </div>
              <div className="text-gray-500 text-xs mt-1">
                Expires {new Date(codeData.expiresAt).toLocaleDateString()}
              </div>
            </div>
            <button
              onClick={copyCode}
              className="btn-secondary text-sm flex items-center gap-2 flex-shrink-0"
            >
              {copied ? '✓ Copied!' : '📋 Copy'}
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-dark-bg border border-dashed border-dark-border rounded-xl p-4 text-center">
          <p className="text-gray-400 text-sm mb-3">
            {isExpired ? 'Your previous code expired.' : "You haven't generated your code yet this month."}
          </p>
          <button
            onClick={generateCode}
            disabled={generating}
            className="btn-primary text-sm"
          >
            {generating ? 'Generating...' : 'Generate My Code'}
          </button>
        </div>
      )}

      {error && (
        <p className="text-red-400 text-sm">{error}</p>
      )}

      <p className="text-gray-600 text-xs">
        This code can be used once and expires in 30 days.
        Share it with one person you want to invite.
        You get a fresh code each month.
      </p>
    </div>
  )
}
