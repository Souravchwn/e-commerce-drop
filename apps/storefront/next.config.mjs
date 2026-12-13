/** @type {import('next').NextConfig} */
const nextConfig = {
  // A second local dev server needs its own build folder, or the two overwrite each other.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  images: {
    remotePatterns: [
      // Demo catalogue (The Met Open Access, CC0) and owner uploads (Vercel Blob)
      { protocol: 'https', hostname: 'images.metmuseum.org' },
      // Development pictures from Wikimedia Commons (public domain / CC0 only)
      { protocol: 'https', hostname: 'upload.wikimedia.org' },
      { protocol: 'https', hostname: 'thumb.wikimedia.org' },
      { protocol: 'https', hostname: '*.public.blob.vercel-storage.com' },
    ],
  },
  // Old routes from before drops existed.
  async redirects() {
    return [
      { source: '/previews',         destination: '/drops',  permanent: false },
      { source: '/previews/:season', destination: '/drops',  permanent: false },
      { source: '/mailing',          destination: '/alerts', permanent: false },
    ]
  },
  experimental: {
    serverComponentsExternalPackages: ['pg'],
    // Admin photo uploads post through server actions. Vercel itself caps a request at ~4.5 MB;
    // the admin picture fields shrink big photos in the browser to stay under that.
    serverActions: { bodySizeLimit: '4mb' },
  },
}

export default nextConfig
