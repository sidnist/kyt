import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: Request) {
  const adminUser = await requireAdmin()
  if (!adminUser) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const body = await request.json().catch(() => null)
  const action = typeof body?.action === 'string' ? body.action : ''
  const admin = createAdminClient()
  const nowIso = new Date().toISOString()

  if (action === 'approve_log') {
    const logId = typeof body?.logId === 'string' ? body.logId : ''
    if (!logId) {
      return NextResponse.json({ error: 'Missing logId' }, { status: 400 })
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
        const { count } = await admin
          .from('replies')
          .select('id', { count: 'exact', head: true })
          .eq('thought_id', log.thought_id)
          .eq('is_hidden', false)

        await admin
          .from('thoughts')
          .update({ reply_count: count ?? 0 })
          .eq('id', log.thought_id)
      }
    }

    await admin
      .from('moderation_logs')
      .update({ reviewed_at: nowIso })
      .eq('id', logId)

    return NextResponse.json({ ok: true })
  }

  if (action === 'dismiss_log') {
    const logId = typeof body?.logId === 'string' ? body.logId : ''
    if (!logId) {
      return NextResponse.json({ error: 'Missing logId' }, { status: 400 })
    }

    await admin
      .from('moderation_logs')
      .update({ reviewed_at: nowIso })
      .eq('id', logId)

    return NextResponse.json({ ok: true })
  }

  if (action === 'nuke_thought') {
    const thoughtId = typeof body?.thoughtId === 'string' ? body.thoughtId : ''
    const logId = typeof body?.logId === 'string' ? body.logId : null
    if (!thoughtId) {
      return NextResponse.json({ error: 'Missing thoughtId' }, { status: 400 })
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

    if (logId) {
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
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  }

  if (action === 'nuke_reply') {
    const replyId = typeof body?.replyId === 'string' ? body.replyId : ''
    const logId = typeof body?.logId === 'string' ? body.logId : null
    if (!replyId) {
      return NextResponse.json({ error: 'Missing replyId' }, { status: 400 })
    }

    const { data: reply } = await admin
      .from('replies')
      .select('thought_id')
      .eq('id', replyId)
      .maybeSingle()

    await admin.from('replies').delete().eq('id', replyId)

    if (reply?.thought_id) {
      const { count } = await admin
        .from('replies')
        .select('id', { count: 'exact', head: true })
        .eq('thought_id', reply.thought_id)
        .eq('is_hidden', false)

      await admin
        .from('thoughts')
        .update({ reply_count: count ?? 0 })
        .eq('id', reply.thought_id)
    }

    if (logId) {
      await admin
        .from('moderation_logs')
        .update({ reviewed_at: nowIso })
        .eq('id', logId)
    }

    return NextResponse.json({ ok: true })
  }

  if (action === 'resolve_report') {
    const reportId = typeof body?.reportId === 'string' ? body.reportId : ''
    if (!reportId) {
      return NextResponse.json({ error: 'Missing reportId' }, { status: 400 })
    }

    await admin
      .from('reports')
      .update({ resolved_at: nowIso })
      .eq('id', reportId)

    return NextResponse.json({ ok: true })
  }

  if (action === 'shadowban') {
    const userId = typeof body?.userId === 'string' ? body.userId : ''
    const reason =
      typeof body?.reason === 'string' && body.reason.trim()
        ? body.reason.trim()
        : 'Admin shadowban'

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 })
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
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  }

  if (action === 'unshadowban') {
    const userId = typeof body?.userId === 'string' ? body.userId : ''
    if (!userId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 })
    }

    const { error } = await admin
      .from('user_flags')
      .update({ is_shadowbanned: false, updated_at: nowIso })
      .eq('user_id', userId)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 })
}