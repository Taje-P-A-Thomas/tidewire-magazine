import type { MetadataRoute } from 'next'

const base = (process.env.NEXT_PUBLIC_SERVER_URL || 'https://tidewire-magazine.vercel.app').replace(
  /\/+$/,
  '',
)

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/account', '/saved'] },
    sitemap: `${base}/sitemap.xml`,
  }
}
