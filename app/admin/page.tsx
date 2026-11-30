import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/admin'
import { createAdminClient } from '@/lib/supabase/admin'
import AdminConsole, {
  type AdminFlaggedUser,
  type AdminLiveThought,
  type AdminModLog,
  type AdminPrompt,
  type AdminReport,
} from '@/components/AdminConsole'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const adminUser = await requireAdmin()
  if (!adminUser) {
    notFound()
  }

  const admin = createAdminClient()

  const [
    { data: cycle },
    { data: logs },
    { data: reports },
    { data: liveThoughts },
    { data: prompts },
    { data: flaggedUsers },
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
      .select('id, thought_id, reason, created_at')
      .is('resolved_at', null)
      .order('created_at', { ascending: false })
      .limit(40),
    admin
      .from('thoughts')
      .select('id, author_id, content, frequency, echo_count, reply_count, is_hidden, created_at')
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
  ])

  const shadowbannedSet = new Set((flaggedUsers ?? []).map((u) => u.user_id))

  // Hydrate reported thoughts without relying on PostgREST join names
  const reportedThoughtIds = Array.from(
    new Set((reports ?? []).map((r) => r.thought_id).filter(Boolean))
  ) as string[]

  const reportedThoughtsMap = new Map<string, { content: string; author_id: string }>()
  if (reportedThoughtIds.length > 0) {
    const { data: reportedThoughts } = await admin
      .from('thoughts')
      .select('id, content, author_id')
      .in('id', reportedThoughtIds)

    for (const t of reportedThoughts ?? []) {
      reportedThoughtsMap.set(t.id, { content: t.content, author_id: t.author_id })
    }
  }

  const enrichedReports: AdminReport[] = (reports ?? []).map((r) => {
    const linked = r.thought_id ? reportedThoughtsMap.get(r.thought_id) : null
    return {
      id: r.id,
      thought_id: r.thought_id,
      reason: r.reason ?? 'inappropriate',
      created_at: r.created_at,
      thought_content: linked?.content ?? null,
      thought_author_id: linked?.author_id ?? null,
    }
  })

  const enrichedLive: AdminLiveThought[] = (liveThoughts ?? []).map((t) => ({
    ...t,
    frequency: t.frequency ?? 'daily-prompt',
    is_shadowbanned: shadowbannedSet.has(t.author_id),
  }))

  return (
    <AdminConsole
      adminEmail={adminUser.email ?? ''}
      cycleNumber={cycle?.cycle_number ?? 1}
      activePrompt={cycle?.prompt ?? 'Say the thing you almost texted today.'}
      initialLogs={(logs ?? []) as AdminModLog[]}
      initialReports={enrichedReports}
      initialLiveThoughts={enrichedLive}
      initialPrompts={(prompts ?? []) as AdminPrompt[]}
      initialShadowbanned={(flaggedUsers ?? []) as AdminFlaggedUser[]}
    />
  )
}