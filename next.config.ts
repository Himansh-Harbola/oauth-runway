import type { NextConfig } from 'next'

const config: NextConfig = {
  poweredByHeader: false,
  // Next would write notes for coding agents into AGENTS.md. They are not part of this project.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Library guides and the letters of the share pictures are read from disk at run time, so the host has to ship them with the server code.
  outputFileTracingIncludes: { '/**': ['./guides/**/*.json', './components/checked/*.ttf'] },
  async redirects() {
    // A guide stands under the provider's name. People type the product's.
    return Object.entries({ gmail: 'google', outlook: 'microsoft' }).flatMap(([from, to]) => ['', '.md', '.json'].map(end => ({ source: `/g/${from}${end}`, destination: `/g/${to}${end}`, permanent: false })))
  },
  async rewrites() {
    return [
      { source: '/g/:id.md', destination: '/api/guides/:id/md' },
      { source: '/g/:id.json', destination: '/api/guides/:id/json' },
    ]
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, { key: 'X-Frame-Options', value: 'DENY' },
    ] }]
  },
}
export default config
