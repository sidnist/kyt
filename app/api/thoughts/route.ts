import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  checkUrlsAndPii,
  logModerationEvent,
  moderateText,
  sanitizeUserText,
} from '@/lib/moderation'
import { verifySameOriginRequest } from '@/lib/security'
import { COMPOSER_SURFACES, FONTS, type SurfaceId } from '@/lib/surfaces'
import { isRareSurfaceId } from '@/lib/unlocks'
import {
  getUserUnlockStatus,
  syncSkinUnlockNotifications,
} from '@/lib/unlocks-server'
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

type RateLimitSlotResult = {
  allowed: boolean
  reason?: 'cycle_limit' | 'cooldown' | 'hourly_limit'
  wait_seconds?: number
  remaining_in_cycle?: number
}

export async function POST(request: Request) {
  const originError = verifySameOriginRequest(request)
  if (originError) return originError

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const rawContent = typeof body?.content === 'string' ? body.content : ''
  const content = sanitizeUserText(rawContent)

  let surface: SurfaceId = 'obsidian'
  if (typeof body?.surface === 'string' && BASE_SURFACES.has(body.surface)) {
    surface = body.surface as SurfaceId
  } else if (isRareSurfaceId(body?.surface)) {
    const { unlockedSurfaces } = await getUserUnlockStatus(user.id)
    if (unlockedSurfaces.includes(body.surface)) {
      surface = body.surface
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

  // Deterministic local policy check (URLs / PII) runs before consuming a rate-limit slot
  // or calling OpenAI, so normal users aren't penalized for accidentally pasting a link
  // and un-rate-limited attempts can't flood moderation_logs.
  const policyBlock = checkUrlsAndPii(content)
  if (policyBlock) {
    return NextResponse.json({ error: policyBlock.reason }, { status: 422 })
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
    console.error('[kyt] Cycle query error:', cycleError)
    return NextResponse.json({ error: 'Could not load active cycle.' }, { status: 500 })
  }

  if (!cycle) {
    return NextResponse.json({ error: 'No active cycle right now.' }, { status: 503 })
  }

  // Atomic 3-layer anti-spam check & reservation BEFORE OpenAI moderation
  // Prevents race conditions (TOCTOU), delete-to-reset, and OpenAI billing abuse.
  const { data: slotData, error: slotError } = await admin.rpc('consume_thought_slot', {
    p_user_id: user.id,
    p_cycle_id: cycle.id,
    p_max_per_cycle: MAX_THOUGHTS_PER_CYCLE,
    p_max_per_hour: MAX_THOUGHTS_PER_HOUR,
    p_cooldown_seconds: POST_COOLDOWN_SECONDS,
  })

  if (slotError || !slotData) {
    console.error('[kyt] Rate limit RPC error:', slotError)
    return NextResponse.json({ error: 'Could not verify post limit.' }, { status: 500 })
  }

  const slot = slotData as RateLimitSlotResult
  const remainingInCycle =
    typeof slot.remaining_in_cycle === 'number' ? slot.remaining_in_cycle : 0

  if (!slot.allowed) {
    if (slot.reason === 'cycle_limit') {
      return NextResponse.json(
        {
          error: `You reached the ${MAX_THOUGHTS_PER_CYCLE}-thought limit for this cycle. Fresh slate at 00:00 UTC.`,
          remainingInCycle: 0,
        },
        { status: 429 }
      )
    }

    if (slot.reason === 'cooldown') {
      const waitSecs = Math.max(1, Math.ceil(slot.wait_seconds ?? POST_COOLDOWN_SECONDS))
      return NextResponse.json(
        {
          error: `Slow down — wait ${waitSecs}s before posting again.`,
          remainingInCycle,
        },
        { status: 429 }
      )
    }

    const waitMins = Math.max(1, Math.ceil((slot.wait_seconds ?? 60) / 60))
    return NextResponse.json(
      {
        error: `Max ${MAX_THOUGHTS_PER_HOUR} thoughts per hour. Try again in ${waitMins}m.`,
        remainingInCycle,
      },
      { status: 429 }
    )
  }

  let mod
  try {
    mod = await moderateText(content)
  } catch (err) {
    console.error('[kyt] Moderation error:', err)
    return NextResponse.json(
      { error: 'Safety check unavailable. Try again in a moment.', remainingInCycle },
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
    return NextResponse.json({ error: mod.reason, remainingInCycle }, { status: 422 })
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
    console.error('[kyt] Insert thought error:', error)
    return NextResponse.json({ error: 'Could not publish thought.' }, { status: 500 })
  }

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

  // Record first_post_created strictly server-side when this is the user's very first non-deleted thought
  try {
    const { count: nonDeletedCount } = await admin
      .from('thoughts')
      .select('id', { count: 'exact', head: true })
      .eq('author_id', user.id)
      .is('deleted_at', null)

    if (nonDeletedCount === 1) {
      const { error: metricError } = await admin.rpc('increment_daily_metric', {
        p_event_name: 'first_post_created',
      })
      if (metricError) {
        console.error('[kyt] Increment first_post_created error:', metricError)
      }
    }
  } catch (err) {
    console.error('[kyt] First post metric check error:', err)
  }

  const nextUnlockStatus = await getUserUnlockStatus(user.id)
  const newNotifications = await syncSkinUnlockNotifications(
    user.id,
    nextUnlockStatus.unlockedSurfaces
  )

  return NextResponse.json(
    {
      thought: {
        ...inserted,
        is_mine: true,
        has_echoed: false,
      },
      remainingInCycle,
      unlockStatus: nextUnlockStatus,
      newNotifications,
    },
    { status: 201 }
  )
}
