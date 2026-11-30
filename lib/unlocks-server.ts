import { createAdminClient } from '@/lib/supabase/admin'
import { FOUNDING_COHORT_MAX_CYCLE } from './unlocks'

export type UnlockStatus = {
  newsprintUnlocked: boolean
  isFoundingCohort: boolean
  isSurvivorWinner: boolean
}

export async function getUserUnlockStatus(userId: string): Promise<UnlockStatus> {
  const admin = createAdminClient()

  const [{ data: survivorRow }, { data: foundingCycles }] = await Promise.all([
    admin
      .from('notifications')
      .select('id')
      .eq('user_id', userId)
      .eq('type', 'survivor')
      .limit(1)
      .maybeSingle(),
    admin
      .from('cycles')
      .select('id, is_active')
      .lte('cycle_number', FOUNDING_COHORT_MAX_CYCLE),
  ])

  const isSurvivorWinner = Boolean(survivorRow)
  const cycles = foundingCycles ?? []

  // Unlocked immediately while Cycles 1-10 are active, or permanently if the user posted in Cycles 1-10
  let isFoundingCohort = cycles.some((c) => c.is_active)

  if (!isFoundingCohort && cycles.length > 0) {
    const foundingCycleIds = cycles.map((c) => c.id)
    const { data: earlyThought } = await admin
      .from('thoughts')
      .select('id')
      .eq('author_id', userId)
      .in('cycle_id', foundingCycleIds)
      .limit(1)
      .maybeSingle()

    isFoundingCohort = Boolean(earlyThought)
  }

  return {
    newsprintUnlocked: isSurvivorWinner || isFoundingCohort,
    isFoundingCohort,
    isSurvivorWinner,
  }
}