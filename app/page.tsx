import { createClient } from '@/lib/supabase/server'
import KytShell from '@/components/KytShell'
import { MAX_THOUGHTS_PER_CYCLE, type FrequencyId } from '@/lib/frequencies'
import type { PublicThought, Survivor, VaultThought } from '@/lib/types'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const [{ data: cycle }, { data: thoughts }, { data: survivors }, vaultResult] =
    await Promise.all([
      supabase
        .from('cycles')
        .select('id, cycle_number, prompt, ends_at')
        .eq('is_active', true)
        .order('cycle_number', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('public_thoughts')
        .select(
          'id, content, surface, font, frequency, echo_count, reply_count, created_at, is_mine, has_echoed'
        )
        .order('created_at', { ascending: false })
        .limit(60),
      supabase
        .from('survivors')
        .select(
          'id, cycle_number, prompt, content, surface, font, frequency, echo_count, archived_at'
        )
        .order('cycle_number', { ascending: false })
        .limit(30),
      user
        ? supabase
            .from('thoughts')
            .select(
              'id, cycle_id, content, surface, font, frequency, echo_count, reply_count, is_live, created_at, cycles(cycle_number, prompt)'
            )
            .order('created_at', { ascending: false })
            .limit(50)
        : Promise.resolve({ data: null }),
    ])

  const rawVault = vaultResult.data ?? []

  const vaultThoughts: VaultThought[] = rawVault.map((row) => {
    const joined = Array.isArray(row.cycles) ? row.cycles[0] : row.cycles
    return {
      id: row.id,
      content: row.content,
      surface: row.surface,
      font: row.font,
      frequency: (row.frequency ?? 'daily-prompt') as FrequencyId,
      echo_count: row.echo_count,
      reply_count: row.reply_count,
      is_live: row.is_live,
      created_at: row.created_at,
      cycle_number: joined?.cycle_number ?? 1,
      prompt: joined?.prompt ?? null,
    }
  })

  const usedThisCycle =
    user && cycle
      ? rawVault.filter((row) => row.cycle_id === cycle.id).length
      : 0

  const initialRemainingInCycle = user
    ? Math.max(0, MAX_THOUGHTS_PER_CYCLE - usedThisCycle)
    : null

  return (
    <KytShell
      initialCycle={cycle}
      initialThoughts={(thoughts ?? []) as PublicThought[]}
      initialVault={vaultThoughts}
      initialSurvivors={(survivors ?? []) as Survivor[]}
      initialRemainingInCycle={initialRemainingInCycle}
      isSignedIn={Boolean(user)}
    />
  )
}