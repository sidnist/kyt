'use client'

import { useState } from 'react'
import {
  Heart,
  MessageCircle,
  MoreHorizontal,
  Flag,
  Ban,
  Share2,
  Sparkles,
  Trash2,
  Trophy,
  Waves,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { FONT_CLASS, SURFACE_STYLES, type FontId, type SurfaceId } from '@/lib/surfaces'
import { FREQUENCY_MAP, type FrequencyId } from '@/lib/frequencies'
import {
  THOUGHT_TAG_META,
  getThoughtTagBadgeClass,
  type ThoughtTagId,
} from '@/lib/tags'
import type { PublicThought } from '@/lib/types'
import FormattedText from './FormattedText'

const TAG_ICONS: Record<ThoughtTagId, LucideIcon> = {
  surviving: Trophy,
  amplified: Zap,
  resonating: Waves,
  sparking: Sparkles,
}

function timeAgo(iso: string) {
  const mins = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000))
  if (mins < 60) return `${mins}m`
  return `${Math.floor(mins / 60)}h`
}

export default function ThoughtCard({
  thought,
  tag,
  onRequireAuth,
  onOpenReplies,
  onShare,
  onEchoChange,
  onDelete,
  onBlocked,
}: {
  thought: PublicThought
  tag?: ThoughtTagId | null
  onRequireAuth: (action: () => void) => void
  onOpenReplies: (thought: PublicThought) => void
  onShare: (thought: PublicThought) => void
  onEchoChange: (thoughtId: string, echoed: boolean, echoCount: number) => void
  onDelete: (thoughtId: string) => void
  onBlocked: (thoughtId: string) => void
}) {
  const [echoPending, setEchoPending] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [reported, setReported] = useState(false)

  const surfaceId: SurfaceId = SURFACE_STYLES[thought.surface as SurfaceId]
    ? (thought.surface as SurfaceId)
    : 'obsidian'
  const styles = SURFACE_STYLES[surfaceId]
  const fontClass = FONT_CLASS[thought.font as FontId] ?? FONT_CLASS.clean
  const freqLabel =
    FREQUENCY_MAP[thought.frequency as FrequencyId]?.label ?? '#daily-prompt'
  const tagMeta = tag ? THOUGHT_TAG_META[tag] : null
  const TagIcon = tag ? TAG_ICONS[tag] : null

  function handleEcho() {
    if (echoPending) return

    if (
      process.env.NODE_ENV === 'development' &&
      thought.id.startsWith('dev-mock-')
    ) {
      const nextEchoed = !thought.has_echoed
      const nextCount = Math.max(0, thought.echo_count + (nextEchoed ? 1 : -1))
      onEchoChange(thought.id, nextEchoed, nextCount)
      return
    }

    onRequireAuth(async () => {
      const prevEchoed = thought.has_echoed
      const prevCount = thought.echo_count
      const optimisticEchoed = !prevEchoed
      const optimisticCount = Math.max(0, prevCount + (prevEchoed ? -1 : 1))

      setEchoPending(true)
      onEchoChange(thought.id, optimisticEchoed, optimisticCount)

      const supabase = createClient()
      const { data, error } = await supabase.rpc('toggle_echo', {
        p_thought_id: thought.id,
      })

      if (error) {
        onEchoChange(thought.id, prevEchoed, prevCount)
      } else if (data) {
        onEchoChange(thought.id, Boolean(data.echoed), Number(data.echo_count))
      }

      setEchoPending(false)
    })
  }

  async function handleDelete() {
    if (deleting) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/thoughts/${encodeURIComponent(thought.id)}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        setMenuOpen(false)
        setConfirmDelete(false)
        onDelete(thought.id)
      }
    } finally {
      setDeleting(false)
    }
  }

  function handleReport() {
    onRequireAuth(async () => {
      setMenuOpen(false)
      const supabase = createClient()
      await supabase.rpc('report_content', {
        p_thought_id: thought.id,
        p_reason: 'inappropriate',
      })
      setReported(true)
    })
  }

  function handleBlock() {
    onRequireAuth(async () => {
      setMenuOpen(false)
      const supabase = createClient()
      await supabase.rpc('block_thought_author', {
        p_thought_id: thought.id,
      })
      onBlocked(thought.id)
    })
  }

  return (
    <article
      className={`relative min-w-0 max-w-full rounded-2xl border p-4 space-y-3.5 shadow-sm dark:shadow-none transition ${styles.card} ${
        thought.echo_count >= 50 ? 'ring-1 ring-amber-400/40' : ''
      }`}
    >
      {/* Top badges: frequency + traction tag / yours */}
      <div className="flex items-center flex-wrap gap-1.5 font-mono text-[10px] tracking-wider">
        <span className={`px-2 py-0.5 rounded-full border ${styles.badge}`}>
          {freqLabel}
        </span>
        {tag && tagMeta && TagIcon && (
          <span
            title={tagMeta.title}
            className={`font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border inline-flex items-center gap-1 shrink-0 ${getThoughtTagBadgeClass(
              tag,
              surfaceId
            )}`}
          >
            <TagIcon className="w-3 h-3" />
            {tagMeta.label}
          </span>
        )}
        {thought.is_mine && (
          <span className={`px-2 py-0.5 rounded-full border uppercase ${styles.badge}`}>
            yours · in vault
          </span>
        )}
        {reported && <span className="text-rose-500 uppercase">reported</span>}
      </div>

      <p className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${fontClass}`}>
        <FormattedText text={thought.content} />
      </p>

      {/* Footer actions */}
      <div
        className={`pt-3 border-t flex items-center justify-between font-mono text-xs ${styles.divider} ${styles.muted}`}
      >
        <div className="flex items-center gap-4">
          <button
            type="button"
            disabled={echoPending}
            onClick={handleEcho}
            className={`flex items-center gap-1.5 transition cursor-pointer ${
              thought.has_echoed ? 'text-rose-500 font-semibold' : 'hover:opacity-80'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${thought.has_echoed ? 'fill-current' : ''}`} />
            <span>{thought.echo_count}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenReplies(thought)}
            className="flex items-center gap-1.5 hover:opacity-80 transition cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>{thought.reply_count}</span>
          </button>

          <button
            type="button"
            onClick={() => onShare(thought)}
            className="flex items-center gap-1.5 hover:opacity-80 transition cursor-pointer"
            aria-label="Share thought"
          >
            <Share2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-[11px]">{timeAgo(thought.created_at)}</span>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setMenuOpen((o) => !o)
                setConfirmDelete(false)
              }}
              className="p-1 rounded hover:bg-black/10 cursor-pointer"
              aria-label="Post options"
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 bottom-7 z-20 w-44 rounded-xl bg-white text-zinc-900 border border-stone-200 shadow-lg dark:bg-[#111114] dark:text-zinc-100 dark:border-zinc-800 py-1 text-xs font-mono">
                {thought.is_mine ? (
                  confirmDelete ? (
                    <div className="px-3 py-2 space-y-2">
                      <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                        Delete from feed & vault?
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="flex-1 py-1 rounded bg-stone-100 text-zinc-700 hover:bg-stone-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 text-[11px] cursor-pointer"
                        >
                          cancel
                        </button>
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={handleDelete}
                          className="flex-1 py-1 rounded bg-rose-600 text-white text-[11px] font-medium cursor-pointer disabled:opacity-50"
                        >
                          {deleting ? '...' : 'delete'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="w-full px-3 py-2 flex items-center gap-2 hover:bg-stone-100 dark:hover:bg-zinc-800 text-rose-600 dark:text-rose-400 text-left cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete post
                    </button>
                  )
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleReport}
                      className="w-full px-3 py-2 flex items-center gap-2 hover:bg-stone-100 dark:hover:bg-zinc-800 text-left cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      Report post
                    </button>
                    <button
                      type="button"
                      onClick={handleBlock}
                      className="w-full px-3 py-2 flex items-center gap-2 hover:bg-stone-100 dark:hover:bg-zinc-800 text-rose-600 dark:text-rose-400 text-left cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      Block author
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}