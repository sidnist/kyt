import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  computeIdentityHashes,
  isValidUuid,
  verifySameOriginRequest,
} from '@/lib/security'

export async function POST(request: Request) {
  const originError = verifySameOriginRequest(request)
  if (originError) return originError

  const adminUser = await requireAdmin()
  if (!adminUser) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const body = await request.json().catch(() => null)
  const action = typeof body?.action === 'string' ? body.action : ''
  const admin = createAdminClient()
  const nowIso = new Date().toISOString()

  if (action === 'approve_log') {
    const logId = typeof body?.logId === 'string' ? body.logId.trim() : ''
    if (!isValidUuid(logId)) {
      return NextResponse.json({ error: 'Invalid logId' }, { status: 400 })
    }

    const { data: log, error: fetchErr } = await admin
      .from('moderation_logs')
      .select('id, content_type, thought_id, reply_id')
      .eq('id', logId)
      .maybeSingle()

    if (fetchErr || !log) {
      return NextResponse.json({ error: 'Log not found' }, { status: 404 })
    }

    if (log.content_type === 'thought' && log.thought_id) {
      await admin
        .from('thoughts')
        .update({ is_hidden: false })
        .eq('id', log.thought_id)
    }

    if (log.content_type === 'reply' && log.reply_id) {
      await admin
        .from('replies')
        .update({ is_hidden: false })
        .eq('id', log.reply_id)

      if (log.thought_id) {
        await admin.rpc('recalculate_reply_count', {
          p_thought_id: log.thought_id,
        })
      }
    }

    await admin
      .from('moderation_logs')
      .update({ reviewed_at: nowIso })
      .eq('id', logId)

    return NextResponse.json({ ok: true })
  }

  if (action === 'dismiss_log') {
    const logId = typeof body?.logId === 'string' ? body.logId.trim() : ''
    if (!isValidUuid(logId)) {
      return NextResponse.json({ error: 'Invalid logId' }, { status: 400 })
    }

    await admin
      .from('moderation_logs')
      .update({ reviewed_at: nowIso })
      .eq('id', logId)

    return NextResponse.json({ ok: true })
  }

  if (action === 'nuke_thought') {
    const thoughtId = typeof body?.thoughtId === 'string' ? body.thoughtId.trim() : ''
    const logId = typeof body?.logId === 'string' ? body.logId.trim() : null
    if (!isValidUuid(thoughtId)) {
      return NextResponse.json({ error: 'Invalid thoughtId' }, { status: 400 })
    }

    await admin
      .from('reports')
      .update({ resolved_at: nowIso })
      .eq('thought_id', thoughtId)
      .is('resolved_at', null)

    await admin
      .from('moderation_logs')
      .update({ reviewed_at: nowIso })
      .eq('thought_id', thoughtId)
      .is('reviewed_at', null)

    if (logId && isValidUuid(logId)) {
      await admin
        .from('moderation_logs')
        .update({ reviewed_at: nowIso })
        .eq('id', logId)
    }

    const { error } = await admin
      .from('thoughts')
      .delete()
      .eq('id', thoughtId)

    if (error) {
      console.error('[kyt] Admin nuke_thought error:', error)
      return NextResponse.json({ error: 'Could not delete thought.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  }

  if (action === 'nuke_reply') {
    const replyId = typeof body?.replyId === 'string' ? body.replyId.trim() : ''
    const logId = typeof body?.logId === 'string' ? body.logId.trim() : null
    if (!isValidUuid(replyId)) {
      return NextResponse.json({ error: 'Invalid replyId' }, { status: 400 })
    }

    const { data: reply } = await admin
      .from('replies')
      .select('thought_id')
      .eq('id', replyId)
      .maybeSingle()

    await admin.from('replies').delete().eq('id', replyId)

    if (reply?.thought_id) {
      await admin.rpc('recalculate_reply_count', {
        p_thought_id: reply.thought_id,
      })
    }

    if (logId && isValidUuid(logId)) {
      await admin
        .from('moderation_logs')
        .update({ reviewed_at: nowIso })
        .eq('id', logId)
    }

    return NextResponse.json({ ok: true })
  }

  if (action === 'resolve_report') {
    const singleId = typeof body?.reportId === 'string' ? body.reportId.trim() : ''
    const multiIds: string[] = Array.isArray(body?.reportIds)
      ? body.reportIds
          .filter((id: unknown): id is string => typeof id === 'string')
          .map((id: string) => id.trim())
          .filter((id: string) => isValidUuid(id))
      : []

    const targetIds = multiIds.length > 0 ? multiIds : isValidUuid(singleId) ? [singleId] : []
    if (targetIds.length === 0) {
      return NextResponse.json({ error: 'Invalid reportId' }, { status: 400 })
    }

    await admin
      .from('reports')
      .update({ resolved_at: nowIso })
      .in('id', targetIds)

    return NextResponse.json({ ok: true })
  }

  if (action === 'shadowban') {
    const userId = typeof body?.userId === 'string' ? body.userId.trim() : ''
    const reason =
      typeof body?.reason === 'string' && body.reason.trim()
        ? body.reason.trim().slice(0, 200)
        : 'Admin shadowban'

    if (!isValidUuid(userId)) {
      return NextResponse.json({ error: 'Invalid userId' }, { status: 400 })
    }

    const { error } = await admin.from('user_flags').upsert(
      {
        user_id: userId,
        is_shadowbanned: true,
        reason,
        updated_at: nowIso,
      },
      { onConflict: 'user_id' }
    )

    if (error) {
      console.error('[kyt] Admin shadowban error:', error)
      return NextResponse.json({ error: 'Could not shadowban user.' }, { status: 500 })
    }

    // Persist salted identity hashes so deleting and recreating the account cannot evade the ban
    try {
      const { data: authData } = await admin.auth.admin.getUserById(userId)
      if (authData?.user) {
        const hashes = computeIdentityHashes(authData.user)
        if (hashes.length > 0) {
          await admin.from('banned_identities').upsert(
            hashes.map((identity_hash) => ({
              identity_hash,
              reason,
              updated_at: nowIso,
            })),
            { onConflict: 'identity_hash' }
          )
        }
      }
    } catch (err) {
      console.error('[kyt] Failed to persist banned identity hash:', err)
    }

    return NextResponse.json({ ok: true })
  }

  if (action === 'unshadowban') {
    const userId = typeof body?.userId === 'string' ? body.userId.trim() : ''
    if (!isValidUuid(userId)) {
      return NextResponse.json({ error: 'Invalid userId' }, { status: 400 })
    }

    const { error } = await admin
      .from('user_flags')
      .update({ is_shadowbanned: false, updated_at: nowIso })
      .eq('user_id', userId)

    if (error) {
      console.error('[kyt] Admin unshadowban error:', error)
      return NextResponse.json({ error: 'Could not unshadowban user.' }, { status: 500 })
    }

    try {
      const { data: authData } = await admin.auth.admin.getUserById(userId)
      if (authData?.user) {
        const hashes = computeIdentityHashes(authData.user)
        if (hashes.length > 0) {
          await admin
            .from('banned_identities')
            .delete()
            .in('identity_hash', hashes)
        }
      }
    } catch (err) {
      console.error('[kyt] Failed to clear banned identity hash:', err)
    }

    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 })
}
