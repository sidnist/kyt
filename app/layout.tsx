import type { Metadata, Viewport } from 'next'
import { Plus_Jakarta_Sans, JetBrains_Mono, Instrument_Serif, Oswald } from 'next/font/google'
import './globals.css'

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta' })
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains' })
const instrument = Instrument_Serif({ weight: '400', subsets: ['latin'], variable: '--font-instrument' })
const oswald = Oswald({ subsets: ['latin'], variable: '--font-oswald' })

export const metadata: Metadata = {
  title: 'kyt — key your thoughts',
  description: 'Anonymous text board. Everything wipes every 24 hours.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'kyt',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#09090B',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${jetbrains.variable} ${instrument.variable} ${oswald.variable}`}
    >
      <body className="min-h-dvh bg-[#050507] font-sans text-zinc-100 flex justify-center">
        <div className="w-full max-w-[430px] min-h-dvh bg-[#09090B] border-x border-zinc-900 relative flex flex-col">
          {children}
        </div>
      </body>
    </html>
  )
}