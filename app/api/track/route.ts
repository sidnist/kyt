import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { isValidUuid, verifySameOriginRequest } from '@/lib/security'
import {
  extractReferrerDomain,
  isClientLinkEventType,
  isDailyMetricEvent,
  isShareChannel,
  normalizeRef,
} from '@/lib/tracking'

export async function POST(request: Request) {
  const originError = verifySameOriginRequest(request)
  if (originError) return originError

  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid tracking payload.' }, { status: 400 })
  }

  const kind = typeof body.kind === 'string' ? body.kind : ''

  if (kind === 'share') {
    if (!isShareChannel(body.channel)) {
      return NextResponse.json({ error: 'Invalid share channel.' }, { status: 400 })
    }

    const rawThoughtId =
      typeof body.thoughtId === 'string' && body.thoughtId.trim()
        ? body.thoughtId.trim()
        : null
    if (rawThoughtId && !isValidUuid(rawThoughtId)) {
      return NextResponse.json({ error: 'Invalid thought id.' }, { status: 400 })
    }

    const admin = createAdminClient()
    const { error } = await admin.from('share_events').insert({
      thought_id: rawThoughtId,
      channel: body.channel,
    })

    if (error) {
      console.error('[kyt] Track share event error:', error)
      return NextResponse.json({ ok: false }, { status: 202 })
    }

    return NextResponse.json({ ok: true })
  }

  if (kind === 'link_click') {
    if (!isClientLinkEventType(body.eventType)) {
      return NextResponse.json({ error: 'Invalid link click event type.' }, { status: 400 })
    }

    const rawThoughtId =
      typeof body.thoughtId === 'string' && body.thoughtId.trim()
        ? body.thoughtId.trim()
        : null
    if (rawThoughtId && !isValidUuid(rawThoughtId)) {
      return NextResponse.json({ error: 'Invalid thought id.' }, { status: 400 })
    }

    const ref = normalizeRef(typeof body.ref === 'string' ? body.ref : null)
    const referrerDomain = extractReferrerDomain(
      typeof body.referrerDomain === 'string' ? body.referrerDomain : null,
      request.headers.get('host')
    )

    const admin = createAdminClient()
    const { error } = await admin.from('link_clicks').insert({
      thought_id: rawThoughtId,
      ref,
      referrer_domain: referrerDomain,
      event_type: body.eventType,
    })

    if (error) {
      console.error('[kyt] Track link click error:', error)
      return NextResponse.json({ ok: false }, { status: 202 })
    }

    return NextResponse.json({ ok: true })
  }

  if (kind === 'metric') {
    if (!isDailyMetricEvent(body.event) || body.event === 'first_post_created') {
      return NextResponse.json({ error: 'Invalid metric event.' }, { status: 400 })
    }

    const admin = createAdminClient()
    const { error } = await admin.rpc('increment_daily_metric', {
      p_event_name: body.event,
    })

    if (error) {
      console.error('[kyt] Track daily metric error:', error)
      return NextResponse.json({ ok: false }, { status: 202 })
    }

    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'Unsupported tracking kind.' }, { status: 400 })
}
