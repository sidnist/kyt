'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  Flag,
  Ghost,
  ListPlus,
  Radio,
  RefreshCw,
  Share2,
  Shield,
  Trash2,
  X,
} from 'lucide-react'
import { isUrgentReportReason } from '@/lib/reports'

export type AdminUserIdentity = {
  id: string | null
  email: string | null
  full_name: string | null
}

export type AdminReportEntry = {
  id: string
  reason: string | null
  created_at: string
  reporter_id: string | null
  reporter_email: string | null
  reporter_name: string | null
}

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
  author: AdminUserIdentity
  reports: AdminReportEntry[]
}

export type AdminReportedItem = {
  key: string
  thought_id: string | null
  thought_content: string | null
  thought_deleted_at: string | null
  latest_reported_at: string
  author: AdminUserIdentity
  reports: AdminReportEntry[]
}

export type AdminLiveThought = {
  id: string
  author_id: string
  content: string
  frequency: string
  echo_count: number
  reply_count: number
  is_hidden: boolean
  deleted_at: string | null
  created_at: string
  is_shadowbanned: boolean
  author: AdminUserIdentity
  reports: AdminReportEntry[]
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
  user: AdminUserIdentity
}

export type AdminCycleStat = {
  cycle_number: number
  prompt: string
  total_thoughts: number
  unique_posters: number
  total_echoes: number
  total_replies: number
  prompt_responses: number
  top_frequency: string | null
  frequency_breakdown: Record<string, number>
  surface_breakdown: Record<string, number>
  font_breakdown: Record<string, number>
  share_count: number
  link_views: number
  board_conversions: number
  captured_at: string
}

export type AdminInsights = {
  funnel: Record<string, number>
  sharesByChannel: Record<string, number>
  clicksByEvent: Record<string, number>
  clicksByRef: Record<string, number>
  topReferrers: { domain: string; count: number }[]
  cycleStats: AdminCycleStat[]
}

function formatPct(part: number, whole: number): string {
  if (whole <= 0) return '0%'
  return `${Math.round((part / whole) * 100)}%`
}

function getTopBreakdownKey(map: Record<string, number>): string | null {
  let bestKey: string | null = null
  let bestCount = 0
  for (const [key, value] of Object.entries(map)) {
    if (typeof value === 'number' && value > bestCount) {
      bestKey = key
      bestCount = value
    }
  }
  return bestKey
}

type UserFilterState = {
  id: string
  label: string
  isEmail: boolean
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

function timeAgo(iso: string) {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000))
  if (diffSec < 60) return 'just now'
  const mins = Math.floor(diffSec / 60)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

function matchesUserFilter(
  filterUserId: string,
  authorId: string | null,
  reports: AdminReportEntry[]
) {
  if (authorId === filterUserId) return true
  return reports.some((r) => r.reporter_id === filterUserId)
}

function PostedByRow({
  author,
  hideEmails,
  copiedId,
  onCopyId,
  onFilterUser,
}: {
  author: AdminUserIdentity
  hideEmails: boolean
  copiedId: string | null
  onCopyId: (id: string) => void
  onFilterUser: (filter: UserFilterState) => void
}) {
  const hasEmail = Boolean(author.email)
  const displayLabel = author.email ?? 'Deleted user'
  const tooltip = author.full_name
    ? `${author.full_name}${author.email ? ` (${author.email})` : ''} - Click to filter`
    : author.id
      ? 'Click to filter by this user'
      : 'Account no longer exists'

  return (
    <div className="min-w-0 flex items-center justify-between gap-2 rounded-lg bg-stone-100/80 dark:bg-zinc-900/70 border border-stone-200/80 dark:border-zinc-800/80 px-2.5 py-1.5 font-mono text-[11px]">
      <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
        <span className="text-[10px] uppercase tracking-wider text-zinc-500 shrink-0">
          Posted by:
        </span>
        {author.id ? (
          <button
            type="button"
            title={tooltip}
            onClick={() =>
              onFilterUser({
                id: author.id!,
                label: author.email ?? shortId(author.id!),
                isEmail: hasEmail,
              })
            }
            className="min-w-0 truncate text-left text-zinc-900 dark:text-zinc-100 hover:underline cursor-pointer"
          >
            <span className={hasEmail && hideEmails ? 'blur-xs select-none' : ''}>
              {displayLabel}
            </span>
          </button>
        ) : (
          <span className="text-zinc-500">{displayLabel}</span>
        )}
        {author.full_name && (
          <span
            className={`text-[10px] text-zinc-500 truncate max-w-[140px] ${
              hideEmails ? 'blur-xs select-none' : ''
            }`}
            title={author.full_name}
          >
            ({author.full_name})
          </span>
        )}
      </div>

      {author.id && (
        <div className="flex items-center gap-1 shrink-0 text-[10px] text-zinc-500">
          <span>{shortId(author.id)}</span>
          <button
            type="button"
            onClick={() => onCopyId(author.id!)}
            title="Copy full user UUID"
            aria-label="Copy author UUID"
            className="p-0.5 rounded hover:bg-stone-200 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 transition cursor-pointer"
          >
            {copiedId === author.id ? (
              <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
          </button>
        </div>
      )}
    </div>
  )
}

function ReportsPanel({
  reports,
  hideEmails,
  copiedId,
  busyKey,
  onCopyId,
  onFilterUser,
  onDismissSingle,
}: {
  reports: AdminReportEntry[]
  hideEmails: boolean
  copiedId: string | null
  busyKey: string | null
  onCopyId: (id: string) => void
  onFilterUser: (filter: UserFilterState) => void
  onDismissSingle?: (reportId: string) => void
}) {
  if (reports.length === 0) return null

  return (
    <div className="min-w-0 rounded-xl bg-amber-50/80 dark:bg-amber-950/20 border border-amber-300/80 dark:border-amber-500/30 p-3 space-y-2">
      <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider font-semibold text-amber-900 dark:text-amber-300">
        <Flag className="w-3 h-3 text-amber-700 dark:text-amber-400 shrink-0" />
        <span>Reports ({reports.length})</span>
      </div>

      <div className="space-y-2">
        {reports.map((r) => {
          const hasEmail = Boolean(r.reporter_email)
          const reporterLabel = r.reporter_email
            ? r.reporter_email
            : r.reporter_id
              ? 'Deleted user'
              : 'Anonymous'
          const tooltip = r.reporter_name
            ? `${r.reporter_name}${r.reporter_email ? ` (${r.reporter_email})` : ''} - Click to filter`
            : r.reporter_id
              ? 'Click to filter by this reporter'
              : 'No reporter account attached'

          return (
            <div
              key={r.id}
              className="min-w-0 rounded-lg bg-white/80 dark:bg-zinc-950/60 border border-amber-200/80 dark:border-amber-500/20 px-2.5 py-2 space-y-1.5 font-mono text-[11px]"
            >
              <div className="min-w-0 flex items-center justify-between gap-2">
                <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] text-amber-800/80 dark:text-amber-300/80 shrink-0">
                    Reported by:
                  </span>
                  {r.reporter_id ? (
                    <button
                      type="button"
                      title={tooltip}
                      onClick={() =>
                        onFilterUser({
                          id: r.reporter_id!,
                          label: r.reporter_email ?? shortId(r.reporter_id!),
                          isEmail: hasEmail,
                        })
                      }
                      className="min-w-0 truncate text-left text-zinc-900 dark:text-zinc-100 hover:underline cursor-pointer"
                    >
                      <span className={hasEmail && hideEmails ? 'blur-xs select-none' : ''}>
                        {reporterLabel}
                      </span>
                    </button>
                  ) : (
                    <span className="text-zinc-500">{reporterLabel}</span>
                  )}
                  {r.reporter_name && (
                    <span
                      className={`text-[10px] text-zinc-500 truncate max-w-[120px] ${
                        hideEmails ? 'blur-xs select-none' : ''
                      }`}
                      title={r.reporter_name}
                    >
                      ({r.reporter_name})
                    </span>
                  )}
                </div>

                {r.reporter_id && (
                  <div className="flex items-center gap-1 shrink-0 text-[10px] text-zinc-500">
                    <span>{shortId(r.reporter_id)}</span>
                    <button
                      type="button"
                      onClick={() => onCopyId(r.reporter_id!)}
                      title="Copy full reporter UUID"
                      aria-label="Copy reporter UUID"
                      className="p-0.5 rounded hover:bg-amber-100 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 transition cursor-pointer"
                    >
                      {copiedId === r.reporter_id ? (
                        <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-start justify-between gap-2 text-[10px]">
                <span
                  className={`px-2 py-0.5 rounded-full border break-words [overflow-wrap:anywhere] ${
                    isUrgentReportReason(r.reason)
                      ? 'bg-rose-500/12 text-rose-800 border-rose-500/35 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/40 font-semibold'
                      : 'bg-amber-500/12 text-amber-900 border-amber-600/30 dark:bg-zinc-800/90 dark:text-amber-200 dark:border-amber-500/25'
                  }`}
                >
                  {r.reason ?? 'inappropriate'}
                </span>

                <div className="flex items-center gap-2 shrink-0 pt-0.5">
                  <span
                    className="text-zinc-500"
                    title={formatTime(r.created_at)}
                    suppressHydrationWarning
                  >
                    {timeAgo(r.created_at)}
                  </span>
                  {onDismissSingle && reports.length > 1 && (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() => onDismissSingle(r.id)}
                      className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 underline cursor-pointer disabled:opacity-40"
                    >
                      dismiss
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function AdminConsole({
  adminEmail,
  cycleNumber,
  activePrompt,
  initialLogs,
  initialReportedItems,
  initialLiveThoughts,
  initialPrompts,
  initialShadowbanned,
  initialInsights,
}: {
  adminEmail: string
  cycleNumber: number
  activePrompt: string
  initialLogs: AdminModLog[]
  initialReportedItems: AdminReportedItem[]
  initialLiveThoughts: AdminLiveThought[]
  initialPrompts: AdminPrompt[]
  initialShadowbanned: AdminFlaggedUser[]
  initialInsights: AdminInsights
}) {
  const router = useRouter()
  const [tab, setTab] = useState<'queue' | 'live' | 'insights' | 'prompts' | 'users'>('queue')
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [bulkText, setBulkText] = useState('')
  const [hideEmails, setHideEmails] = useState(false)
  const [userFilter, setUserFilter] = useState<UserFilterState | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [expandedLiveReports, setExpandedLiveReports] = useState<Record<string, boolean>>({})

  const upcomingPrompts = initialPrompts.filter((p) => !p.used_at)
  const usedPrompts = initialPrompts.filter((p) => Boolean(p.used_at))
  const queueCount = initialLogs.length + initialReportedItems.length

  const filteredReportedItems = useMemo(() => {
    if (!userFilter) return initialReportedItems
    return initialReportedItems.filter((item) =>
      matchesUserFilter(userFilter.id, item.author.id, item.reports)
    )
  }, [initialReportedItems, userFilter])

  const filteredLogs = useMemo(() => {
    if (!userFilter) return initialLogs
    return initialLogs.filter((log) =>
      matchesUserFilter(userFilter.id, log.author.id, log.reports)
    )
  }, [initialLogs, userFilter])

  const filteredLiveThoughts = useMemo(() => {
    if (!userFilter) return initialLiveThoughts
    return initialLiveThoughts.filter((t) =>
      matchesUserFilter(userFilter.id, t.author.id, t.reports)
    )
  }, [initialLiveThoughts, userFilter])

  const filteredShadowbanned = useMemo(() => {
    if (!userFilter) return initialShadowbanned
    return initialShadowbanned.filter((u) => u.user_id === userFilter.id)
  }, [initialShadowbanned, userFilter])

  function handleCopyId(id: string) {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(id).catch(() => {})
    }
    setCopiedId(id)
    setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev))
    }, 1500)
  }

  function toggleLiveReports(thoughtId: string) {
    setExpandedLiveReports((prev) => ({ ...prev, [thoughtId]: !prev[thoughtId] }))
  }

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

  async function handleCaptureSnapshot() {
    if (busyKey) return
    setBusyKey('capture-snapshot')
    setFeedback(null)
    try {
      const res = await fetch('/api/admin/insights', { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setFeedback(data.error ?? 'Could not capture cycle snapshot.')
        return
      }
      setFeedback(
        `Captured snapshot for Cycle #${String(data.cycleNumber ?? cycleNumber).padStart(3, '0')} (${data.totalThoughts ?? 0} thoughts).`
      )
      router.refresh()
    } catch {
      setFeedback('Network error.')
    } finally {
      setBusyKey(null)
    }
  }

  return (
    <div className="flex-1 min-w-0 w-full max-w-6xl mx-auto flex flex-col bg-[#FAF9F6] dark:bg-[#09090B] lg:border-x lg:border-stone-200/90 dark:lg:border-zinc-900">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 dark:bg-[#09090B]/95 backdrop-blur-md border-b border-stone-200/90 dark:border-zinc-900 pt-[env(safe-area-inset-top)] lg:pt-0">
        <div className="px-4 lg:px-8 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/"
            className="p-1.5 rounded-lg bg-white border border-stone-200 text-zinc-600 hover:text-zinc-950 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-white transition shrink-0"
            aria-label="Back to kyt"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-mono text-sm font-semibold text-zinc-950 dark:text-white">
              <Shield className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>kyt admin</span>
            </div>
            <p
              className={`font-mono text-[10px] text-zinc-500 truncate ${
                hideEmails ? 'blur-xs select-none' : ''
              }`}
            >
              {adminEmail}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setHideEmails((prev) => !prev)}
            className={`px-3 py-1.5 rounded-lg border font-mono text-xs flex items-center gap-1.5 transition cursor-pointer ${
              hideEmails
                ? 'bg-zinc-900 border-zinc-900 text-white dark:bg-zinc-100 dark:border-zinc-100 dark:text-zinc-950'
                : 'bg-white border-stone-200 text-zinc-600 hover:text-zinc-950 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-white'
            }`}
            aria-pressed={hideEmails}
          >
            {hideEmails ? (
              <Eye className="w-3.5 h-3.5" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">
              {hideEmails ? 'Show emails' : 'Hide emails'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => router.refresh()}
            className="px-3 py-1.5 rounded-lg bg-white border border-stone-200 text-zinc-600 hover:text-zinc-950 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-white font-mono text-xs flex items-center gap-1.5 transition cursor-pointer"
            aria-label="Refresh admin data"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">refresh</span>
          </button>
        </div>
        </div>
      </header>

      <main className="flex-1 min-w-0 px-4 lg:px-8 py-5 space-y-5 pb-12">
        {/* Top Row: Active Cycle + Tab Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <section className="flex-1 min-w-0 rounded-2xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800/80 p-3.5 space-y-1">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              <span>Active Cycle #{String(cycleNumber).padStart(3, '0')}</span>
              <span className="text-emerald-700 dark:text-emerald-400">
                {upcomingPrompts.length} prompts queued
              </span>
            </div>
            <p className="text-xs md:text-sm text-zinc-900 dark:text-zinc-200 leading-relaxed break-words [overflow-wrap:anywhere]">
              {activePrompt}
            </p>
          </section>

          <div className="grid grid-cols-5 lg:w-[540px] shrink-0 p-1 rounded-xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800/80 font-mono text-[11px]">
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
              onClick={() => setTab('insights')}
              className={`py-2.5 rounded-lg transition cursor-pointer ${
                tab === 'insights'
                  ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-white font-medium'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
              }`}
            >
              insights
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

        {/* Active User Filter Pill */}
        {userFilter && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 px-3.5 py-2 font-mono text-xs">
            <div className="min-w-0 flex items-center gap-2">
              <span className="opacity-70 shrink-0">Filtered:</span>
              <span
                className={`truncate font-medium ${
                  userFilter.isEmail && hideEmails ? 'blur-xs select-none' : ''
                }`}
              >
                {userFilter.label}
              </span>
              <span className="opacity-60 text-[10px] shrink-0">
                ({shortId(userFilter.id)})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setUserFilter(null)}
              className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/15 hover:bg-white/25 dark:bg-black/10 dark:hover:bg-black/20 text-[11px] transition cursor-pointer"
            >
              <X className="w-3 h-3" />
              Clear
            </button>
          </div>
        )}

        {feedback && (
          <div className="rounded-xl bg-white border border-stone-300 text-zinc-800 dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-200 px-3.5 py-2.5 font-mono text-xs">
            {feedback}
          </div>
        )}

        {/* TAB 1: MODERATION & REPORTS QUEUE (2-Column on Desktop) */}
        {tab === 'queue' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Open User Reports (Grouped by Thought) */}
            <section className="min-w-0 space-y-3">
              <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                <Flag className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                User Reports (
                {userFilter
                  ? `${filteredReportedItems.length} / ${initialReportedItems.length}`
                  : initialReportedItems.length}
                )
              </div>

              {filteredReportedItems.length === 0 ? (
                <p className="rounded-xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white/60 dark:bg-transparent p-6 text-center font-mono text-xs text-zinc-500">
                  {userFilter
                    ? 'No open user reports match this user.'
                    : 'No open user reports.'}
                </p>
              ) : (
                filteredReportedItems.map((item) => (
                  <article
                    key={item.key}
                    className="min-w-0 max-w-full rounded-2xl bg-white dark:bg-[#111114] border border-stone-200 dark:border-zinc-800 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-zinc-500">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-900 border border-amber-600/35 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 uppercase">
                          {item.reports.length === 1
                            ? '1 report'
                            : `${item.reports.length} reports`}
                        </span>
                        {item.thought_deleted_at && (
                          <span
                            title={`Deleted by user on ${formatTime(item.thought_deleted_at)}`}
                            className="px-2 py-0.5 rounded-full bg-stone-200/80 text-amber-900 border border-amber-600/30 dark:bg-zinc-800 dark:text-amber-300 dark:border-amber-500/30"
                          >
                            deleted by user
                          </span>
                        )}
                      </div>
                      <span
                        title={formatTime(item.latest_reported_at)}
                        suppressHydrationWarning
                      >
                        {timeAgo(item.latest_reported_at)}
                      </span>
                    </div>

                    <PostedByRow
                      author={item.author}
                      hideEmails={hideEmails}
                      copiedId={copiedId}
                      onCopyId={handleCopyId}
                      onFilterUser={setUserFilter}
                    />

                    <p className="text-sm text-zinc-900 dark:text-zinc-100 leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                      {item.thought_content ?? '[Thought already deleted]'}
                    </p>

                    <ReportsPanel
                      reports={item.reports}
                      hideEmails={hideEmails}
                      copiedId={copiedId}
                      busyKey={busyKey}
                      onCopyId={handleCopyId}
                      onFilterUser={setUserFilter}
                      onDismissSingle={(reportId) =>
                        runModAction(
                          `resolve-single-${reportId}`,
                          { action: 'resolve_report', reportId },
                          'Report dismissed.'
                        )
                      }
                    />

                    <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px]">
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          runModAction(
                            `resolve-${item.key}`,
                            {
                              action: 'resolve_report',
                              reportIds: item.reports.map((r) => r.id),
                            },
                            item.reports.length > 1
                              ? `Dismissed ${item.reports.length} reports.`
                              : 'Report dismissed.'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-stone-100 border border-stone-200 text-zinc-800 hover:bg-stone-200 dark:bg-zinc-800 dark:border-transparent dark:text-zinc-200 dark:hover:bg-zinc-700 cursor-pointer disabled:opacity-40"
                      >
                        {item.reports.length > 1 ? 'dismiss all' : 'dismiss'}
                      </button>

                      {item.thought_id && (
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() =>
                            runModAction(
                              `nuke-rep-${item.key}`,
                              { action: 'nuke_thought', thoughtId: item.thought_id },
                              'Thought deleted and reports resolved.'
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-300 text-rose-700 hover:bg-rose-100 dark:bg-rose-600/20 dark:border-rose-500/40 dark:text-rose-300 dark:hover:bg-rose-600/30 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="w-3 h-3" />
                          nuke post
                        </button>
                      )}

                      {item.author.id && (
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() => {
                            if (!item.author.id) return
                            runModAction(
                              `ghost-rep-${item.key}`,
                              {
                                action: 'shadowban',
                                userId: item.author.id,
                                reason: `Reported: ${item.reports[0]?.reason ?? 'inappropriate'}`,
                              },
                              `Shadowbanned author ${shortId(item.author.id)}.`
                            )
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-purple-50 border border-purple-300 text-purple-800 hover:bg-purple-100 dark:bg-purple-600/20 dark:border-purple-500/40 dark:text-purple-300 dark:hover:bg-purple-600/30 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                        >
                          <Ghost className="w-3 h-3" />
                          shadowban author
                        </button>
                      )}
                    </div>
                  </article>
                ))
              )}
            </section>

            {/* OpenAI Moderation Logs */}
            <section className="min-w-0 space-y-3">
              <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                Filter Queue (
                {userFilter
                  ? `${filteredLogs.length} / ${initialLogs.length}`
                  : initialLogs.length}
                )
              </div>

              {filteredLogs.length === 0 ? (
                <p className="rounded-xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white/60 dark:bg-transparent p-6 text-center font-mono text-xs text-zinc-500">
                  {userFilter
                    ? 'No filter queue items match this user.'
                    : 'No unreviewed filter events.'}
                </p>
              ) : (
                filteredLogs.map((log) => (
                  <article
                    key={log.id}
                    className="min-w-0 max-w-full rounded-2xl bg-white dark:bg-[#111114] border border-stone-200 dark:border-zinc-800 p-4 space-y-3"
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
                      <span
                        className="text-zinc-500 shrink-0"
                        title={formatTime(log.created_at)}
                        suppressHydrationWarning
                      >
                        {timeAgo(log.created_at)}
                      </span>
                    </div>

                    <PostedByRow
                      author={log.author}
                      hideEmails={hideEmails}
                      copiedId={copiedId}
                      onCopyId={handleCopyId}
                      onFilterUser={setUserFilter}
                    />

                    <p className="text-sm text-zinc-900 dark:text-zinc-100 leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                      {log.content}
                    </p>

                    {log.reports.length > 0 && (
                      <ReportsPanel
                        reports={log.reports}
                        hideEmails={hideEmails}
                        copiedId={copiedId}
                        busyKey={busyKey}
                        onCopyId={handleCopyId}
                        onFilterUser={setUserFilter}
                      />
                    )}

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
                            `Shadowbanned author ${shortId(log.author_id)}.`
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-purple-50 border border-purple-300 text-purple-800 hover:bg-purple-100 dark:bg-purple-600/20 dark:border-purple-500/40 dark:text-purple-300 dark:hover:bg-purple-600/30 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                      >
                        <Ghost className="w-3 h-3" />
                        shadowban author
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
          <section className="min-w-0 space-y-3">
            <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              <Radio className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              Live Cycle Posts (
              {userFilter
                ? `${filteredLiveThoughts.length} / ${initialLiveThoughts.length}`
                : initialLiveThoughts.length}
              )
            </div>

            {filteredLiveThoughts.length === 0 ? (
              <p className="rounded-xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white/60 dark:bg-transparent p-6 text-center font-mono text-xs text-zinc-500">
                {userFilter
                  ? 'No live posts match this user.'
                  : 'No thoughts in the current cycle yet.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 items-start">
                {filteredLiveThoughts.map((t) => {
                  const isReportsOpen = Boolean(expandedLiveReports[t.id])
                  return (
                    <article
                      key={t.id}
                      className="min-w-0 max-w-full rounded-2xl bg-white dark:bg-[#111114] border border-stone-200 dark:border-zinc-800 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded-full bg-stone-100 border border-stone-200 text-zinc-700 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-300">
                            #{t.frequency}
                          </span>
                          {t.is_hidden && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-900 border border-amber-600/35 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30">
                              hidden
                            </span>
                          )}
                          {t.deleted_at && (
                            <span
                              title={`Deleted by user on ${formatTime(t.deleted_at)}`}
                              className="px-2 py-0.5 rounded-full bg-stone-200/80 text-amber-900 border border-amber-600/30 dark:bg-zinc-800 dark:text-amber-300 dark:border-amber-500/30"
                            >
                              deleted by user
                            </span>
                          )}
                          {t.is_shadowbanned && (
                            <span className="px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-800 border border-purple-500/35 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30">
                              ghosted
                            </span>
                          )}
                          {t.reports.length > 0 && (
                            <button
                              type="button"
                              onClick={() => toggleLiveReports(t.id)}
                              aria-expanded={isReportsOpen}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border transition cursor-pointer ${
                                t.reports.some((r) => isUrgentReportReason(r.reason))
                                  ? 'bg-rose-500/12 text-rose-800 border-rose-500/35 hover:bg-rose-500/20 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/40 dark:hover:bg-rose-500/30'
                                  : 'bg-amber-500/12 text-amber-900 border-amber-600/30 hover:bg-amber-500/20 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/35 dark:hover:bg-amber-500/25'
                              }`}
                            >
                              <Flag className="w-2.5 h-2.5" />
                              <span>
                                {t.reports.length === 1
                                  ? '1 report'
                                  : `${t.reports.length} reports`}
                              </span>
                              {isReportsOpen ? (
                                <ChevronUp className="w-2.5 h-2.5" />
                              ) : (
                                <ChevronDown className="w-2.5 h-2.5" />
                              )}
                            </button>
                          )}
                        </div>
                        <span className="text-zinc-500 shrink-0">
                          {t.echo_count}e · {t.reply_count}r
                        </span>
                      </div>

                      <PostedByRow
                        author={t.author}
                        hideEmails={hideEmails}
                        copiedId={copiedId}
                        onCopyId={handleCopyId}
                        onFilterUser={setUserFilter}
                      />

                      <p className="text-sm text-zinc-900 dark:text-zinc-100 leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                        {t.content}
                      </p>

                      {t.reports.length > 0 && isReportsOpen && (
                        <ReportsPanel
                          reports={t.reports}
                          hideEmails={hideEmails}
                          copiedId={copiedId}
                          busyKey={busyKey}
                          onCopyId={handleCopyId}
                          onFilterUser={setUserFilter}
                        />
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px]">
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
                                `Shadowbanned author ${shortId(t.author_id)}.`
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
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: INSIGHTS & FUNNEL ANALYTICS */}
        {tab === 'insights' && (() => {
          const infoShown = initialInsights.funnel.info_modal_shown ?? 0
          const signInOpened = initialInsights.funnel.sign_in_opened ?? 0
          const firstPostCreated = initialInsights.funnel.first_post_created ?? 0
          const dailyPromptClicks = initialInsights.funnel.daily_prompt_clicked ?? 0
          const reloadClicked = initialInsights.funnel.reload_pill_clicked ?? 0
          const reloadDismissed = initialInsights.funnel.reload_pill_dismissed ?? 0
          const reloadTotal = reloadClicked + reloadDismissed

          const copyLinkShares = initialInsights.sharesByChannel.copy_link ?? 0
          const nativeShares = initialInsights.sharesByChannel.native_share ?? 0
          const downloadPngShares = initialInsights.sharesByChannel.download_png ?? 0
          const totalShares = copyLinkShares + nativeShares + downloadPngShares

          const linkViews = initialInsights.clicksByEvent.view ?? 0
          const enterBoardClicks = initialInsights.clicksByEvent.enter_board ?? 0
          const signInConversions = initialInsights.clicksByEvent.sign_in ?? 0
          const refKeys = ['copy', 'share', 'story', 'direct', 'other'] as const

          return (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  <BarChart3 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  Zero-PII Insights (Last 7 Days &amp; Cycle History)
                </div>

                <button
                  type="button"
                  disabled={busyKey !== null}
                  onClick={handleCaptureSnapshot}
                  className="px-3 py-1.5 rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 font-mono text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-40"
                >
                  <Camera className="w-3.5 h-3.5" />
                  {busyKey === 'capture-snapshot' ? 'capturing...' : 'Capture snapshot now'}
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                {/* 7-Day Funnel & UI Card */}
                <section className="rounded-2xl bg-white dark:bg-[#111114] border border-stone-200 dark:border-zinc-800 p-4 space-y-4">
                  <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    <span>7-Day Funnel &amp; UI</span>
                    <span className="text-[10px] text-zinc-500">UTC rolling 7d</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-xl bg-[#FAF9F6] dark:bg-zinc-950 border border-stone-200/90 dark:border-zinc-800/80 p-3 space-y-1">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                        Info shown
                      </p>
                      <p className="font-mono text-xl font-semibold text-zinc-950 dark:text-white">
                        {infoShown}
                      </p>
                      <p className="font-mono text-[10px] text-zinc-500">top of funnel</p>
                    </div>

                    <div className="rounded-xl bg-[#FAF9F6] dark:bg-zinc-950 border border-stone-200/90 dark:border-zinc-800/80 p-3 space-y-1">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                        Sign-in opened
                      </p>
                      <p className="font-mono text-xl font-semibold text-zinc-950 dark:text-white">
                        {signInOpened}
                      </p>
                      <p className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
                        {infoShown > 0 ? `${formatPct(signInOpened, infoShown)} of info` : '0% of info'}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#FAF9F6] dark:bg-zinc-950 border border-stone-200/90 dark:border-zinc-800/80 p-3 space-y-1">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                        First post
                      </p>
                      <p className="font-mono text-xl font-semibold text-zinc-950 dark:text-white">
                        {firstPostCreated}
                      </p>
                      <p className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
                        {signInOpened > 0
                          ? `${formatPct(firstPostCreated, signInOpened)} of sign-in`
                          : '0% of sign-in'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div className="rounded-xl bg-stone-100/70 dark:bg-zinc-900/60 border border-stone-200/80 dark:border-zinc-800/80 px-3.5 py-2.5 flex items-center justify-between font-mono text-xs">
                      <span className="text-zinc-600 dark:text-zinc-400">Daily prompt clicks</span>
                      <span className="font-semibold text-zinc-950 dark:text-white">
                        {dailyPromptClicks}
                      </span>
                    </div>

                    <div className="rounded-xl bg-stone-100/70 dark:bg-zinc-900/60 border border-stone-200/80 dark:border-zinc-800/80 px-3.5 py-2.5 space-y-1 font-mono text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-600 dark:text-zinc-400">Reload pill</span>
                        <span className="text-[10px] text-zinc-500">
                          {reloadTotal > 0 ? `${formatPct(reloadClicked, reloadTotal)} click` : 'no events'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-emerald-700 dark:text-emerald-400">
                          {reloadClicked} clicked
                        </span>
                        <span className="text-zinc-500">{reloadDismissed} dismissed</span>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 7-Day Viral & Share Attribution Card */}
                <section className="rounded-2xl bg-white dark:bg-[#111114] border border-stone-200 dark:border-zinc-800 p-4 space-y-4">
                  <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Share2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      7-Day Viral &amp; Share Attribution
                    </span>
                    <span className="text-[10px] text-zinc-500">{totalShares} shares</span>
                  </div>

                  {/* Shares by channel */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-[#FAF9F6] dark:bg-zinc-950 border border-stone-200/90 dark:border-zinc-800/80 p-2.5">
                      <p className="font-mono text-[10px] text-zinc-500">Copy link</p>
                      <p className="font-mono text-lg font-semibold text-zinc-950 dark:text-white mt-0.5">
                        {copyLinkShares}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#FAF9F6] dark:bg-zinc-950 border border-stone-200/90 dark:border-zinc-800/80 p-2.5">
                      <p className="font-mono text-[10px] text-zinc-500">Native share</p>
                      <p className="font-mono text-lg font-semibold text-zinc-950 dark:text-white mt-0.5">
                        {nativeShares}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#FAF9F6] dark:bg-zinc-950 border border-stone-200/90 dark:border-zinc-800/80 p-2.5">
                      <p className="font-mono text-[10px] text-zinc-500">Story PNG</p>
                      <p className="font-mono text-lg font-semibold text-zinc-950 dark:text-white mt-0.5">
                        {downloadPngShares}
                      </p>
                    </div>
                  </div>

                  {/* Link conversion funnel */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-stone-100/70 dark:bg-zinc-900/60 border border-stone-200/80 dark:border-zinc-800/80 p-2.5">
                      <p className="font-mono text-[10px] text-zinc-500">/t/[id] views</p>
                      <p className="font-mono text-lg font-semibold text-zinc-950 dark:text-white mt-0.5">
                        {linkViews}
                      </p>
                    </div>
                    <div className="rounded-xl bg-stone-100/70 dark:bg-zinc-900/60 border border-stone-200/80 dark:border-zinc-800/80 p-2.5">
                      <p className="font-mono text-[10px] text-zinc-500">Enter board</p>
                      <p className="font-mono text-lg font-semibold text-zinc-950 dark:text-white mt-0.5">
                        {enterBoardClicks}
                      </p>
                      <p className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
                        {formatPct(enterBoardClicks, linkViews)} of views
                      </p>
                    </div>
                    <div className="rounded-xl bg-stone-100/70 dark:bg-zinc-900/60 border border-stone-200/80 dark:border-zinc-800/80 p-2.5">
                      <p className="font-mono text-[10px] text-zinc-500">Sign-ins</p>
                      <p className="font-mono text-lg font-semibold text-zinc-950 dark:text-white mt-0.5">
                        {signInConversions}
                      </p>
                      <p className="font-mono text-[10px] text-zinc-500">
                        {formatPct(signInConversions, enterBoardClicks)} of board
                      </p>
                    </div>
                  </div>

                  {/* Ref breakdown & top referring domains */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1.5">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                        Clicks by ref
                      </p>
                      <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                        {refKeys.map((refKey) => (
                          <span
                            key={refKey}
                            className="px-2 py-0.5 rounded-full bg-stone-100 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                          >
                            {refKey}: {initialInsights.clicksByRef[refKey] ?? 0}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                        Top referrers
                      </p>
                      {initialInsights.topReferrers.length === 0 ? (
                        <p className="font-mono text-[11px] text-zinc-500">No link clicks yet.</p>
                      ) : (
                        <div className="space-y-1 font-mono text-[11px]">
                          {initialInsights.topReferrers.map((ref) => (
                            <div
                              key={ref.domain}
                              className="flex items-center justify-between gap-2 text-zinc-700 dark:text-zinc-300"
                            >
                              <span className="truncate">{ref.domain}</span>
                              <span className="text-zinc-500 shrink-0">{ref.count}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              </div>

              {/* Cycle & Prompt History Table */}
              <section className="rounded-2xl bg-white dark:bg-[#111114] border border-stone-200 dark:border-zinc-800 p-4 space-y-3">
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  <span>Cycle &amp; Prompt History ({initialInsights.cycleStats.length})</span>
                  <span className="text-[10px] text-zinc-500">last 30 snapshots</span>
                </div>

                {initialInsights.cycleStats.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-stone-300 dark:border-zinc-800 bg-[#FAF9F6] dark:bg-zinc-950/60 p-6 text-center space-y-1.5">
                    <p className="font-mono text-xs text-zinc-700 dark:text-zinc-300">
                      No cycle snapshots recorded yet.
                    </p>
                    <p className="font-mono text-[11px] text-zinc-500">
                      Snapshots run automatically at 00:00 UTC or click Capture snapshot now above.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse font-mono text-xs">
                      <thead>
                        <tr className="border-b border-stone-200 dark:border-zinc-800 text-[10px] uppercase tracking-wider text-zinc-500">
                          <th className="py-2 pr-3 font-medium whitespace-nowrap">Cycle</th>
                          <th className="py-2 pr-4 font-medium min-w-[220px]">Prompt</th>
                          <th className="py-2 px-2.5 font-medium text-right whitespace-nowrap">
                            Thoughts
                          </th>
                          <th className="py-2 px-2.5 font-medium text-right whitespace-nowrap">
                            Posters
                          </th>
                          <th className="py-2 px-2.5 font-medium text-right whitespace-nowrap">
                            Prompt #
                          </th>
                          <th className="py-2 px-2.5 font-medium text-right whitespace-nowrap">
                            Echoes
                          </th>
                          <th className="py-2 px-2.5 font-medium text-right whitespace-nowrap">
                            Replies
                          </th>
                          <th className="py-2 px-2.5 font-medium whitespace-nowrap">Top Freq</th>
                          <th className="py-2 pl-2.5 font-medium whitespace-nowrap">
                            Top Skin / Font
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-200/70 dark:divide-zinc-800/70">
                        {initialInsights.cycleStats.map((row) => {
                          const topSkin = getTopBreakdownKey(row.surface_breakdown)
                          const topFont = getTopBreakdownKey(row.font_breakdown)
                          return (
                            <tr
                              key={row.cycle_number}
                              className="text-zinc-800 dark:text-zinc-200 hover:bg-stone-100/60 dark:hover:bg-zinc-900/50 transition"
                            >
                              <td className="py-2.5 pr-3 whitespace-nowrap font-semibold text-zinc-950 dark:text-white">
                                #{String(row.cycle_number).padStart(3, '0')}
                              </td>
                              <td className="py-2.5 pr-4 font-sans text-xs text-zinc-700 dark:text-zinc-300 max-w-[320px]">
                                <span className="line-clamp-2 break-words [overflow-wrap:anywhere]">
                                  {row.prompt}
                                </span>
                              </td>
                              <td className="py-2.5 px-2.5 text-right">{row.total_thoughts}</td>
                              <td className="py-2.5 px-2.5 text-right">{row.unique_posters}</td>
                              <td className="py-2.5 px-2.5 text-right">{row.prompt_responses}</td>
                              <td className="py-2.5 px-2.5 text-right">{row.total_echoes}</td>
                              <td className="py-2.5 px-2.5 text-right">{row.total_replies}</td>
                              <td className="py-2.5 px-2.5 whitespace-nowrap text-[11px] text-zinc-600 dark:text-zinc-400">
                                {row.top_frequency ? `#${row.top_frequency}` : '-'}
                              </td>
                              <td className="py-2.5 pl-2.5 whitespace-nowrap text-[11px] text-zinc-600 dark:text-zinc-400">
                                {topSkin || topFont
                                  ? `${topSkin ?? '-'} / ${topFont ?? '-'}`
                                  : '-'}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )
        })()}

        {/* TAB 4: PROMPT QUEUE MANAGER (Sticky Left Editor + Right Queue) */}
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
                className="w-full rounded-xl bg-[#FAF9F6] dark:bg-zinc-950 border border-stone-300 dark:border-zinc-800 p-3 text-base md:text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 outline-none focus:border-zinc-500 dark:focus:border-zinc-600 resize-y"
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
                    Queue is empty. Add prompts on the left before the next wipe.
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
                          <p className="text-sm text-zinc-900 dark:text-zinc-100 leading-snug break-words [overflow-wrap:anywhere]">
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
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 break-words [overflow-wrap:anywhere]">
                        {p.prompt}
                      </p>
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
              Shadowbanned Users (
              {userFilter
                ? `${filteredShadowbanned.length} / ${initialShadowbanned.length}`
                : initialShadowbanned.length}
              )
            </div>

            {filteredShadowbanned.length === 0 ? (
              <p className="rounded-xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white/60 dark:bg-transparent p-6 text-center font-mono text-xs text-zinc-500">
                {userFilter
                  ? 'No shadowbanned users match this filter.'
                  : 'No shadowbanned users right now.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
                {filteredShadowbanned.map((u) => {
                  const hasEmail = Boolean(u.user.email)
                  return (
                    <div
                      key={u.user_id}
                      className="min-w-0 rounded-xl bg-white dark:bg-[#111114] border border-stone-200 dark:border-zinc-800 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <button
                            type="button"
                            onClick={() =>
                              setUserFilter({
                                id: u.user_id,
                                label: u.user.email ?? shortId(u.user_id),
                                isEmail: hasEmail,
                              })
                            }
                            className="font-mono text-xs text-zinc-900 dark:text-zinc-200 truncate hover:underline cursor-pointer text-left"
                          >
                            <span className={hasEmail && hideEmails ? 'blur-xs select-none' : ''}>
                              {u.user.email ?? 'Deleted user'}
                            </span>
                          </button>
                          <span className="font-mono text-[10px] text-zinc-500 shrink-0">
                            {shortId(u.user_id)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyId(u.user_id)}
                            title="Copy full user UUID"
                            aria-label="Copy shadowbanned user UUID"
                            className="p-0.5 rounded hover:bg-stone-100 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 transition cursor-pointer shrink-0"
                          >
                            {copiedId === u.user_id ? (
                              <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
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
                  )
                })}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  )
}
