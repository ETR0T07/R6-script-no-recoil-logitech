'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useSession, signOut } from 'next-auth/react'
import { useState } from 'react'

export default function Navbar() {
  const { data: session } = useSession()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-dark-bg/90 backdrop-blur border-b border-dark-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 font-bold text-lg text-white hover:text-brand-400 transition-colors">
          🎬 <span>Stream<span className="text-brand-500">Vault</span></span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden sm:flex items-center gap-6">
          {session ? (
            <>
              <Link href="/" className="text-gray-400 hover:text-white text-sm transition-colors">
                Videos
              </Link>
              <Link href="/dashboard" className="text-gray-400 hover:text-white text-sm transition-colors">
                Dashboard
              </Link>
              {session.user?.role === 'OWNER' && (
                <Link href="/upload" className="text-gray-400 hover:text-white text-sm transition-colors">
                  Upload
                </Link>
              )}
              <div className="flex items-center gap-3 pl-4 border-l border-dark-border">
                {session.user?.image && (
                  <Image
                    src={session.user.image}
                    alt="Avatar"
                    width={32}
                    height={32}
                    className="rounded-full"
                  />
                )}
                <button
                  onClick={() => signOut({ callbackUrl: '/' })}
                  className="text-gray-400 hover:text-white text-sm transition-colors"
                >
                  Sign Out
                </button>
              </div>
            </>
          ) : (
            <Link href="/login" className="btn-primary text-sm py-1.5 px-4">
              Sign In
            </Link>
          )}
        </div>

        {/* Mobile hamburger */}
        {session && (
          <button
            className="sm:hidden text-gray-400 hover:text-white p-2"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Menu"
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        )}
        {!session && (
          <Link href="/login" className="sm:hidden btn-primary text-sm py-1.5 px-4">
            Sign In
          </Link>
        )}
      </div>

      {/* Mobile menu */}
      {menuOpen && session && (
        <div className="sm:hidden bg-dark-card border-t border-dark-border px-4 py-4 space-y-3">
          <div className="flex items-center gap-3 pb-3 border-b border-dark-border">
            {session.user?.image && (
              <Image
                src={session.user.image}
                alt="Avatar"
                width={36}
                height={36}
                className="rounded-full"
              />
            )}
            <div>
              <div className="text-white text-sm font-medium">{session.user?.name}</div>
              <div className="text-gray-500 text-xs">{session.user?.email}</div>
            </div>
          </div>
          <Link
            href="/"
            className="block text-gray-300 hover:text-white py-2"
            onClick={() => setMenuOpen(false)}
          >
            Videos
          </Link>
          <Link
            href="/dashboard"
            className="block text-gray-300 hover:text-white py-2"
            onClick={() => setMenuOpen(false)}
          >
            Dashboard
          </Link>
          {session.user?.role === 'OWNER' && (
            <Link
              href="/upload"
              className="block text-gray-300 hover:text-white py-2"
              onClick={() => setMenuOpen(false)}
            >
              Upload Video
            </Link>
          )}
          <button
            onClick={() => signOut({ callbackUrl: '/' })}
            className="block text-red-400 hover:text-red-300 py-2 w-full text-left"
          >
            Sign Out
          </button>
        </div>
      )}
    </nav>
  )
}
