import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Clock, Flame, Lock, Radio, Shield } from 'lucide-react'
import LogoMark from '@/components/LogoMark'

export const metadata: Metadata = {
  title: 'About kyt - Key Your Thoughts',
  description:
    'kyt (key your thoughts) is an anonymous daily text board where every live post vanishes at 00:00 UTC. Learn how daily cycles, frequencies, echoes, threads, and your private vault work.',
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    type: 'website',
    url: 'https://kyt.today/about',
    siteName: 'kyt',
    title: 'About kyt - Key Your Thoughts',
    description:
      'An anonymous daily text board where every live post vanishes at 00:00 UTC.',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'kyt - Key Your Thoughts',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About kyt - Key Your Thoughts',
    description:
      'An anonymous daily text board where every live post vanishes at 00:00 UTC.',
    images: ['/opengraph-image'],
  },
}

const FREQUENCIES = [
  {
    tag: '#daily-prompt',
    summary: 'Responses to the shared prompt that opens every new 24-hour cycle.',
  },
  {
    tag: '#3am',
    summary: 'Late-night reflections, quiet confessions, and thoughts that surface when the day slows down.',
  },
  {
    tag: '#hot-takes',
    summary: 'Unpopular opinions, sharp observations, and ideas worth debating before the board resets.',
  },
  {
    tag: '#unfiltered',
    summary: 'Open space for anything on your mind that does not fit neatly into another lane.',
  },
]

export default function AboutPage() {
  return (
    <div className="flex-1 w-full max-w-3xl mx-auto px-5 pt-[calc(2rem+env(safe-area-inset-top))] pb-8 md:py-12 text-zinc-700 dark:text-zinc-300">
      {/* Header */}
      <header className="flex items-center justify-between pb-6 mb-8 border-b border-stone-200/90 dark:border-zinc-900">
        <Link href="/" className="flex items-center gap-3 group">
          <LogoMark className="h-5 w-auto shrink-0 text-zinc-950 dark:text-white" />
          <span className="font-mono text-xs text-zinc-600 group-hover:text-zinc-950 dark:text-zinc-400 dark:group-hover:text-white flex items-center gap-1.5 transition">
            <ArrowLeft className="w-3.5 h-3.5" />
            back to kyt
          </span>
        </Link>
        <div className="flex items-center gap-4 font-mono text-xs text-zinc-500">
          <Link
            href="/privacy"
            prefetch={false}
            className="hover:text-zinc-900 dark:hover:text-zinc-200 transition"
          >
            privacy
          </Link>
          <Link
            href="/terms"
            prefetch={false}
            className="hover:text-zinc-900 dark:hover:text-zinc-200 transition"
          >
            terms
          </Link>
        </div>
      </header>

      <article className="space-y-10 text-sm leading-relaxed">
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-widest text-orange-600 dark:text-orange-400">
              key your thoughts
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-zinc-950 dark:text-white tracking-tight">
              About kyt
            </h1>
          </div>

          {/* Maker Note */}
          <aside className="rounded-2xl bg-[#F4F2EC] dark:bg-zinc-950/70 border border-stone-200/90 dark:border-zinc-800/80 p-5 space-y-2.5">
            <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
              hey, welcome to kyt. posting anything online feels weirdly permanent now, so i built a small corner of the internet where everything disappears every 24 hours. enjoy!
            </p>
            <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400 text-right">
              - sid
            </p>
          </aside>

          <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
            kyt (short for <strong className="text-zinc-900 dark:text-white">key your thoughts</strong>) is an
            anonymous daily text board built for honest, low-pressure expression. There are no public
            usernames, follower counts, or permanent timelines. Every live post lasts only for the
            current 24-hour cycle and vanishes when the board resets at 00:00 UTC.
          </p>
        </div>

        {/* Daily Reset */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-zinc-950 dark:text-white">
            <Clock className="w-4 h-4 text-orange-500 shrink-0" />
            <h2 className="text-lg font-semibold">The 00:00 UTC Daily Reset</h2>
          </div>
          <p>
            Every day on kyt is a single self-contained cycle. When the countdown hits 00:00 UTC, the
            entire public feed wipes clean, a new cycle begins, and a fresh daily prompt takes the
            board. Because nothing sticks to a public profile forever, you can write what is actually
            on your mind without performing for an audience.
          </p>
        </section>

        {/* Daily Prompts & Frequencies */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-zinc-950 dark:text-white">
            <Radio className="w-4 h-4 text-orange-500 shrink-0" />
            <h2 className="text-lg font-semibold">Daily Prompts & Frequencies</h2>
          </div>
          <p>
            Each cycle opens with a rotating daily prompt, alongside four frequencies you can browse
            or post into. You can also choose a card surface and font style to match the tone of your
            thought.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {FREQUENCIES.map((freq) => (
              <div
                key={freq.tag}
                className="rounded-2xl border border-stone-200/90 dark:border-zinc-800/90 bg-white/80 dark:bg-zinc-900/50 p-4 space-y-1.5"
              >
                <p className="font-mono text-xs font-semibold text-zinc-950 dark:text-white">
                  {freq.tag}
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {freq.summary}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Echoes, Anonymous Threads, Cycle Survivors */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-zinc-950 dark:text-white">
            <Flame className="w-4 h-4 text-orange-500 shrink-0" />
            <h2 className="text-lg font-semibold">Echoes, Anonymous Threads, and Cycle Survivors</h2>
          </div>
          <p>
            When a thought resonates with you, give it an <strong className="text-zinc-900 dark:text-white">echo</strong>.
            You can also reply inside anonymous threads where everyone is labeled only for that
            conversation: the original author appears as{' '}
            <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-stone-200/80 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100">
              OP
            </span>
            , and each responder gets a thread-only label such as{' '}
            <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-stone-200/80 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100">
              #01
            </span>{' '}
            or{' '}
            <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-stone-200/80 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100">
              #02
            </span>
            . Labels never carry across different threads.
          </p>
          <p>
            When a cycle ends at 00:00 UTC, the single most-echoed thought is preserved anonymously
            in the <strong className="text-zinc-900 dark:text-white">Cycle Survivors</strong> archive,
            while the rest of the live board clears out for the next day.
          </p>
        </section>

        {/* Private Vault & Story Cards */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-zinc-950 dark:text-white">
            <Lock className="w-4 h-4 text-orange-500 shrink-0" />
            <h2 className="text-lg font-semibold">Private Vault & Story Cards</h2>
          </div>
          <p>
            Even after the live feed wipes, every thought you have posted stays accessible to you
            inside your private <strong className="text-zinc-900 dark:text-white">Vault</strong>. Only
            you can see your Vault, and you can delete any of your thoughts at any time.
          </p>
          <p>
            Want to share a thought outside the board? Any post can be exported as a clean Story card
            image or shared by link while it is live in the current cycle.
          </p>
        </section>

        {/* Privacy by Design */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-zinc-950 dark:text-white">
            <Shield className="w-4 h-4 text-orange-500 shrink-0" />
            <h2 className="text-lg font-semibold">Privacy by Design</h2>
          </div>
          <p>
            Signing in with Google is used only to keep spam off the board, enforce fair daily
            posting limits, and connect you to your private Vault. Your name, email, and account
            identity are never shown on the public board, in replies, or on shared cards. Read our{' '}
            <Link href="/privacy" prefetch={false} className="text-orange-600 dark:text-orange-400 hover:underline">
              Privacy Policy
            </Link>{' '}
            and{' '}
            <Link href="/terms" prefetch={false} className="text-orange-600 dark:text-orange-400 hover:underline">
              Terms of Service
            </Link>{' '}
            for full details.
          </p>
        </section>

        {/* CTA */}
        <div className="pt-4 border-t border-stone-200/90 dark:border-zinc-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="font-mono text-xs text-zinc-500">
            Ready to drop a thought before 00:00 UTC?
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 font-mono text-xs font-semibold transition"
          >
            Enter today&apos;s board
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </article>
    </div>
  )
}
