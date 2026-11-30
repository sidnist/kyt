import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { COMPOSER_SURFACES, FONTS } from '@/lib/surfaces'
import { getUserUnlockStatus } from '@/lib/unlocks-server'

const BASE_SURFACES = new Set<string>(COMPOSER_SURFACES.map((s) => s.id))
const ALLOWED_FONTS = new Set<string>(FONTS.map((f) => f.id))

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
  }

  const admin = createAdminClient()

  const [{ data: settings }, { data: blocks }] = await Promise.all([
    admin
      .from('user_settings')
      .select('default_surface, default_font, sound_on')
      .eq('user_id', user.id)
      .maybeSingle(),
    admin
      .from('blocks')
      .select('blocked_author_id, created_at')
      .eq('blocker_id', user.id)
      .order('created_at', { ascending: false }),
  ])

  return NextResponse.json({
    settings: {
      default_surface: settings?.default_surface ?? 'obsidian',
      default_font: settings?.default_font ?? 'clean',
      sound_on: settings?.sound_on ?? true,
    },
    blocks: (blocks ?? []).map((b, idx) => ({
      blocked_author_id: b.blocked_author_id,
      label: `Blocked author #${idx + 1}`,
      created_at: b.created_at,
    })),
  })
}

export async function PATCH(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const admin = createAdminClient()

  const { data: existing } = await admin
    .from('user_settings')
    .select('default_surface, default_font, sound_on')
    .eq('user_id', user.id)
    .maybeSingle()

  let default_surface = existing?.default_surface ?? 'obsidian'
  if (BASE_SURFACES.has(body?.default_surface)) {
    default_surface = body.default_surface
  } else if (body?.default_surface === 'newsprint') {
    const { newsprintUnlocked } = await getUserUnlockStatus(user.id)
    if (newsprintUnlocked) {
      default_surface = 'newsprint'
    }
  }

  const default_font = ALLOWED_FONTS.has(body?.default_font)
    ? body.default_font
    : (existing?.default_font ?? 'clean')

  const sound_on =
    typeof body?.sound_on === 'boolean'
      ? body.sound_on
      : (existing?.sound_on ?? true)

  const { error } = await admin.from('user_settings').upsert(
    {
      user_id: user.id,
      default_surface,
      default_font,
      sound_on,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  )

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({
    settings: { default_surface, default_font, sound_on },
  })
}

export async function DELETE(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const admin = createAdminClient()

  if (body?.clearAll === true) {
    const { error } = await admin
      .from('blocks')
      .delete()
      .eq('blocker_id', user.id)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    return NextResponse.json({ ok: true })
  }

  const blockedAuthorId =
    typeof body?.blockedAuthorId === 'string' ? body.blockedAuthorId : ''

  if (!blockedAuthorId) {
    return NextResponse.json({ error: 'Missing blockedAuthorId' }, { status: 400 })
  }

  const { error } = await admin
    .from('blocks')
    .delete()
    .eq('blocker_id', user.id)
    .eq('blocked_author_id', blockedAuthorId)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}