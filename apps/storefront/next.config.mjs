/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      // Demo catalogue (The Met Open Access, CC0) and owner uploads (Vercel Blob)
      { protocol: 'https', hostname: 'images.metmuseum.org' },
      { protocol: 'https', hostname: '*.public.blob.vercel-storage.com' },
    ],
  },
  // Old routes from before drops existed.
  async redirects() {
    return [
      { source: '/previews',         destination: '/drop',   permanent: false },
      { source: '/previews/:season', destination: '/drop',   permanent: false },
      { source: '/mailing',          destination: '/alerts', permanent: false },
    ]
  },
  experimental: {
    serverComponentsExternalPackages: ['pg'],
  },
}

export default nextConfig
