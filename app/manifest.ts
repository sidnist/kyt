import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'kyt — key your thoughts',
    short_name: 'kyt',
    description: 'Anonymous text board. Everything wipes every 24 hours.',
    start_url: '/',
    display: 'standalone',
    background_color: '#09090B',
    theme_color: '#09090B',
    icons: [
      { src: '/api/pwa-icon/192', sizes: '192x192', type: 'image/png' },
      { src: '/api/pwa-icon/512', sizes: '512x512', type: 'image/png' },
    ],
  }
}