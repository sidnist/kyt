import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifySameOriginRequest } from '@/lib/security'

function incrementMap(map: Record<string, number>, key: string) {
  map[key] = (map[key] ?? 0) + 1
}

function getTopKey(map: Record<string, number>): string | null {
  let bestKey: string | null = null
  let bestVal = 0
  for (const [k, v] of Object.entries(map)) {
    if (v > bestVal) {
      bestKey = k
      bestVal = v
    }
  }
  return bestKey
}

export async function POST(request: Request) {
  const originError = verifySameOriginRequest(request, { requireJson: false })
  if (originError) return originError

  const adminUser = await requireAdmin()
  if (!adminUser) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const admin = createAdminClient()

  const { data: cycle, error: cycleError } = await admin
    .from('cycles')
    .select('id, cycle_number, prompt')
    .eq('is_active', true)
    .order('cycle_number', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (cycleError || !cycle) {
    console.error('[kyt] Snapshot active cycle error:', cycleError)
    return NextResponse.json({ error: 'No active cycle found.' }, { status: 404 })
  }

  const sinceIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

  const [
    { data: cycleThoughts, error: thoughtsError },
    { count: shareCount },
    { count: linkViews },
    { count: boardConversions },
  ] = await Promise.all([
    admin
      .from('thoughts')
      .select('author_id, frequency, surface, font, echo_count, reply_count')
      .eq('cycle_id', cycle.id)
      .is('deleted_at', null)
      .limit(5000),
    admin
      .from('share_events')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', sinceIso),
    admin
      .from('link_clicks')
      .select('id', { count: 'exact', head: true })
      .eq('event_type', 'view')
      .gte('created_at', sinceIso),
    admin
      .from('link_clicks')
      .select('id', { count: 'exact', head: true })
      .eq('event_type', 'enter_board')
      .gte('created_at', sinceIso),
  ])

  if (thoughtsError) {
    console.error('[kyt] Snapshot thoughts query error:', thoughtsError)
    return NextResponse.json({ error: 'Could not read active cycle thoughts.' }, { status: 500 })
  }

  const rows = cycleThoughts ?? []
  const uniqueAuthors = new Set<string>()
  const frequencyBreakdown: Record<string, number> = {}
  const surfaceBreakdown: Record<string, number> = {}
  const fontBreakdown: Record<string, number> = {}

  let totalEchoes = 0
  let totalReplies = 0
  let promptResponses = 0

  for (const row of rows) {
    if (typeof row.author_id === 'string' && row.author_id) {
      uniqueAuthors.add(row.author_id)
    }
    const freq = row.frequency ?? 'daily-prompt'
    const surface = row.surface ?? 'obsidian'
    const font = row.font ?? 'clean'
    incrementMap(frequencyBreakdown, freq)
    incrementMap(surfaceBreakdown, surface)
    incrementMap(fontBreakdown, font)
    if (freq === 'daily-prompt') {
      promptResponses += 1
    }
    totalEchoes += typeof row.echo_count === 'number' ? row.echo_count : 0
    totalReplies += typeof row.reply_count === 'number' ? row.reply_count : 0
  }

  const basePayload = {
    cycle_number: cycle.cycle_number,
    prompt: cycle.prompt,
    total_thoughts: rows.length,
    unique_posters: uniqueAuthors.size,
    total_echoes: totalEchoes,
    total_replies: totalReplies,
    prompt_responses: promptResponses,
    top_frequency: getTopKey(frequencyBreakdown),
    frequency_breakdown: frequencyBreakdown,
    surface_breakdown: surfaceBreakdown,
    font_breakdown: fontBreakdown,
    share_count: shareCount ?? 0,
    link_views: linkViews ?? 0,
    board_conversions: boardConversions ?? 0,
    captured_at: new Date().toISOString(),
  }

  let { error: upsertError } = await admin
    .from('cycle_stats')
    .upsert({ ...basePayload, cycle_id: cycle.id }, { onConflict: 'cycle_number' })

  // Fallback if cycle_stats.cycle_id was created as uuid while cycles.id is integer
  if (upsertError?.code === '22P02') {
    const retry = await admin
      .from('cycle_stats')
      .upsert({ ...basePayload, cycle_id: null }, { onConflict: 'cycle_number' })
    upsertError = retry.error
  }

  if (upsertError) {
    console.error('[kyt] Snapshot upsert error:', upsertError)
    return NextResponse.json({ error: 'Could not save cycle snapshot.' }, { status: 500 })
  }

  return NextResponse.json({
    ok: true,
    cycleNumber: cycle.cycle_number,
    totalThoughts: rows.length,
  })
}
