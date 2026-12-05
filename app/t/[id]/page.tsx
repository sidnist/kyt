import { cache } from 'react'
import Link from 'next/link'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { after } from 'next/server'
import type { Metadata } from 'next'
import { ArrowRight, Flame, Heart, MessageCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { isValidUuid } from '@/lib/security'
import { stripInlineFormat } from '@/lib/inlineFormat'
import {
  extractReferrerDomain,
  isPreviewBot,
  normalizeRef,
} from '@/lib/tracking'
import { FONT_CLASS, SURFACE_STYLES, type FontId, type SurfaceId } from '@/lib/surfaces'
import FormattedText from '@/components/FormattedText'
import LogoMark from '@/components/LogoMark'
import SharedThoughtCta from '@/components/SharedThoughtCta'

export const dynamic = 'force-dynamic'

const getSharedThought = cache(async (id: string) => {
  const supabase = await createClient()
  const { data: thought } = await supabase
    .from('public_thoughts')
    .select('id, content, surface, font, echo_count, reply_count, created_at')
    .eq('id', id)
    .maybeSingle()

  if (thought) {
    return { thought, isSoftDeleted: false }
  }

  // Only hit the base thoughts table when public_thoughts returns null
  // to distinguish a user soft-delete (404) from a midnight wipe.
  const admin = createAdminClient()
  const { data: statusRow } = await admin
    .from('thoughts')
    .select('deleted_at')
    .eq('id', id)
    .maybeSingle()

  return {
    thought: null,
    isSoftDeleted: Boolean(statusRow?.deleted_at),
  }
})

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  if (!isValidUuid(id)) {
    return {
      title: 'Not found - kyt',
      description: 'Everything on kyt vanishes every 24 hours. Join the current cycle.',
      robots: { index: false, follow: true },
    }
  }

  const { thought, isSoftDeleted } = await getSharedThought(id)

  if (isSoftDeleted) {
    return {
      title: 'Not found - kyt',
      description: 'Everything on kyt vanishes every 24 hours. Join the current cycle.',
      robots: { index: false, follow: true },
    }
  }

  if (!thought) {
    return {
      title: 'Thought wiped - kyt',
      description: 'Everything on kyt vanishes every 24 hours. Join the current cycle.',
      robots: { index: false, follow: true },
    }
  }

  const snippet = stripInlineFormat(thought.content).slice(0, 120)
  return {
    title: `"${snippet}" - kyt`,
    description: 'Anonymous thought. Vanishes at 00:00 UTC. Key yours before the wipe.',
    robots: { index: false, follow: true },
  }
}

export default async function SharedThoughtPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ ref?: string | string[] }>
}) {
  const { id } = await params
  if (!isValidUuid(id)) {
    notFound()
  }

  const [resolvedSearchParams, reqHeaders, { thought, isSoftDeleted }] =
    await Promise.all([searchParams, headers(), getSharedThought(id)])

  if (isSoftDeleted) {
    notFound()
  }

  const rawRef = Array.isArray(resolvedSearchParams.ref)
    ? resolvedSearchParams.ref[0]
    : resolvedSearchParams.ref
  const refSource = normalizeRef(rawRef)
  const referrerDomain = extractReferrerDomain(
    reqHeaders.get('referer'),
    reqHeaders.get('host')
  )
  const userAgent = reqHeaders.get('user-agent')
  const isPrefetch =
    reqHeaders.get('purpose') === 'prefetch' ||
    Boolean(reqHeaders.get('next-router-prefetch'))

  if (thought && !isPrefetch && !isPreviewBot(userAgent)) {
    const thoughtId = thought.id
    after(async () => {
      try {
        const admin = createAdminClient()
        const { error: viewError } = await admin.from('link_clicks').insert({
          thought_id: thoughtId,
          ref: refSource,
          referrer_domain: referrerDomain,
          event_type: 'view',
        })
        if (viewError) {
          console.error('[kyt] Track link view error:', viewError)
        }
      } catch (err) {
        console.error('[kyt] Track link view exception:', err)
      }
    })
  }

  if (!thought) {
    return (
      <main className="flex-1 min-w-0 w-full max-w-md mx-auto px-5 pt-[calc(3rem+env(safe-area-inset-top))] pb-12 md:py-12 flex flex-col justify-between">
        <Link href="/" className="inline-flex items-center w-fit">
          <LogoMark aria-label="kyt" className="h-6 w-auto text-zinc-950 dark:text-white" />
        </Link>

        <div className="rounded-2xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-8 text-center space-y-4">
          <Flame className="w-6 h-6 mx-auto text-amber-600 dark:text-amber-400" />
          <div className="space-y-1.5">
            <h1 className="text-lg font-semibold text-zinc-950 dark:text-white">
              This thought burned in the 24h wipe.
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Every post on kyt vanishes at 00:00 UTC. Jump into today&apos;s live board before it
              resets again.
            </p>
          </div>
          <SharedThoughtCta
            thoughtId={null}
            refSource={refSource}
            referrerDomain={referrerDomain}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 font-mono text-xs font-semibold transition"
          >
            Enter live board <ArrowRight className="w-3.5 h-3.5" />
          </SharedThoughtCta>
        </div>

        <p className="font-mono text-[11px] text-center text-zinc-500 dark:text-zinc-600">
          key your thoughts · wipes every 24h
        </p>
      </main>
    )
  }

  const styles = SURFACE_STYLES[thought.surface as SurfaceId] ?? SURFACE_STYLES.obsidian
  const fontClass = FONT_CLASS[thought.font as FontId] ?? FONT_CLASS.clean

  return (
    <main className="flex-1 min-w-0 w-full max-w-md mx-auto px-5 pt-[calc(2rem+env(safe-area-inset-top))] pb-8 md:py-8 flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <Link href="/" className="inline-flex items-center">
          <LogoMark aria-label="kyt" className="h-6 w-auto text-zinc-950 dark:text-white" />
        </Link>
        <span className="font-mono text-[11px] px-2.5 py-1 rounded-full bg-white border border-stone-200 text-zinc-600 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400">
          live · wipes at 00:00 UTC
        </span>
      </div>

      <div className="space-y-5 my-auto min-w-0 max-w-full">
        <article
          className={`min-w-0 max-w-full rounded-2xl border p-5 space-y-4 shadow-sm dark:shadow-none ${styles.card}`}
        >
          <p className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${fontClass}`}>
            <FormattedText text={thought.content} />
          </p>
          <div
            className={`pt-3 border-t flex items-center justify-between font-mono text-xs ${styles.divider} ${styles.muted}`}
          >
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5" /> {thought.echo_count}
              </span>
              <span className="flex items-center gap-1.5">
                <MessageCircle className="w-3.5 h-3.5" /> {thought.reply_count}
              </span>
            </div>
            <span>anonymous</span>
          </div>
        </article>

        <SharedThoughtCta
          thoughtId={thought.id}
          refSource={refSource}
          referrerDomain={referrerDomain}
          className="w-full py-3.5 px-4 rounded-2xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 font-mono text-xs font-semibold flex items-center justify-center gap-2 transition"
        >
          Echo, reply, or key yours on the live board
          <ArrowRight className="w-4 h-4" />
        </SharedThoughtCta>
      </div>

      <p className="font-mono text-[11px] text-center text-zinc-500 dark:text-zinc-600">
        anonymous publicly · saved in your private vault
      </p>
    </main>
  )
}