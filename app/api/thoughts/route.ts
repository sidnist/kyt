import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { logModerationEvent, moderateText } from '@/lib/moderation'
import { COMPOSER_SURFACES, FONTS } from '@/lib/surfaces'

const ALLOWED_SURFACES = new Set<string>(COMPOSER_SURFACES.map((s) => s.id))
const ALLOWED_FONTS = new Set<string>(FONTS.map((f) => f.id))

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
  const surface = ALLOWED_SURFACES.has(body?.surface) ? body.surface : 'obsidian'
  const font = ALLOWED_FONTS.has(body?.font) ? body.font : 'clean'

  if (content.length < 1 || content.length > 280) {
    return NextResponse.json(
      { error: 'Thoughts must be between 1 and 280 characters.' },
      { status: 400 }
    )
  }

  const admin = createAdminClient()

  const cutoff = new Date(Date.now() - 15_000).toISOString()
  const { data: recent } = await admin
    .from('thoughts')
    .select('id')
    .eq('author_id', user.id)
    .gte('created_at', cutoff)
    .limit(1)

  if (recent && recent.length > 0) {
    return NextResponse.json(
      { error: 'Slow down — wait a few seconds before keying another thought.' },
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

  const isQuarantined = mod.decision === 'quarantine'

  const { data: inserted, error } = await admin
    .from('thoughts')
    .insert({
      cycle_id: cycle.id,
      author_id: user.id,
      content,
      surface,
      font,
      is_hidden: isQuarantined,
    })
    .select('id, cycle_id, content, surface, font, echo_count, reply_count, created_at')
    .single()

  if (error || !inserted) {
    console.error('Insert thought error:', error)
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
    },
    { status: 201 }
  )
}