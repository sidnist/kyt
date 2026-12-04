import type { Metadata, Viewport } from 'next'
import { Plus_Jakarta_Sans, JetBrains_Mono, Instrument_Serif, Oswald } from 'next/font/google'
import './globals.css'

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-jakarta',
})
const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-jetbrains',
})
const instrument = Instrument_Serif({
  weight: '400',
  style: ['normal', 'italic'],
  subsets: ['latin'],
  preload: false,
  variable: '--font-instrument',
})
const oswald = Oswald({
  subsets: ['latin'],
  preload: false,
  variable: '--font-oswald',
})

export const metadata: Metadata = {
  metadataBase: new URL('https://kyt.today'),
  title: 'kyt - Key Your Thoughts',
  description:
    'kyt (key your thoughts) is an anonymous daily text board where every thought vanishes at 00:00 UTC. Share thoughts, echo posts, and join anonymous threads.',
  applicationName: 'kyt',
  keywords: [
    'kyt',
    'kyt.today',
    'key your thoughts',
    'anonymous text board',
    'ephemeral social board',
    '24 hour anonymous board',
    'daily prompt board',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    url: 'https://kyt.today',
    siteName: 'kyt',
    title: 'kyt - Key Your Thoughts',
    description: 'Anonymous daily text board. Everything vanishes at 00:00 UTC.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'kyt - Key Your Thoughts',
    description: 'Anonymous daily text board. Everything vanishes at 00:00 UTC.',
  },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icon.svg?v=2', type: 'image/svg+xml' },
      { url: '/favicon.ico?v=2', sizes: 'any' },
    ],
    shortcut: '/favicon.ico?v=2',
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'kyt',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: '#09090B',
}

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('kyt-theme');var root=document.documentElement;if(t==='light'){root.classList.remove('dark');root.style.colorScheme='light';var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content','#FAF9F6');}else{root.classList.add('dark');root.style.colorScheme='dark';}}catch(e){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}})();`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`dark ${jakarta.variable} ${jetbrains.variable} ${instrument.variable} ${oswald.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-[#F2F0EB] dark:bg-[#050507] font-sans text-zinc-900 dark:text-zinc-100 flex justify-center">
        <div className="min-h-dvh w-full flex flex-col">
          {children}
        </div>
      </body>
    </html>
  )
}