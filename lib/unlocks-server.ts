import { createAdminClient } from '@/lib/supabase/admin'
import {
  FOUNDING_COHORT_MAX_CYCLE,
  computeUnlockedSurfaces,
  type UnlockProgress,
  type UnlockStatus,
} from './unlocks'

export type { UnlockStatus }

type JoinedCycle = {
  cycle_number: number | null
  ends_at: string | null
}

export async function getUserUnlockStatus(userId: string): Promise<UnlockStatus> {
  const admin = createAdminClient()

  const { data: userThoughts } = await admin
    .from('thoughts')
    .select(
      'id, cycle_id, content, surface, font, echo_count, reply_count, created_at, cycles(cycle_number, ends_at)'
    )
    .eq('author_id', userId)
    .eq('is_hidden', false)
    .limit(5000)

  const rows = userThoughts ?? []
  const distinctCycleIds = new Set<number>()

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
    if (replies > maxReplies) {
      maxReplies = replies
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
