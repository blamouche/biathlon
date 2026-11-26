import type { NextConfig } from 'next'

// GitHub Pages serves the project under /<repo>; the deploy workflow sets
// PAGES_BASE_PATH (e.g. "/biathlon"). Vercel and local builds serve from the root.
const basePath = process.env.PAGES_BASE_PATH || ''

// Fully static site: every page (and /calendar.ics) is generated at build time.
const nextConfig: NextConfig = {
  output: 'export',
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
}

export default nextConfig
