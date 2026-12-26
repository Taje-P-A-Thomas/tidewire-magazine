import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

const withP = withPayload(nextConfig, { devBundleServerPackages: false })

// Payload asks browsers for a colour-scheme hint with Critical-CH on every page,
// which makes the first visit load twice. Only the admin needs it.
export default {
  ...withP,
  headers: async () => {
    const list = (await withP.headers?.()) || []
    return list.map((h) =>
      h.source === '/:path*' && h.headers.some((x) => x.key === 'Critical-CH')
        ? { ...h, source: '/admin/:path*' }
        : h,
    )
  },
} satisfies NextConfig
