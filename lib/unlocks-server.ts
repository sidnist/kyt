import { createAdminClient } from '@/lib/supabase/admin'
import type { RareSurfaceId } from './surfaces'
import type { ActivityItem } from './types'
import {
  BLUEPRINT_REPLY_TARGET,
  FOUNDING_COHORT_MAX_CYCLE,
  RARE_SKINS,
  computeUnlockedSurfaces,
  formatSkinUnlockNotification,
  type UnlockProgress,
  type UnlockStatus,
} from './unlocks'

export type { UnlockStatus }

type JoinedCycle = {
  cycle_number: number | null
  ends_at: string | null
}

const REPLY_QUERY_CHUNK_SIZE = 25
const FLAG_QUERY_CHUNK_SIZE = 50

export async function getUserUnlockStatus(userId: string): Promise<UnlockStatus> {
  const admin = createAdminClient()

  const { data: userThoughts } = await admin
    .from('thoughts')
    .select(
      'id, cycle_id, content, surface, font, echo_count, reply_count, created_at, cycles(cycle_number, ends_at)'
    )
    .eq('author_id', userId)
    .eq('is_hidden', false)
    .is('deleted_at', null)
    .limit(5000)

  const rows = userThoughts ?? []
  const distinctCycleIds = new Set<number>()
  const replyCandidates: { id: string; replyCount: number }[] = []

  let isFoundingCohort = false
  let totalEchoes = 0
  let maxReplies = 0
  let hasFinalHourPost = false

  for (const row of rows) {
    if (typeof row.cycle_id === 'number') {
      distinctCycleIds.add(row.cycle_id)
    }

    const echoes = typeof row.echo_count === 'number' ? row.echo_count : 0
    const replies = typeof row.reply_count === 'number' ? row.reply_count : 0
    totalEchoes += echoes
    if (replies > 0 && typeof row.id === 'string') {
      replyCandidates.push({ id: row.id, replyCount: replies })
    }

    const rawCycles = row.cycles as JoinedCycle | JoinedCycle[] | null
    const joined = Array.isArray(rawCycles) ? rawCycles[0] : rawCycles

    if (
      joined?.cycle_number != null &&
      joined.cycle_number <= FOUNDING_COHORT_MAX_CYCLE
    ) {
      isFoundingCohort = true
    }

    if (!hasFinalHourPost && row.created_at) {
      const createdDate = new Date(row.created_at)
      const createdMs = createdDate.getTime()
      if (!Number.isNaN(createdMs)) {
        if (createdDate.getUTCHours() === 23) {
          hasFinalHourPost = true
        } else if (joined?.ends_at) {
          const endsMs = new Date(joined.ends_at).getTime()
          if (
            !Number.isNaN(endsMs) &&
            endsMs >= createdMs &&
            endsMs - createdMs <= 3_600_000
          ) {
            hasFinalHourPost = true
          }
        }
      }
    }
  }

  // Compute Blueprint progress strictly from non-OP, non-hidden, non-shadowbanned replies
  // so users cannot farm the milestone by replying to their own thoughts.
  if (replyCandidates.length > 0) {
    replyCandidates.sort((a, b) => b.replyCount - a.replyCount)

    for (let i = 0; i < replyCandidates.length; i += REPLY_QUERY_CHUNK_SIZE) {
      if (maxReplies >= BLUEPRINT_REPLY_TARGET) break
      const chunk = replyCandidates.slice(i, i + REPLY_QUERY_CHUNK_SIZE)
      if (chunk[0].replyCount <= maxReplies) break

      const { data: externalReplies, error: repliesError } = await admin
        .from('replies')
        .select('thought_id, author_id')
        .in(
          'thought_id',
          chunk.map((c) => c.id)
        )
        .eq('is_hidden', false)
        .neq('author_id', userId)
        .limit(1000)

      if (repliesError) {
        console.error('[kyt] Unlock replies query error:', repliesError)
        break
      }

      if (!externalReplies || externalReplies.length === 0) continue

      const replierIds = Array.from(
        new Set(
          externalReplies
            .map((r) => r.author_id)
            .filter((id): id is string => typeof id === 'string' && id.length > 0)
        )
      )

      const shadowbannedRepliers = new Set<string>()
      for (let j = 0; j < replierIds.length; j += FLAG_QUERY_CHUNK_SIZE) {
        const { data: flagged } = await admin
          .from('user_flags')
          .select('user_id')
          .in('user_id', replierIds.slice(j, j + FLAG_QUERY_CHUNK_SIZE))
          .eq('is_shadowbanned', true)

        for (const f of flagged ?? []) {
          if (typeof f.user_id === 'string') {
            shadowbannedRepliers.add(f.user_id)
          }
        }
      }

      const countsByThought = new Map<string, number>()
      for (const r of externalReplies) {
        if (
          typeof r.thought_id !== 'string' ||
          typeof r.author_id !== 'string' ||
          shadowbannedRepliers.has(r.author_id)
        ) {
          continue
        }
        const next = (countsByThought.get(r.thought_id) ?? 0) + 1
        countsByThought.set(r.thought_id, next)
        if (next > maxReplies) {
          maxReplies = next
        }
      }
    }
  }

  // Compute Cycle Survivor wins strictly via admin query on survivors + user's own thoughts
  // (never trusting notifications).
  let survivorWins = 0
  if (distinctCycleIds.size > 0) {
    const { data: cycleSurvivors } = await admin
      .from('survivors')
      .select('cycle_id, content, surface, font, echo_count')
      .in('cycle_id', Array.from(distinctCycleIds))

    const wonCycleIds = new Set<number>()
    for (const s of cycleSurvivors ?? []) {
      if (typeof s.cycle_id !== 'number' || wonCycleIds.has(s.cycle_id)) continue
      const matched = rows.some(
        (t) =>
          t.cycle_id === s.cycle_id &&
          t.content === s.content &&
          t.surface === s.surface &&
          t.font === s.font &&
          t.echo_count === s.echo_count
      )
      if (matched) {
        wonCycleIds.add(s.cycle_id)
      }
    }
    survivorWins = wonCycleIds.size
  }

  const progress: UnlockProgress = {
    isFoundingCohort,
    survivorWins,
    totalEchoes,
    maxReplies,
    hasFinalHourPost,
    distinctCycles: distinctCycleIds.size,
  }

  return {
    ...progress,
    unlockedSurfaces: computeUnlockedSurfaces(progress),
  }
}

/**
 * Ensures each unlocked rare skin has exactly one Activity notification row
 * for the user. Uses type='milestone' for full compatibility with existing
 * notifications table constraints, and returns any newly created notifications.
 */
export async function syncSkinUnlockNotifications(
  userId: string,
  unlockedSurfaces: readonly RareSurfaceId[]
): Promise<ActivityItem[]> {
  if (unlockedSurfaces.length === 0) return []

  const unlockedSet = new Set<RareSurfaceId>(unlockedSurfaces)
  const unlockedDefs = RARE_SKINS.filter((skin) => unlockedSet.has(skin.id))
  if (unlockedDefs.length === 0) return []

  const candidates = unlockedDefs.map((skin) => ({
    skin,
    ...formatSkinUnlockNotification(skin),
  }))

  const admin = createAdminClient()

  // Avoid .in('title', [...]) with spaces because postgrest-js leaves values without
  // commas/parens unquoted in URLSearchParams; match the space-free prefix instead.
  const { data: existing, error: fetchError } = await admin
    .from('notifications')
    .select('title')
    .eq('user_id', userId)
    .eq('type', 'milestone')
    .like('title', 'Unlocked%')

  if (fetchError) {
    console.error('[kyt] Skin notification lookup error:', fetchError)
    return []
  }

  const existingTitles = new Set(
    (existing ?? [])
      .map((row) => row.title)
      .filter((t): t is string => typeof t === 'string')
  )

  const missing = candidates.filter((c) => !existingTitles.has(c.title))
  if (missing.length === 0) return []

  const inserted: ActivityItem[] = []

  // Insert each missing skin individually (at most 7) and ignore Postgres 23505
  // from the partial unique index so concurrent requests never abort sibling skins or throw.
  for (const item of missing) {
    const { data, error: insertError } = await admin
      .from('notifications')
      .insert({
        user_id: userId,
        type: 'milestone',
        thought_id: null,
        title: item.title,
        body: item.body,
      })
      .select('id, type, thought_id, title, body, is_read, created_at')
      .maybeSingle()

    if (insertError) {
      if (insertError.code === '23505') {
        continue
      }
      console.error('[kyt] Skin notification insert error:', insertError)
      continue
    }

    if (data) {
      inserted.push(data as ActivityItem)
    }
  }

  return inserted
}
