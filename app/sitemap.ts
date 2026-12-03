import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: 'https://kyt.today',
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: 'https://kyt.today/about',
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: 'https://kyt.today/privacy',
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: 'https://kyt.today/terms',
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ]
}
