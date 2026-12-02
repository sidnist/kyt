'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUp,
  Check,
  Flag,
  Ghost,
  ListPlus,
  Radio,
  RefreshCw,
  Shield,
  Trash2,
} from 'lucide-react'

export type AdminModLog = {
  id: string
  author_id: string
  content_type: 'thought' | 'reply'
  thought_id: string | null
  reply_id: string | null
  content: string
  decision: 'quarantine' | 'block'
  triggered_category: string
  max_score: number
  created_at: string
}

export type AdminReport = {
  id: string
  thought_id: string | null
  reason: string
  created_at: string
  thought_content: string | null
  thought_author_id: string | null
}

export type AdminLiveThought = {
  id: string
  author_id: string
  content: string
  frequency: string
  echo_count: number
  reply_count: number
  is_hidden: boolean
  created_at: string
  is_shadowbanned: boolean
}

export type AdminPrompt = {
  id: number
  prompt: string
  sort_order: number
  used_at: string | null
}

export type AdminFlaggedUser = {
  user_id: string
  reason: string | null
  updated_at: string
}

function shortId(id: string) {
  return id.slice(0, 8)
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function AdminConsole({
  adminEmail,
  cycleNumber,
  activePrompt,
  initialLogs,
  initialReports,
  initialLiveThoughts,
  initialPrompts,
  initialShadowbanned,
}: {
  adminEmail: string
  cycleNumber: number
  activePrompt: string
  initialLogs: AdminModLog[]
  initialReports: AdminReport[]
  initialLiveThoughts: AdminLiveThought[]
  initialPrompts: AdminPrompt[]
  initialShadowbanned: AdminFlaggedUser[]
}) {
  const router = useRouter()
  const [tab, setTab] = useState<'queue' | 'live' | 'prompts' | 'users'>('queue')
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [bulkText, setBulkText] = useState('')

  const upcomingPrompts = initialPrompts.filter((p) => !p.used_at)
  const usedPrompts = initialPrompts.filter((p) => Boolean(p.used_at))
  const queueCount = initialLogs.length + initialReports.length

  async function runModAction(key: string, payload: Record<string, unknown>, okMessage: string) {
    setBusyKey(key)
    setFeedback(null)
    try {
      const res = await fetch('/api/admin/moderation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) {
        setFeedback(data.error ?? 'Action failed.')
        return
      }
      setFeedback(okMessage)
      router.refresh()
    } catch {
      setFeedback('Network error.')
    } finally {
      setBusyKey(null)
    }
  }

  async function handleAddPrompts() {
    if (!bulkText.trim() || busyKey) return
    setBusyKey('add-prompts')
    setFeedback(null)
    try {
      const res = await fetch('/api/admin/prompts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompts: bulkText }),
      })
      const data = await res.json()
      if (!res.ok) {
        setFeedback(data.error ?? 'Could not add prompts.')
        return
      }
      setBulkText('')
      setFeedback(`Added ${data.prompts?.length ?? 0} prompt(s) to the queue.`)
      router.refresh()
    } catch {
      setFeedback('Network error.')
    } finally {
      setBusyKey(null)
    }
  }

  async function handlePinPrompt(id: number) {
    setBusyKey(`pin-${id}`)
    setFeedback(null)
    try {
      const res = await fetch('/api/admin/prompts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action: 'pin_next' }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setFeedback(data.error ?? 'Could not pin prompt.')
        return
      }
      setFeedback('Prompt pinned to run next at 00:00 UTC.')
      router.refresh()
    } finally {
      setBusyKey(null)
    }
  }

  async function handleDeletePrompt(id: number) {
    setBusyKey(`del-prompt-${id}`)
    setFeedback(null)
    try {
      const res = await fetch(`/api/admin/prompts?id=${id}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setFeedback(data.error ?? 'Could not delete prompt.')
        return
      }
      setFeedback('Prompt removed from queue.')
      router.refresh()
    } finally {
      setBusyKey(null)
    }
  }

  return (
    <div className="flex-1 w-full max-w-6xl mx-auto flex flex-col bg-[#FAF9F6] dark:bg-[#09090B] lg:border-x lg:border-stone-200/90 dark:lg:border-zinc-900">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 dark:bg-[#09090B]/95 backdrop-blur-md border-b border-stone-200/90 dark:border-zinc-900 px-4 lg:px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <a
            href="/"
            className="p-1.5 rounded-lg bg-white border border-stone-200 text-zinc-600 hover:text-zinc-950 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-white transition"
            aria-label="Back to kyt"
          >
            <ArrowLeft className="w-4 h-4" />
          </a>
          <div>
            <div className="flex items-center gap-1.5 font-mono text-sm font-semibold text-zinc-950 dark:text-white">
              <Shield className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              kyt admin
            </div>
            <p className="font-mono text-[10px] text-zinc-500">{adminEmail}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => router.refresh()}
          className="px-3 py-1.5 rounded-lg bg-white border border-stone-200 text-zinc-600 hover:text-zinc-950 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-white font-mono text-xs flex items-center gap-1.5 transition cursor-pointer"
          aria-label="Refresh admin data"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">refresh</span>
        </button>
      </header>

      <main className="flex-1 px-4 lg:px-8 py-5 space-y-5 pb-12">
        {/* Top Row: Active Cycle + Tab Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <section className="flex-1 rounded-2xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800/80 p-3.5 space-y-1">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              <span>Active Cycle #{String(cycleNumber).padStart(3, '0')}</span>
              <span className="text-emerald-700 dark:text-emerald-400">
                {upcomingPrompts.length} prompts queued
              </span>
            </div>
            <p className="text-xs md:text-sm text-zinc-900 dark:text-zinc-200 leading-relaxed">
              {activePrompt}
            </p>
          </section>

          <div className="grid grid-cols-4 lg:w-[440px] shrink-0 p-1 rounded-xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800/80 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => setTab('queue')}
              className={`py-2.5 rounded-lg transition cursor-pointer ${
                tab === 'queue'
                  ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-white font-medium'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
              }`}
            >
              queue ({queueCount})
            </button>
            <button
              type="button"
              onClick={() => setTab('live')}
              className={`py-2.5 rounded-lg transition cursor-pointer ${
                tab === 'live'
                  ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-white font-medium'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
              }`}
            >
              live ({initialLiveThoughts.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('prompts')}
              className={`py-2.5 rounded-lg transition cursor-pointer ${
                tab === 'prompts'
                  ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-white font-medium'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
              }`}
            >
              prompts
            </button>
            <button
              type="button"
              onClick={() => setTab('users')}
              className={`py-2.5 rounded-lg transition cursor-pointer ${
                tab === 'users'
                  ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-white font-medium'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
              }`}
            >
              ghost ({initialShadowbanned.length})
            </button>
          </div>
        </div>

        {feedback && (
          <div className="rounded-xl bg-white border border-stone-300 text-zinc-800 dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-200 px-3.5 py-2.5 font-mono text-xs">
            {feedback}
          </div>
        )}

        {/* TAB 1: MODERATION & REPORTS QUEUE (2-Column on Desktop) */}
        {tab === 'queue' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Open User Reports */}
            <section className="space-y-3">
              <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                <Flag className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                User Reports ({initialReports.length})
              </div>

              {initialReports.length === 0 ? (
                <p className="rounded-xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white/60 dark:bg-transparent p-6 text-center font-mono text-xs text-zinc-500">
                  No open user reports.
                </p>
              ) : (
                initialReports.map((r) => (
                  <article
                    key={r.id}
                    className="rounded-2xl bg-white dark:bg-[#111114] border border-stone-200 dark:border-zinc-800 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] text-zinc-500">
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-900 border border-amber-600/35 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 uppercase">
                        report: {r.reason}
                      </span>
                      <span>{formatTime(r.created_at)}</span>
                    </div>

                    <p className="text-sm text-zinc-900 dark:text-zinc-100 leading-relaxed break-words">
                      {r.thought_content ?? '[Thought already deleted]'}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px]">
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          runModAction(
                            `resolve-${r.id}`,
                            { action: 'resolve_report', reportId: r.id },
                            'Report dismissed.'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-stone-100 border border-stone-200 text-zinc-800 hover:bg-stone-200 dark:bg-zinc-800 dark:border-transparent dark:text-zinc-200 dark:hover:bg-zinc-700 cursor-pointer disabled:opacity-40"
                      >
                        dismiss
                      </button>

                      {r.thought_id && (
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() =>
                            runModAction(
                              `nuke-rep-${r.id}`,
                              { action: 'nuke_thought', thoughtId: r.thought_id },
                              'Thought deleted and report resolved.'
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-300 text-rose-700 hover:bg-rose-100 dark:bg-rose-600/20 dark:border-rose-500/40 dark:text-rose-300 dark:hover:bg-rose-600/30 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="w-3 h-3" />
                          nuke post
                        </button>
                      )}

                      {r.thought_author_id && (
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() => {
                            if (!r.thought_author_id) return
                            runModAction(
                              `ghost-rep-${r.id}`,
                              {
                                action: 'shadowban',
                                userId: r.thought_author_id,
                                reason: `Reported: ${r.reason}`,
                              },
                              `Shadowbanned user ${shortId(r.thought_author_id)}.`
                            )
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-purple-50 border border-purple-300 text-purple-800 hover:bg-purple-100 dark:bg-purple-600/20 dark:border-purple-500/40 dark:text-purple-300 dark:hover:bg-purple-600/30 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                        >
                          <Ghost className="w-3 h-3" />
                          shadowban
                        </button>
                      )}
                    </div>
                  </article>
                ))
              )}
            </section>

            {/* OpenAI Moderation Logs */}
            <section className="space-y-3">
              <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                Filter Queue ({initialLogs.length})
              </div>

              {initialLogs.length === 0 ? (
                <p className="rounded-xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white/60 dark:bg-transparent p-6 text-center font-mono text-xs text-zinc-500">
                  No unreviewed filter events.
                </p>
              ) : (
                initialLogs.map((log) => (
                  <article
                    key={log.id}
                    className="rounded-2xl bg-white dark:bg-[#111114] border border-stone-200 dark:border-zinc-800 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-full border uppercase ${
                            log.decision === 'quarantine'
                              ? 'bg-amber-500/15 text-amber-900 border-amber-600/35 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
                              : 'bg-rose-500/15 text-rose-800 border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30'
                          }`}
                        >
                          {log.decision} · {log.content_type}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-stone-100 border border-stone-200 text-zinc-700 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-300">
                          {log.triggered_category} ({log.max_score.toFixed(2)})
                        </span>
                      </div>
                      <span className="text-zinc-500 shrink-0">{shortId(log.author_id)}</span>
                    </div>

                    <p className="text-sm text-zinc-900 dark:text-zinc-100 leading-relaxed break-words">
                      {log.content}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px]">
                      {log.decision === 'quarantine' && (log.thought_id || log.reply_id) && (
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() =>
                            runModAction(
                              `approve-${log.id}`,
                              { action: 'approve_log', logId: log.id },
                              'Approved and published live.'
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/12 border border-emerald-600/35 text-emerald-800 hover:bg-emerald-500/20 dark:bg-emerald-600/20 dark:border-emerald-500/40 dark:text-emerald-300 dark:hover:bg-emerald-600/30 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                        >
                          <Check className="w-3 h-3" />
                          approve
                        </button>
                      )}

                      {log.decision === 'quarantine' && log.thought_id && (
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() =>
                            runModAction(
                              `nuke-log-${log.id}`,
                              {
                                action: 'nuke_thought',
                                thoughtId: log.thought_id,
                                logId: log.id,
                              },
                              'Quarantined thought deleted.'
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-300 text-rose-700 hover:bg-rose-100 dark:bg-rose-600/20 dark:border-rose-500/40 dark:text-rose-300 dark:hover:bg-rose-600/30 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="w-3 h-3" />
                          nuke
                        </button>
                      )}

                      {log.decision === 'quarantine' && log.reply_id && (
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() =>
                            runModAction(
                              `nuke-reply-${log.id}`,
                              {
                                action: 'nuke_reply',
                                replyId: log.reply_id,
                                logId: log.id,
                              },
                              'Quarantined reply deleted.'
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-300 text-rose-700 hover:bg-rose-100 dark:bg-rose-600/20 dark:border-rose-500/40 dark:text-rose-300 dark:hover:bg-rose-600/30 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="w-3 h-3" />
                          nuke reply
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          runModAction(
                            `dismiss-${log.id}`,
                            { action: 'dismiss_log', logId: log.id },
                            'Marked reviewed.'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-stone-100 border border-stone-200 text-zinc-800 hover:bg-stone-200 dark:bg-zinc-800 dark:border-transparent dark:text-zinc-300 dark:hover:bg-zinc-700 cursor-pointer disabled:opacity-40"
                      >
                        mark reviewed
                      </button>

                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          runModAction(
                            `ghost-log-${log.id}`,
                            {
                              action: 'shadowban',
                              userId: log.author_id,
                              reason: `Filter ${log.triggered_category} (${log.max_score.toFixed(2)})`,
                            },
                            `Shadowbanned user ${shortId(log.author_id)}.`
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-purple-50 border border-purple-300 text-purple-800 hover:bg-purple-100 dark:bg-purple-600/20 dark:border-purple-500/40 dark:text-purple-300 dark:hover:bg-purple-600/30 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                      >
                        <Ghost className="w-3 h-3" />
                        shadowban
                      </button>
                    </div>
                  </article>
                ))
              )}
            </section>
          </div>
        )}

        {/* TAB 2: LIVE FEED MONITOR (3-Column Grid on Desktop) */}
        {tab === 'live' && (
          <section className="space-y-3">
            <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              <Radio className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              Live Cycle Posts ({initialLiveThoughts.length})
            </div>

            {initialLiveThoughts.length === 0 ? (
              <p className="rounded-xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white/60 dark:bg-transparent p-6 text-center font-mono text-xs text-zinc-500">
                No thoughts in the current cycle yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 items-start">
                {initialLiveThoughts.map((t) => (
                  <article
                    key={t.id}
                    className="rounded-2xl bg-white dark:bg-[#111114] border border-stone-200 dark:border-zinc-800 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-full bg-stone-100 border border-stone-200 text-zinc-700 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-300">
                          #{t.frequency}
                        </span>
                        <span className="text-zinc-500">user {shortId(t.author_id)}</span>
                        {t.is_hidden && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-900 border border-amber-600/35 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30">
                            hidden
                          </span>
                        )}
                        {t.is_shadowbanned && (
                          <span className="px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-800 border border-purple-500/35 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30">
                            ghosted
                          </span>
                        )}
                      </div>
                      <span className="text-zinc-500 shrink-0">
                        {t.echo_count}e · {t.reply_count}r
                      </span>
                    </div>

                    <p className="text-sm text-zinc-900 dark:text-zinc-100 leading-relaxed break-words">
                      {t.content}
                    </p>

                    <div className="flex items-center gap-2 pt-1 font-mono text-[11px]">
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          runModAction(
                            `nuke-live-${t.id}`,
                            { action: 'nuke_thought', thoughtId: t.id },
                            'Live thought deleted.'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-300 text-rose-700 hover:bg-rose-100 dark:bg-rose-600/20 dark:border-rose-500/40 dark:text-rose-300 dark:hover:bg-rose-600/30 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                      >
                        <Trash2 className="w-3 h-3" />
                        nuke
                      </button>

                      {!t.is_shadowbanned && (
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() =>
                            runModAction(
                              `ghost-live-${t.id}`,
                              {
                                action: 'shadowban',
                                userId: t.author_id,
                                reason: 'Shadowbanned from live feed',
                              },
                              `Shadowbanned user ${shortId(t.author_id)}.`
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-purple-50 border border-purple-300 text-purple-800 hover:bg-purple-100 dark:bg-purple-600/20 dark:border-purple-500/40 dark:text-purple-300 dark:hover:bg-purple-600/30 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                        >
                          <Ghost className="w-3 h-3" />
                          shadowban author
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: PROMPT QUEUE MANAGER (Sticky Left Editor + Right Queue) */}
        {tab === 'prompts' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-5 lg:sticky lg:top-20 rounded-2xl bg-white dark:bg-[#111114] border border-stone-200 dark:border-zinc-800 p-4 space-y-3">
              <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                <ListPlus className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                Bulk Add Prompts (1 per line)
              </div>

              <textarea
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                rows={10}
                placeholder={
                  'What is a quiet win nobody noticed this week?\nWhat advice sounds smart until you actually try it?'
                }
                className="w-full rounded-xl bg-[#FAF9F6] dark:bg-zinc-950 border border-stone-300 dark:border-zinc-800 p-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 outline-none focus:border-zinc-500 dark:focus:border-zinc-600 resize-y"
              />

              <button
                type="button"
                disabled={!bulkText.trim() || busyKey !== null}
                onClick={handleAddPrompts}
                className="w-full py-2.5 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 font-mono text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                {busyKey === 'add-prompts' ? 'adding...' : 'Add to queue'}
              </button>
            </section>

            <div className="lg:col-span-7 space-y-5">
              <section className="space-y-2.5">
                <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  Upcoming Queue ({upcomingPrompts.length})
                </p>

                {upcomingPrompts.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white/60 dark:bg-transparent p-6 text-center font-mono text-xs text-zinc-500">
                    Queue is empty — add prompts on the left before the next wipe.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {upcomingPrompts.map((p, idx) => (
                      <div
                        key={p.id}
                        className="rounded-xl bg-white dark:bg-[#111114] border border-stone-200 dark:border-zinc-800 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          {idx === 0 && (
                            <span className="shrink-0 mt-0.5 font-mono text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-800 border border-emerald-600/30 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30 uppercase">
                              next
                            </span>
                          )}
                          <p className="text-sm text-zinc-900 dark:text-zinc-100 leading-snug">
                            {p.prompt}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 font-mono text-[11px]">
                          {idx > 0 && (
                            <button
                              type="button"
                              disabled={busyKey !== null}
                              onClick={() => handlePinPrompt(p.id)}
                              className="px-2 py-1 rounded-lg bg-stone-100 border border-stone-200 text-zinc-700 hover:text-zinc-950 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-300 dark:hover:text-white flex items-center gap-1 cursor-pointer disabled:opacity-40"
                            >
                              <ArrowUp className="w-3 h-3" />
                              pin next
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyKey !== null}
                            onClick={() => handleDeletePrompt(p.id)}
                            className="px-2 py-1 rounded-lg bg-stone-100 border border-stone-200 text-rose-700 hover:border-rose-400 dark:bg-zinc-900 dark:border-zinc-800 dark:text-rose-400 dark:hover:border-rose-500/40 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                          >
                            <Trash2 className="w-3 h-3" />
                            delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {usedPrompts.length > 0 && (
                <section className="space-y-2">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                    Recently Used ({usedPrompts.length})
                  </p>
                  {usedPrompts.slice(0, 10).map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl bg-[#F4F2EC] dark:bg-zinc-950 border border-stone-200/90 dark:border-zinc-900 p-3 flex items-center justify-between gap-3"
                    >
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">{p.prompt}</p>
                      <p className="font-mono text-[10px] text-zinc-500 dark:text-zinc-600 shrink-0">
                        {p.used_at ? formatTime(p.used_at) : ''}
                      </p>
                    </div>
                  ))}
                </section>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: SHADOWBANNED USERS (2-Column on Desktop) */}
        {tab === 'users' && (
          <section className="space-y-3">
            <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              <Ghost className="w-3.5 h-3.5 text-purple-700 dark:text-purple-400" />
              Shadowbanned Users ({initialShadowbanned.length})
            </div>

            {initialShadowbanned.length === 0 ? (
              <p className="rounded-xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white/60 dark:bg-transparent p-6 text-center font-mono text-xs text-zinc-500">
                No shadowbanned users right now.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
                {initialShadowbanned.map((u) => (
                  <div
                    key={u.user_id}
                    className="rounded-xl bg-white dark:bg-[#111114] border border-stone-200 dark:border-zinc-800 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="font-mono text-xs text-zinc-900 dark:text-zinc-200 truncate">
                        {u.user_id}
                      </p>
                      <p className="font-mono text-[10px] text-zinc-500">
                        {u.reason ?? 'No reason'} · {formatTime(u.updated_at)}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        runModAction(
                          `unban-${u.user_id}`,
                          { action: 'unshadowban', userId: u.user_id },
                          `Unbanned user ${shortId(u.user_id)}.`
                        )
                      }
                      className="shrink-0 px-2.5 py-1.5 rounded-lg bg-stone-100 border border-stone-200 text-zinc-800 hover:bg-stone-200 dark:bg-zinc-800 dark:border-transparent dark:text-zinc-200 dark:hover:bg-zinc-700 font-mono text-[11px] cursor-pointer disabled:opacity-40"
                    >
                      unban
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  )
}