/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.sanity.io',
        pathname: '/images/**',
      },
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
