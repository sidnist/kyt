import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { COMPOSER_SURFACES, FONTS, type SurfaceId } from '@/lib/surfaces'
import { isRareSurfaceId } from '@/lib/unlocks'
import { getUserUnlockStatus } from '@/lib/unlocks-server'
import { isValidUuid, verifySameOriginRequest } from '@/lib/security'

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
      .select('block_token, created_at')
      .eq('blocker_id', user.id)
      .order('created_at', { ascending: false }),
  ])

  return NextResponse.json(
    {
      settings: {
        default_surface: settings?.default_surface ?? 'obsidian',
        default_font: settings?.default_font ?? 'clean',
        sound_on: settings?.sound_on ?? true,
      },
      blocks: (blocks ?? []).map((b, idx) => ({
        id: b.block_token,
        label: `Blocked author #${idx + 1}`,
        created_at: b.created_at,
      })),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}

export async function PATCH(request: Request) {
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
  const admin = createAdminClient()

  const { data: existing } = await admin
    .from('user_settings')
    .select('default_surface, default_font, sound_on')
    .eq('user_id', user.id)
    .maybeSingle()

  let default_surface: SurfaceId =
    typeof existing?.default_surface === 'string' &&
    (BASE_SURFACES.has(existing.default_surface) ||
      isRareSurfaceId(existing.default_surface))
      ? (existing.default_surface as SurfaceId)
      : 'obsidian'

  const requestedSurface = body?.default_surface
  if (typeof requestedSurface === 'string') {
    if (BASE_SURFACES.has(requestedSurface)) {
      default_surface = requestedSurface as SurfaceId
    } else if (
      isRareSurfaceId(requestedSurface) &&
      requestedSurface !== default_surface
    ) {
      const { unlockedSurfaces } = await getUserUnlockStatus(user.id)
      if (unlockedSurfaces.includes(requestedSurface)) {
        default_surface = requestedSurface
      }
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
    console.error('[kyt] Failed to update user settings:', error)
    return NextResponse.json({ error: 'Could not save preferences.' }, { status: 500 })
  }

  return NextResponse.json({
    settings: { default_surface, default_font, sound_on },
  })
}

export async function DELETE(request: Request) {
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
  const admin = createAdminClient()

  if (body?.clearAll === true) {
    const { error } = await admin
      .from('blocks')
      .delete()
      .eq('blocker_id', user.id)

    if (error) {
      console.error('[kyt] Failed to clear blocks:', error)
      return NextResponse.json({ error: 'Could not unblock authors.' }, { status: 500 })
    }
    return NextResponse.json({ ok: true })
  }

  const blockId = typeof body?.blockId === 'string' ? body.blockId.trim() : ''

  if (!isValidUuid(blockId)) {
    return NextResponse.json({ error: 'Invalid blockId' }, { status: 400 })
  }

  const { error } = await admin
    .from('blocks')
    .delete()
    .eq('blocker_id', user.id)
    .eq('block_token', blockId)

  if (error) {
    console.error('[kyt] Failed to remove block:', error)
    return NextResponse.json({ error: 'Could not unblock author.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}