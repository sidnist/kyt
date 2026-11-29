import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { moderateText } from '@/lib/moderation'

export async function GET(request: Request) {
  const thoughtId = new URL(request.url).searchParams.get('thoughtId')
  if (!thoughtId) {
    return NextResponse.json({ error: 'Missing thoughtId' }, { status: 400 })
  }

  // Uses standard SSR client so public_replies enforces blocks and strips author_id
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('public_replies')
    .select('id, thought_id, alias, content, created_at, is_mine')
    .eq('thought_id', thoughtId)
    .order('created_at', { ascending: true })
    .limit(100)

  if (error) {
    return NextResponse.json({ error: 'Could not load replies.' }, { status: 500 })
  }

  return NextResponse.json({ replies: data ?? [] })
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const thoughtId = typeof body?.thoughtId === 'string' ? body.thoughtId : ''
  const content = typeof body?.content === 'string' ? body.content.trim() : ''

  if (!thoughtId || content.length < 1 || content.length > 200) {
    return NextResponse.json(
      { error: 'Replies must be between 1 and 200 characters.' },
      { status: 400 }
    )
  }

  const admin = createAdminClient()

  // 5-second reply cooldown
  const cutoff = new Date(Date.now() - 5_000).toISOString()
  const { data: recent } = await admin
    .from('replies')
    .select('id')
    .eq('author_id', user.id)
    .gte('created_at', cutoff)
    .limit(1)

  if (recent && recent.length > 0) {
    return NextResponse.json(
      { error: 'Wait a few seconds before replying again.' },
      { status: 429 }
    )
  }

  const { data: thought } = await admin
    .from('thoughts')
    .select('id, author_id, is_live, is_hidden')
    .eq('id', thoughtId)
    .maybeSingle()

  if (!thought || !thought.is_live || thought.is_hidden) {
    return NextResponse.json({ error: 'This thought is no longer live.' }, { status: 404 })
  }

  try {
    const mod = await moderateText(content)
    if (mod.flagged) {
      return NextResponse.json({ error: mod.reason }, { status: 422 })
    }
  } catch (err) {
    console.error('Reply moderation error:', err)
    return NextResponse.json({ error: 'Safety check unavailable.' }, { status: 503 })
  }

  // Deterministic per-thread alias: OP for creator, else reuse or assign #01, #02...
  let alias = 'OP'
  if (thought.author_id !== user.id) {
    const { data: existing } = await admin
      .from('replies')
      .select('alias')
      .eq('thought_id', thoughtId)
      .eq('author_id', user.id)
      .limit(1)
      .maybeSingle()

    if (existing?.alias) {
      alias = existing.alias
    } else {
      const { data: allAliases } = await admin
        .from('replies')
        .select('alias')
        .eq('thought_id', thoughtId)
        .neq('alias', 'OP')

      const maxNum = (allAliases ?? []).reduce((max, row) => {
        const num = parseInt(row.alias.replace('#', ''), 10)
        return Number.isNaN(num) ? max : Math.max(max, num)
      }, 0)

      alias = `#${String(maxNum + 1).padStart(2, '0')}`
    }
  }

  const { data: inserted, error } = await admin
    .from('replies')
    .insert({
      thought_id: thoughtId,
      author_id: user.id,
      alias,
      content,
    })
    .select('id, thought_id, alias, content, created_at')
    .single()

  if (error || !inserted) {
    return NextResponse.json({ error: 'Could not save reply.' }, { status: 500 })
  }

  // Self-healing reply count sync
  const { count } = await admin
    .from('replies')
    .select('id', { count: 'exact', head: true })
    .eq('thought_id', thoughtId)
    .eq('is_hidden', false)

  const replyCount = count ?? 1
  await admin
    .from('thoughts')
    .update({ reply_count: replyCount })
    .eq('id', thoughtId)

  return NextResponse.json(
    {
      reply: { ...inserted, is_mine: true },
      reply_count: replyCount,
    },
    { status: 201 }
  )
}