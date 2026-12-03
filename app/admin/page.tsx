import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/admin'
import { createAdminClient } from '@/lib/supabase/admin'
import AdminConsole, {
  type AdminCycleStat,
  type AdminFlaggedUser,
  type AdminInsights,
  type AdminLiveThought,
  type AdminModLog,
  type AdminPrompt,
  type AdminReportEntry,
  type AdminReportedItem,
  type AdminUserIdentity,
} from '@/components/AdminConsole'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Admin - kyt',
  robots: { index: false, follow: false },
}

type RawReportRow = {
  id: string
  thought_id: string | null
  reporter_id: string | null
  reason: string | null
  created_at: string
}

type ResolvedUserRow = {
  id: string
  email: string | null
  full_name: string | null
}

function toIdentity(
  userId: string | null | undefined,
  userMap: Record<string, ResolvedUserRow>
): AdminUserIdentity {
  if (!userId) {
    return { id: null, email: null, full_name: null }
  }
  const found = userMap[userId]
  return {
    id: userId,
    email: found?.email ?? null,
    full_name: found?.full_name ?? null,
  }
}

function getInsightsWindow() {
  const nowMs = Date.now()
  return {
    sevenDaysAgoDate: new Date(nowMs - 6 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    sevenDaysAgoIso: new Date(nowMs - 7 * 24 * 60 * 60 * 1000).toISOString(),
  }
}

export default async function AdminPage() {
  const adminUser = await requireAdmin()
  if (!adminUser) {
    notFound()
  }

  const admin = createAdminClient()
  const { sevenDaysAgoDate, sevenDaysAgoIso } = getInsightsWindow()

  const [
    { data: cycle },
    { data: logs },
    { data: openReports },
    { data: liveThoughts },
    { data: prompts },
    { data: flaggedUsers },
    { data: cycleStatsRows },
    { data: dailyMetricRows },
    { data: shareEventRows },
    { data: linkClickRows },
  ] = await Promise.all([
    admin
      .from('cycles')
      .select('id, cycle_number, prompt')
      .eq('is_active', true)
      .order('cycle_number', { ascending: false })
      .limit(1)
      .maybeSingle(),
    admin
      .from('moderation_logs')
      .select(
        'id, author_id, content_type, thought_id, reply_id, content, decision, triggered_category, max_score, created_at'
      )
      .is('reviewed_at', null)
      .order('created_at', { ascending: false })
      .limit(40),
    admin
      .from('reports')
      .select('id, thought_id, reporter_id, reason, created_at')
      .is('resolved_at', null)
      .order('created_at', { ascending: false })
      .limit(100),
    admin
      .from('thoughts')
      .select(
        'id, author_id, content, frequency, echo_count, reply_count, is_hidden, deleted_at, created_at'
      )
      .eq('is_live', true)
      .order('created_at', { ascending: false })
      .limit(50),
    admin
      .from('prompt_queue')
      .select('id, prompt, sort_order, used_at')
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true })
      .limit(100),
    admin
      .from('user_flags')
      .select('user_id, reason, updated_at')
      .eq('is_shadowbanned', true)
      .order('updated_at', { ascending: false })
      .limit(100),
    admin
      .from('cycle_stats')
      .select(
        'cycle_number, prompt, total_thoughts, unique_posters, total_echoes, total_replies, prompt_responses, top_frequency, frequency_breakdown, surface_breakdown, font_breakdown, share_count, link_views, board_conversions, captured_at'
      )
      .order('cycle_number', { ascending: false })
      .limit(30),
    admin
      .from('daily_metrics')
      .select('event_name, count')
      .gte('metric_date', sevenDaysAgoDate)
      .limit(500),
    admin
      .from('share_events')
      .select('channel')
      .gte('created_at', sevenDaysAgoIso)
      .limit(5000),
    admin
      .from('link_clicks')
      .select('event_type, ref, referrer_domain')
      .gte('created_at', sevenDaysAgoIso)
      .limit(5000),
  ])

  const shadowbannedSet = new Set((flaggedUsers ?? []).map((u) => u.user_id))

  // Also ensure any open reports on currently displayed Live or Queue thoughts are loaded
  const visibleThoughtIds = Array.from(
    new Set(
      [
        ...(liveThoughts ?? []).map((t) => t.id),
        ...(logs ?? []).map((l) => l.thought_id),
      ].filter((id): id is string => Boolean(id))
    )
  )

  const reportsById = new Map<string, RawReportRow>()
  for (const r of (openReports ?? []) as RawReportRow[]) {
    reportsById.set(r.id, r)
  }

  if (visibleThoughtIds.length > 0) {
    const { data: extraReports } = await admin
      .from('reports')
      .select('id, thought_id, reporter_id, reason, created_at')
      .is('resolved_at', null)
      .in('thought_id', visibleThoughtIds)
      .order('created_at', { ascending: false })

    for (const r of (extraReports ?? []) as RawReportRow[]) {
      if (!reportsById.has(r.id)) {
        reportsById.set(r.id, r)
      }
    }
  }

  const allOpenReports = Array.from(reportsById.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )

  // Hydrate reported thoughts without relying on PostgREST join names
  const reportedThoughtIds = Array.from(
    new Set(allOpenReports.map((r) => r.thought_id).filter((id): id is string => Boolean(id)))
  )

  const reportedThoughtsMap = new Map<
    string,
    { content: string; author_id: string; deleted_at: string | null }
  >()
  if (reportedThoughtIds.length > 0) {
    const { data: reportedThoughts } = await admin
      .from('thoughts')
      .select('id, content, author_id, deleted_at')
      .in('id', reportedThoughtIds)

    for (const t of reportedThoughts ?? []) {
      reportedThoughtsMap.set(t.id, {
        content: t.content,
        author_id: t.author_id,
        deleted_at: t.deleted_at ?? null,
      })
    }
  }

  // Collect every unique non-null user ID across Live, Queue, Reports, and Shadowbanned lists
  const uniqueUserIds = Array.from(
    new Set(
      [
        ...(liveThoughts ?? []).map((t) => t.author_id),
        ...(logs ?? []).map((l) => l.author_id),
        ...Array.from(reportedThoughtsMap.values()).map((t) => t.author_id),
        ...allOpenReports.map((r) => r.reporter_id),
        ...(flaggedUsers ?? []).map((u) => u.user_id),
      ].filter((id): id is string => Boolean(id))
    )
  )

  const userMap: Record<string, ResolvedUserRow> = {}
  if (uniqueUserIds.length > 0) {
    const { data: resolvedUsers, error: userRpcError } = await admin.rpc(
      'admin_get_users_by_ids',
      { p_user_ids: uniqueUserIds }
    )
    if (userRpcError) {
      console.error('[kyt] Admin user identity lookup error:', userRpcError)
    } else {
      for (const u of (resolvedUsers ?? []) as ResolvedUserRow[]) {
        if (u?.id) {
          userMap[u.id] = {
            id: u.id,
            email: u.email ?? null,
            full_name: u.full_name ?? null,
          }
        }
      }
    }
  }

  // Group resolved reports by thought_id (newest-first)
  const reportsByThoughtId = new Map<string, AdminReportEntry[]>()
  const ungroupedReports: AdminReportEntry[] = []

  for (const r of allOpenReports) {
    const reporter = r.reporter_id ? userMap[r.reporter_id] : null
    const entry: AdminReportEntry = {
      id: r.id,
      reason: r.reason ?? 'inappropriate',
      created_at: r.created_at,
      reporter_id: r.reporter_id,
      reporter_email: reporter?.email ?? null,
      reporter_name: reporter?.full_name ?? null,
    }

    if (r.thought_id) {
      const list = reportsByThoughtId.get(r.thought_id)
      if (list) {
        list.push(entry)
      } else {
        reportsByThoughtId.set(r.thought_id, [entry])
      }
    } else {
      ungroupedReports.push(entry)
    }
  }

  // Build grouped User Reports Queue items (ordered by newest report first)
  const enrichedReportedItems: AdminReportedItem[] = []
  for (const [thoughtId, group] of reportsByThoughtId.entries()) {
    const linked = reportedThoughtsMap.get(thoughtId)
    enrichedReportedItems.push({
      key: `thought:${thoughtId}`,
      thought_id: thoughtId,
      thought_content: linked?.content ?? null,
      thought_deleted_at: linked?.deleted_at ?? null,
      latest_reported_at: group[0].created_at,
      author: toIdentity(linked?.author_id ?? null, userMap),
      reports: group,
    })
  }
  for (const orphan of ungroupedReports) {
    enrichedReportedItems.push({
      key: `report:${orphan.id}`,
      thought_id: null,
      thought_content: null,
      thought_deleted_at: null,
      latest_reported_at: orphan.created_at,
      author: { id: null, email: null, full_name: null },
      reports: [orphan],
    })
  }
  enrichedReportedItems.sort(
    (a, b) =>
      new Date(b.latest_reported_at).getTime() - new Date(a.latest_reported_at).getTime()
  )

  const enrichedLogs: AdminModLog[] = (logs ?? []).map((log) => ({
    ...log,
    author: toIdentity(log.author_id, userMap),
    reports: log.thought_id ? (reportsByThoughtId.get(log.thought_id) ?? []) : [],
  }))

  const enrichedLive: AdminLiveThought[] = (liveThoughts ?? []).map((t) => ({
    ...t,
    frequency: t.frequency ?? 'daily-prompt',
    deleted_at: t.deleted_at ?? null,
    is_shadowbanned: shadowbannedSet.has(t.author_id),
    author: toIdentity(t.author_id, userMap),
    reports: reportsByThoughtId.get(t.id) ?? [],
  }))

  const enrichedShadowbanned: AdminFlaggedUser[] = (flaggedUsers ?? []).map((u) => ({
    ...u,
    user: toIdentity(u.user_id, userMap),
  }))

  // Aggregate 7-day funnel & feature metrics
  const funnelMetrics: Record<string, number> = {}
  for (const row of dailyMetricRows ?? []) {
    if (typeof row.event_name === 'string') {
      funnelMetrics[row.event_name] =
        (funnelMetrics[row.event_name] ?? 0) + (typeof row.count === 'number' ? row.count : 0)
    }
  }

  // Aggregate 7-day share events by channel
  const sharesByChannel: Record<string, number> = {}
  for (const row of shareEventRows ?? []) {
    if (typeof row.channel === 'string') {
      sharesByChannel[row.channel] = (sharesByChannel[row.channel] ?? 0) + 1
    }
  }

  // Aggregate 7-day link clicks by event_type, plus ref and top 8 referrer_domain on view events only
  const clicksByEvent: Record<string, number> = {}
  const clicksByRef: Record<string, number> = {}
  const clicksByDomain: Record<string, number> = {}
  for (const row of linkClickRows ?? []) {
    if (typeof row.event_type === 'string') {
      clicksByEvent[row.event_type] = (clicksByEvent[row.event_type] ?? 0) + 1
    }
    if (row.event_type === 'view') {
      if (typeof row.ref === 'string') {
        clicksByRef[row.ref] = (clicksByRef[row.ref] ?? 0) + 1
      }
      if (typeof row.referrer_domain === 'string' && row.referrer_domain) {
        clicksByDomain[row.referrer_domain] = (clicksByDomain[row.referrer_domain] ?? 0) + 1
      }
    }
  }

  const topReferrers = Object.entries(clicksByDomain)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([domain, count]) => ({ domain, count }))

  const initialInsights: AdminInsights = {
    funnel: funnelMetrics,
    sharesByChannel,
    clicksByEvent,
    clicksByRef,
    topReferrers,
    cycleStats: ((cycleStatsRows ?? []) as AdminCycleStat[]).map((row) => ({
      ...row,
      frequency_breakdown:
        row.frequency_breakdown && typeof row.frequency_breakdown === 'object'
          ? row.frequency_breakdown
          : {},
      surface_breakdown:
        row.surface_breakdown && typeof row.surface_breakdown === 'object'
          ? row.surface_breakdown
          : {},
      font_breakdown:
        row.font_breakdown && typeof row.font_breakdown === 'object' ? row.font_breakdown : {},
    })),
  }

  return (
    <AdminConsole
      adminEmail={adminUser.email ?? ''}
      cycleNumber={cycle?.cycle_number ?? 1}
      activePrompt={cycle?.prompt ?? 'Say the thing you almost texted today.'}
      initialLogs={enrichedLogs}
      initialReportedItems={enrichedReportedItems}
      initialLiveThoughts={enrichedLive}
      initialPrompts={(prompts ?? []) as AdminPrompt[]}
      initialShadowbanned={enrichedShadowbanned}
      initialInsights={initialInsights}
    />
  )
}
