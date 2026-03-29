/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['@prisma/client'],
  },
  images: {
    domains: ['lh3.googleusercontent.com'],
  },
  // Allow large video uploads (500MB)
  api: {
    bodyParser: false,
    responseLimit: '500mb',
  },
}

module.exports = nextConfig
