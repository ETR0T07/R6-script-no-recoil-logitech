export { default } from 'next-auth/middleware'

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/upload/:path*',
    '/watch/:path*',
  ],
}
