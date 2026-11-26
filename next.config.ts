import type { NextConfig } from 'next'

// Fully static site: every page (and /calendar.ics) is generated at build time.
const nextConfig: NextConfig = {
  output: 'export',
}

export default nextConfig
