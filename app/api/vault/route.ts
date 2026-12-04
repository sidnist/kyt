import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { FrequencyId } from '@/lib/frequencies'
import type { FontId, SurfaceId } from '@/lib/surfaces'
import type { Survivor, VaultThought } from '@/lib/types'

export async function GET() {
  const supabase = await createClient()

  const [{ data: authData }, { data: survivorsData, error: survivorsError }] =
    await Promise.all([
      supabase.auth.getUser(),
      supabase
        .from('survivors')
        .select(
          'id, cycle_number, prompt, content, surface, font, frequency, echo_count, archived_at'
        )
        .order('cycle_number', { ascending: false })
        .limit(30),
    ])

  if (survivorsError) {
    console.error('[kyt] Load survivors error:', survivorsError)
    return NextResponse.json(
      { error: 'Could not load vault data.' },
      { status: 500 }
    )
  }

  const user = authData.user
  const survivors = (survivorsData ?? []) as Survivor[]

  if (!user) {
    return NextResponse.json(
      { vault: [] as VaultThought[], survivors },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  }

  const { data: rawVault, error: vaultError } = await supabase
    .from('thoughts')
    .select(
      'id, cycle_id, content, surface, font, frequency, echo_count, reply_count, is_live, created_at, cycles(cycle_number, prompt)'
    )
    .eq('author_id', user.id)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(50)

  if (vaultError) {
    console.error('[kyt] Load vault error:', vaultError)
    return NextResponse.json(
      { error: 'Could not load vault data.' },
      { status: 500 }
    )
  }

  const vault: VaultThought[] = (rawVault ?? []).map((row) => {
    const joined = Array.isArray(row.cycles) ? row.cycles[0] : row.cycles
    return {
      id: row.id,
      content: row.content,
      surface: row.surface as SurfaceId,
      font: row.font as FontId,
      frequency: (row.frequency ?? 'daily-prompt') as FrequencyId,
      echo_count: row.echo_count,
      reply_count: row.reply_count,
      is_live: row.is_live,
      created_at: row.created_at,
      cycle_number: joined?.cycle_number ?? 1,
      prompt: joined?.prompt ?? null,
    }
  })

  return NextResponse.json(
    { vault, survivors },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}
