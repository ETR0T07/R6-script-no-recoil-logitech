import './globals.css'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import SessionProvider from '@/components/SessionProvider'
import Navbar from '@/components/Navbar'

export const metadata = {
  title: 'StreamVault — Private Video Platform',
  description: 'Exclusive invite-only video streaming platform',
  viewport: 'width=device-width, initial-scale=1',
}

export default async function RootLayout({ children }) {
  const session = await getServerSession(authOptions)

  return (
    <html lang="en">
      <body className="min-h-screen bg-dark-bg">
        <SessionProvider session={session}>
          <Navbar />
          <main className="pt-16">
            {children}
          </main>
        </SessionProvider>
      </body>
    </html>
  )
}
