import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isValidUuid, verifySameOriginRequest } from '@/lib/security'
import {
  formatReportReason,
  isReportReasonId,
  sanitizeReportDetails,
} from '@/lib/reports'

export async function POST(request: Request) {
  const originError = verifySameOriginRequest(request)
  if (originError) return originError

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const thoughtId = typeof body?.thoughtId === 'string' ? body.thoughtId.trim() : ''
  const replyId =
    typeof body?.replyId === 'string' && body.replyId.trim()
      ? body.replyId.trim()
      : null

  if (!isValidUuid(thoughtId)) {
    return NextResponse.json({ error: 'Invalid thought id.' }, { status: 400 })
  }

  if (replyId && !isValidUuid(replyId)) {
    return NextResponse.json({ error: 'Invalid reply id.' }, { status: 400 })
  }

  let storedReason = ''
  if (isReportReasonId(body?.reasonId)) {
    const details = typeof body?.details === 'string' ? body.details : undefined
    storedReason = formatReportReason(body.reasonId, details)
  } else if (typeof body?.reason === 'string' && body.reason.trim()) {
    storedReason = sanitizeReportDetails(body.reason)
  }

  if (!storedReason) {
    return NextResponse.json(
      { error: 'Please select a valid report reason.' },
      { status: 400 }
    )
  }

  const rpcPayload: { p_thought_id: string; p_reason: string; p_reply_id?: string } = {
    p_thought_id: thoughtId,
    p_reason: storedReason,
  }
  if (replyId) {
    rpcPayload.p_reply_id = replyId
  }

  const { error } = await supabase.rpc('report_content', rpcPayload)

  if (error) {
    if (error.message?.includes('Report limit reached')) {
      return NextResponse.json(
        { error: 'Too many reports submitted. Please wait before trying again.' },
        { status: 429 }
      )
    }
    if (error.message?.includes('Authentication required')) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 })
    }
    console.error('[kyt] Report content error:', error)
    return NextResponse.json(
      { error: 'Could not submit report. Please try again.' },
      { status: 500 }
    )
  }

  return NextResponse.json({ ok: true, reason: storedReason })
}
