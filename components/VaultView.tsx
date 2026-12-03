'use client'

import { useMemo, useState } from 'react'
import { Heart, Lock, MessageCircle, Trash2, Trophy } from 'lucide-react'
import { FONT_CLASS, SURFACE_STYLES, type FontId, type SurfaceId } from '@/lib/surfaces'
import { FREQUENCY_MAP, type FrequencyId } from '@/lib/frequencies'
import type { Survivor, VaultThought } from '@/lib/types'
import MasonryColumns, { estimateThoughtHeight } from './MasonryColumns'
import FormattedText from './FormattedText'

function estimateVaultCardHeight(thought: VaultThought) {
  return estimateThoughtHeight({ content: thought.content, font: thought.font })
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

export default function VaultView({
  isSignedIn,
  vaultThoughts,
  survivors,
  onOpenAuth,
  onDeleted,
}: {
  isSignedIn: boolean
  vaultThoughts: VaultThought[]
  survivors: Survivor[]
  onOpenAuth: () => void
  onDeleted: (thoughtId: string) => void
}) {
  const [subTab, setSubTab] = useState<'mine' | 'survivors'>(
    isSignedIn ? 'mine' : 'survivors'
  )
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const stats = useMemo(() => {
    const totalEchoes = vaultThoughts.reduce((sum, t) => sum + t.echo_count, 0)
    return { count: vaultThoughts.length, totalEchoes }
  }, [vaultThoughts])

  async function handleDelete(thoughtId: string) {
    setDeletingId(thoughtId)
    try {
      const res = await fetch(`/api/thoughts/${encodeURIComponent(thoughtId)}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        onDeleted(thoughtId)
      }
    } finally {
      setDeletingId(null)
      setConfirmId(null)
    }
  }

  return (
    <div className="space-y-5 min-w-0 max-w-full">
      {/* Segmented Switcher */}
      <div className="grid grid-cols-2 max-w-md p-1 rounded-xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800/80 font-mono text-xs">
        <button
          type="button"
          onClick={() => setSubTab('mine')}
          className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer ${
            subTab === 'mine'
              ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-white font-medium'
              : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          My Vault ({vaultThoughts.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('survivors')}
          className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer ${
            subTab === 'survivors'
              ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-white font-medium'
              : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
          }`}
        >
          <Trophy className="w-3.5 h-3.5" />
          Survivors ({survivors.length})
        </button>
      </div>

      {subTab === 'mine' ? (
        !isSignedIn ? (
          <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-7 text-center space-y-3 max-w-md">
            <Lock className="w-5 h-5 mx-auto text-zinc-500" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                Your Private Vault
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Everything vanishes publicly after 24 hours, but your own thoughts stay
                archived here privately.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 rounded-full bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 font-mono text-xs font-semibold transition cursor-pointer"
            >
              Sign in with Google
            </button>
          </div>
        ) : (
          <>
            {/* Quiet Private Stats */}
            <div className="grid grid-cols-2 max-w-md gap-2.5">
              <div className="rounded-xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800/80 p-3">
                <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Thoughts Keyed
                </p>
                <p className="font-mono text-lg font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
                  {stats.count}
                </p>
              </div>
              <div className="rounded-xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800/80 p-3">
                <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Private Echoes
                </p>
                <p className="font-mono text-lg font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
                  {stats.totalEchoes}
                </p>
              </div>
            </div>

            {vaultThoughts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white/60 dark:bg-transparent p-8 text-center space-y-1.5">
                <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
                  Vault is empty
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  Every thought you post automatically saves here—even after the board wipes.
                </p>
              </div>
            ) : (
              <MasonryColumns
                items={vaultThoughts}
                estimateHeight={estimateVaultCardHeight}
                renderItem={(t) => {
                  const styles =
                    SURFACE_STYLES[t.surface as SurfaceId] ?? SURFACE_STYLES.obsidian
                  const fontClass = FONT_CLASS[t.font as FontId] ?? FONT_CLASS.clean
                  const freqLabel =
                    FREQUENCY_MAP[t.frequency as FrequencyId]?.label ?? '#daily-prompt'

                  return (
                    <article
                      className={`min-w-0 max-w-full rounded-2xl border p-4 space-y-3 shadow-sm dark:shadow-none ${styles.card}`}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-wider">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`px-2 py-0.5 rounded-full border uppercase ${styles.badge}`}>
                            Cycle #{String(t.cycle_number).padStart(3, '0')} ·{' '}
                            {formatDate(t.created_at)}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full border ${styles.badge}`}>
                            {freqLabel}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded-full border uppercase ${
                            t.is_live
                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                              : styles.badge
                          }`}
                        >
                          {t.is_live ? 'live' : 'wiped'}
                        </span>
                      </div>

                      <p className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${fontClass}`}>
                        <FormattedText text={t.content} />
                      </p>

                      <div
                        className={`pt-2.5 border-t flex items-center justify-between font-mono text-xs ${styles.divider} ${styles.muted}`}
                      >
                        <div className="flex items-center gap-3.5">
                          <span className="flex items-center gap-1">
                            <Heart className="w-3.5 h-3.5" />
                            {t.echo_count}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageCircle className="w-3.5 h-3.5" />
                            {t.reply_count}
                          </span>
                        </div>

                        {confirmId === t.id ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmId(null)}
                              className="text-[11px] underline cursor-pointer"
                            >
                              cancel
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === t.id}
                              onClick={() => handleDelete(t.id)}
                              className="px-2 py-0.5 rounded bg-rose-600 text-white text-[11px] font-medium cursor-pointer disabled:opacity-50"
                            >
                              {deletingId === t.id ? 'deleting...' : 'confirm delete'}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmId(t.id)}
                            className="flex items-center gap-1 text-[11px] hover:text-rose-500 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            delete
                          </button>
                        )}
                      </div>
                    </article>
                  )
                }}
              />
            )}
          </>
        )
      ) : survivors.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white/60 dark:bg-transparent p-8 text-center space-y-2">
          <Trophy className="w-5 h-5 mx-auto text-amber-600/80 dark:text-amber-400/70" />
          <p className="font-mono text-xs uppercase tracking-widest text-zinc-600 dark:text-zinc-400">
            No survivors yet
          </p>
          <p className="text-xs text-zinc-500 leading-relaxed">
            When the current cycle wipes at 00:00 UTC, the highest-echoed thought will be
            immortalized here forever.
          </p>
        </div>
      ) : (
        <MasonryColumns
          items={survivors}
          estimateHeight={estimateThoughtHeight}
          renderItem={(s) => {
            const styles =
              SURFACE_STYLES[s.surface as SurfaceId] ?? SURFACE_STYLES.obsidian
            const fontClass = FONT_CLASS[s.font as FontId] ?? FONT_CLASS.clean
            const freqLabel =
              FREQUENCY_MAP[s.frequency as FrequencyId]?.label ?? '#daily-prompt'

            return (
              <article
                className={`min-w-0 max-w-full rounded-2xl border p-4 space-y-3 shadow-sm dark:shadow-none ring-1 ring-amber-400/30 ${styles.card}`}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-wider">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border uppercase ${styles.badge}`}
                    >
                      <Trophy className="w-2.5 h-2.5" />
                      Cycle #{String(s.cycle_number).padStart(3, '0')} Survivor
                    </span>
                    <span className={`px-2 py-0.5 rounded-full border ${styles.badge}`}>
                      {freqLabel}
                    </span>
                  </div>
                  <span className={styles.muted}>{formatDate(s.archived_at)}</span>
                </div>

                <p className={`font-mono text-[11px] leading-snug break-words [overflow-wrap:anywhere] ${styles.muted}`}>
                  Prompt: “{s.prompt}”
                </p>

                <p className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${fontClass}`}>
                  <FormattedText text={s.content} />
                </p>

                <div
                  className={`pt-2.5 border-t flex items-center justify-between font-mono text-xs ${styles.divider} ${styles.muted}`}
                >
                  <span className="flex items-center gap-1.5 text-amber-500 font-medium">
                    <Heart className="w-3.5 h-3.5 fill-current" />
                    {s.echo_count} echoes
                  </span>
                  <span>immortalized</span>
                </div>
              </article>
            )
          }}
        />
      )}
    </div>
  )
}