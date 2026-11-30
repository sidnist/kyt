import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { logModerationEvent, moderateText } from '@/lib/moderation'
import { COMPOSER_SURFACES, FONTS, type SurfaceId } from '@/lib/surfaces'
import { getUserUnlockStatus } from '@/lib/unlocks-server'
import {
  FREQUENCIES,
  MAX_THOUGHTS_PER_CYCLE,
  MAX_THOUGHTS_PER_HOUR,
  POST_COOLDOWN_SECONDS,
  type FrequencyId,
} from '@/lib/frequencies'

const BASE_SURFACES = new Set<string>(COMPOSER_SURFACES.map((s) => s.id))
const ALLOWED_FONTS = new Set<string>(FONTS.map((f) => f.id))
const ALLOWED_FREQUENCIES = new Set<string>(FREQUENCIES.map((f) => f.id))

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const content = typeof body?.content === 'string' ? body.content.trim() : ''

  let surface: SurfaceId = BASE_SURFACES.has(body?.surface) ? body.surface : 'obsidian'
  if (body?.surface === 'newsprint') {
    const { newsprintUnlocked } = await getUserUnlockStatus(user.id)
    if (newsprintUnlocked) {
      surface = 'newsprint'
    }
  }

  const font = ALLOWED_FONTS.has(body?.font) ? body.font : 'clean'
  const frequency: FrequencyId = ALLOWED_FREQUENCIES.has(body?.frequency)
    ? body.frequency
    : 'daily-prompt'

  if (content.length < 1 || content.length > 280) {
    return NextResponse.json(
      { error: 'Thoughts must be between 1 and 280 characters.' },
      { status: 400 }
    )
  }

  const admin = createAdminClient()

  const { data: cycle, error: cycleError } = await admin
    .from('cycles')
    .select('id')
    .eq('is_active', true)
    .order('cycle_number', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (cycleError) {
    console.error('CYCLE QUERY ERROR:', cycleError)
    return NextResponse.json({ error: cycleError.message }, { status: 500 })
  }

  if (!cycle) {
    return NextResponse.json({ error: 'No active cycle right now.' }, { status: 503 })
  }

  // Three-layer anti-spam check in one query:
  // 1) 10 per cycle  2) 4 per rolling hour  3) 60s burst cooldown
  const now = Date.now()
  const oneHourAgoMs = now - 3_600_000
  const oneHourAgoIso = new Date(oneHourAgoMs).toISOString()

  const { data: recentRows, error: limitError } = await admin
    .from('thoughts')
    .select('cycle_id, created_at')
    .eq('author_id', user.id)
    .or(`cycle_id.eq.${cycle.id},created_at.gte.${oneHourAgoIso}`)
    .order('created_at', { ascending: false })
    .limit(20)

  if (limitError) {
    console.error('RATE LIMIT QUERY ERROR:', limitError)
    return NextResponse.json({ error: 'Could not verify post limit.' }, { status: 500 })
  }

  const rows = recentRows ?? []
  const cycleCount = rows.filter((r) => r.cycle_id === cycle.id).length

  if (cycleCount >= MAX_THOUGHTS_PER_CYCLE) {
    return NextResponse.json(
      {
        error: `You reached the ${MAX_THOUGHTS_PER_CYCLE}-thought limit for this cycle. Fresh slate at 00:00 UTC.`,
        remainingInCycle: 0,
      },
      { status: 429 }
    )
  }

  const mostRecent = rows[0]
  if (mostRecent) {
    const elapsedMs = now - new Date(mostRecent.created_at).getTime()
    const cooldownMs = POST_COOLDOWN_SECONDS * 1000
    if (elapsedMs < cooldownMs) {
      const waitSecs = Math.max(1, Math.ceil((cooldownMs - elapsedMs) / 1000))
      return NextResponse.json(
        {
          error: `Slow down — wait ${waitSecs}s before posting again.`,
          remainingInCycle: Math.max(0, MAX_THOUGHTS_PER_CYCLE - cycleCount),
        },
        { status: 429 }
      )
    }
  }

  const lastHourRows = rows.filter(
    (r) => new Date(r.created_at).getTime() >= oneHourAgoMs
  )
  if (lastHourRows.length >= MAX_THOUGHTS_PER_HOUR) {
    const oldestInWindow = lastHourRows[MAX_THOUGHTS_PER_HOUR - 1]
    const unlockMs = new Date(oldestInWindow.created_at).getTime() + 3_600_000
    const waitMins = Math.max(1, Math.ceil((unlockMs - now) / 60_000))
    return NextResponse.json(
      {
        error: `Max ${MAX_THOUGHTS_PER_HOUR} thoughts per hour. Try again in ${waitMins}m.`,
        remainingInCycle: Math.max(0, MAX_THOUGHTS_PER_CYCLE - cycleCount),
      },
      { status: 429 }
    )
  }

  let mod
  try {
    mod = await moderateText(content)
  } catch (err) {
    console.error('Moderation error:', err)
    return NextResponse.json(
      { error: 'Safety check unavailable. Try again in a moment.' },
      { status: 503 }
    )
  }

  if (mod.decision === 'block') {
    await logModerationEvent({
      authorId: user.id,
      contentType: 'thought',
      content,
      result: mod,
    })
    return NextResponse.json({ error: mod.reason }, { status: 422 })
  }

  const isQuarantined = mod.decision === 'quarantine'

  const { data: inserted, error } = await admin
    .from('thoughts')
    .insert({
      cycle_id: cycle.id,
      author_id: user.id,
      content,
      surface,
      font,
      frequency,
      is_hidden: isQuarantined,
    })
    .select('id, cycle_id, content, surface, font, frequency, echo_count, reply_count, created_at')
    .single()

  if (error || !inserted) {
    console.error('Insert thought error:', error)
    return NextResponse.json({ error: 'Could not publish thought.' }, { status: 500 })
  }

  const remainingInCycle = Math.max(0, MAX_THOUGHTS_PER_CYCLE - (cycleCount + 1))

  if (isQuarantined) {
    await logModerationEvent({
      authorId: user.id,
      contentType: 'thought',
      thoughtId: inserted.id,
      content,
      result: mod,
    })
    return NextResponse.json(
      {
        quarantined: true,
        message: mod.reason,
        remainingInCycle,
      },
      { status: 202 }
    )
  }

  return NextResponse.json(
    {
      thought: {
        ...inserted,
        is_mine: true,
        has_echoed: false,
      },
      remainingInCycle,
    },
    { status: 201 }
  )
}