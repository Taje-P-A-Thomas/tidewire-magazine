import CoverArt from './CoverArt'
import type { ArticleFull } from '@/lib/queries'
import type { Media } from '@/payload-types'

export default function Cover({
  article,
  className,
  priority,
}: {
  article: ArticleFull
  className?: string
  priority?: boolean
}) {
  const img = article.cover?.image as Media | null | undefined
  if (img && typeof img === 'object' && img.url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={img.sizes?.hero?.url || img.url}
        alt={img.alt}
        className={className}
        loading={priority ? 'eager' : 'lazy'}
      />
    )
  }
  return (
    <CoverArt
      seed={article.slug || String(article.id)}
      color={article.category.color}
      variant={article.cover?.style}
      className={className}
      title={article.title}
    />
  )
}
