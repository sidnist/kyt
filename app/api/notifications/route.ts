import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifySameOriginRequest } from '@/lib/security'
import {
  getUserUnlockStatus,
  syncSkinUnlockNotifications,
} from '@/lib/unlocks-server'

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
  }

  try {
    const { unlockedSurfaces } = await getUserUnlockStatus(user.id)
    if (unlockedSurfaces.length > 0) {
      await syncSkinUnlockNotifications(user.id, unlockedSurfaces)
    }
  } catch (err) {
    console.error('[kyt] Skin notification sync error:', err)
  }

  const { data, error } = await supabase
    .from('notifications')
    .select('id, type, thought_id, title, body, is_read, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(30)

  if (error) {
    console.error('[kyt] Load notifications error:', error)
    return NextResponse.json({ error: 'Could not load notifications.' }, { status: 500 })
  }

  return NextResponse.json(
    { notifications: data ?? [] },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}

export async function PATCH(request: Request) {
  const originError = verifySameOriginRequest(request, { requireJson: false })
  if (originError) return originError

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
  }

  // Use admin client strictly scoped to user_id and is_read only,
  // so clients have no direct UPDATE privilege on notifications (prevents forging type='survivor').
  const admin = createAdminClient()
  const { error } = await admin
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', user.id)
    .eq('is_read', false)

  if (error) {
    console.error('[kyt] Mark notifications read error:', error)
    return NextResponse.json({ error: 'Could not update notifications.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
