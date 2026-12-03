import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  checkUrlsAndPii,
  logModerationEvent,
  moderateText,
  sanitizeUserText,
} from '@/lib/moderation'
import { isValidUuid, verifySameOriginRequest } from '@/lib/security'
import { BLUEPRINT_REPLY_TARGET } from '@/lib/unlocks'
import {
  getUserUnlockStatus,
  syncSkinUnlockNotifications,
} from '@/lib/unlocks-server'

const REPLY_COOLDOWN_SECONDS = 5
const MAX_REPLIES_PER_HOUR = 30

type ReplySlotResult = {
  allowed: boolean
  reason?: 'cooldown' | 'hourly_limit'
  wait_seconds?: number
}

type AtomicReplyResult = {
  error?: string
  reply?: {
    id: string
    thought_id: string
    alias: string
    content: string
    created_at: string
  }
  reply_count?: number
  thought_author_id?: string
  is_shadowbanned?: boolean
}

export async function GET(request: Request) {
  const thoughtId = new URL(request.url).searchParams.get('thoughtId')
  if (!isValidUuid(thoughtId)) {
    return NextResponse.json({ error: 'Invalid thoughtId', replies: [] }, { status: 400 })
  }

  const supabase = await createClient()
  const admin = createAdminClient()

  const [{ data: thought, error: thoughtError }, { data: authData }] = await Promise.all([
    admin
      .from('thoughts')
      .select('id, author_id, is_live, is_hidden, deleted_at')
      .eq('id', thoughtId)
      .maybeSingle(),
    supabase.auth.getUser(),
  ])

  if (thoughtError) {
    console.error('[kyt] Load parent thought error:', thoughtError)
    return NextResponse.json({ error: 'Could not load replies.' }, { status: 500 })
  }

  const viewerId = authData.user?.id ?? null
  const isAuthor = Boolean(viewerId && thought?.author_id === viewerId)

  // Return the same 404 for missing, soft-deleted, hidden, or non-live (non-author) thoughts
  // so soft-deleted vs. hard-deleted state is never leaked.
  if (
    !thought ||
    thought.deleted_at !== null ||
    thought.is_hidden ||
    (!thought.is_live && !isAuthor)
  ) {
    return NextResponse.json(
      { error: 'This thought is no longer available.', replies: [] },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    )
  }

  if (!isAuthor) {
    const [{ data: authorFlag }, { data: blockMatch }] = await Promise.all([
      admin
        .from('user_flags')
        .select('is_shadowbanned')
        .eq('user_id', thought.author_id)
        .eq('is_shadowbanned', true)
        .maybeSingle(),
      viewerId
        ? admin
            .from('blocks')
            .select('block_token')
            .eq('blocker_id', viewerId)
            .eq('blocked_author_id', thought.author_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ])

    if (authorFlag?.is_shadowbanned || blockMatch) {
      return NextResponse.json(
        { error: 'This thought is no longer available.', replies: [] },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      )
    }
  }

  const { data, error } = await supabase
    .from('public_replies')
    .select('id, thought_id, alias, content, created_at, is_mine')
    .eq('thought_id', thoughtId)
    .order('created_at', { ascending: true })
    .limit(100)

  if (error) {
    console.error('[kyt] Load replies error:', error)
    return NextResponse.json({ error: 'Could not load replies.' }, { status: 500 })
  }

  return NextResponse.json(
    { replies: data ?? [] },
    { headers: { 'Cache-Control': 'no-store' } }
  )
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
  const thoughtId = typeof body?.thoughtId === 'string' ? body.thoughtId.trim() : ''
  const rawContent = typeof body?.content === 'string' ? body.content : ''
  const content = sanitizeUserText(rawContent)

  if (!isValidUuid(thoughtId) || content.length < 1 || content.length > 200) {
    return NextResponse.json(
      { error: 'Replies must be between 1 and 200 characters.' },
      { status: 400 }
    )
  }

  // Deterministic local policy check (URLs / PII) runs before consuming a rate-limit slot
  // or calling OpenAI.
  const policyBlock = checkUrlsAndPii(content)
  if (policyBlock) {
    return NextResponse.json({ error: policyBlock.reason }, { status: 422 })
  }

  const admin = createAdminClient()

  // Verify target thought is live and not deleted before consuming a rate limit slot or calling OpenAI
  const { data: thought } = await admin
    .from('thoughts')
    .select('id, is_live, is_hidden, deleted_at')
    .eq('id', thoughtId)
    .maybeSingle()

  if (!thought || !thought.is_live || thought.is_hidden || thought.deleted_at) {
    return NextResponse.json({ error: 'This thought is no longer live.' }, { status: 404 })
  }

  // Atomic cooldown & hourly cap BEFORE calling OpenAI
  const { data: slotData, error: slotError } = await admin.rpc('consume_reply_slot', {
    p_user_id: user.id,
    p_cooldown_seconds: REPLY_COOLDOWN_SECONDS,
    p_max_per_hour: MAX_REPLIES_PER_HOUR,
  })

  if (slotError || !slotData) {
    console.error('[kyt] Reply rate limit RPC error:', slotError)
    return NextResponse.json({ error: 'Could not verify reply limit.' }, { status: 500 })
  }

  const slot = slotData as ReplySlotResult
  if (!slot.allowed) {
    if (slot.reason === 'hourly_limit') {
      const waitMins = Math.max(1, Math.ceil((slot.wait_seconds ?? 60) / 60))
      return NextResponse.json(
        { error: `Reply limit reached. Try again in ${waitMins}m.` },
        { status: 429 }
      )
    }
    return NextResponse.json(
      { error: 'Wait a few seconds before replying again.' },
      { status: 429 }
    )
  }

  let mod
  try {
    mod = await moderateText(content)
  } catch (err) {
    console.error('[kyt] Reply moderation error:', err)
    return NextResponse.json({ error: 'Safety check unavailable.' }, { status: 503 })
  }

  if (mod.decision === 'block') {
    await logModerationEvent({
      authorId: user.id,
      contentType: 'reply',
      thoughtId,
      content,
      result: mod,
    })
    return NextResponse.json({ error: mod.reason }, { status: 422 })
  }

  const isQuarantined = mod.decision === 'quarantine'

  // Atomic alias assignment + reply insert + non-shadowbanned reply_count update
  const { data: createdData, error: createError } = await admin.rpc('create_reply_atomic', {
    p_thought_id: thoughtId,
    p_author_id: user.id,
    p_content: content,
    p_is_hidden: isQuarantined,
  })

  if (createError || !createdData) {
    console.error('[kyt] Create reply RPC error:', createError)
    return NextResponse.json({ error: 'Could not save reply.' }, { status: 500 })
  }

  const created = createdData as AtomicReplyResult
  if (created.error === 'not_live' || !created.reply) {
    return NextResponse.json({ error: 'This thought is no longer live.' }, { status: 404 })
  }

  if (isQuarantined) {
    await logModerationEvent({
      authorId: user.id,
      contentType: 'reply',
      thoughtId,
      replyId: created.reply.id,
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

  // Notify thought author if someone else replied (unless replier is shadowbanned)
  if (
    created.thought_author_id &&
    created.thought_author_id !== user.id &&
    !created.is_shadowbanned
  ) {
    await admin.from('notifications').insert({
      user_id: created.thought_author_id,
      type: 'reply',
      thought_id: thoughtId,
      title: `${created.reply.alias} replied to your thought`,
      body: content.slice(0, 120),
    })

    if ((created.reply_count ?? 0) >= BLUEPRINT_REPLY_TARGET) {
      try {
        const authorUnlocks = await getUserUnlockStatus(created.thought_author_id)
        await syncSkinUnlockNotifications(
          created.thought_author_id,
          authorUnlocks.unlockedSurfaces
        )
      } catch (err) {
        console.error('[kyt] Blueprint unlock notification error:', err)
      }
    }
  }

  return NextResponse.json(
    {
      reply: { ...created.reply, is_mine: true },
      reply_count: created.reply_count ?? 1,
    },
    { status: 201 }
  )
}
