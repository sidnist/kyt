import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { MAX_THOUGHTS_PER_CYCLE } from '@/lib/frequencies'
import type { FontId, SurfaceId } from '@/lib/surfaces'
import {
  getUserUnlockStatus,
  syncSkinUnlockNotifications,
} from '@/lib/unlocks-server'
import type { ActivityItem, UserSettings } from '@/lib/types'

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
  }

  const [
    { data: cycle },
    { data: settingsRow },
    { data: notificationsRows },
    unlockStatus,
  ] = await Promise.all([
    supabase
      .from('cycles')
      .select('id')
      .eq('is_active', true)
      .order('cycle_number', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('user_settings')
      .select('default_surface, default_font, sound_on')
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase
      .from('notifications')
      .select('id, type, thought_id, title, body, is_read, created_at')
      .eq('user_id', user.id)
      .is('dismissed_at', null)
      .order('created_at', { ascending: false })
      .limit(30),
    getUserUnlockStatus(user.id),
  ])

  const admin = createAdminClient()

  const [cycleThoughtCountResult, rateLimitCountResult, newSkinNotifs] =
    await Promise.all([
      cycle
        ? supabase
            .from('thoughts')
            .select('id', { count: 'exact', head: true })
            .eq('author_id', user.id)
            .eq('cycle_id', cycle.id)
            .is('deleted_at', null)
        : Promise.resolve({ count: 0, error: null }),
      cycle
        ? admin
            .from('rate_limit_events')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .eq('action', 'thought')
            .eq('cycle_id', cycle.id)
        : Promise.resolve({ count: 0, error: null }),
      unlockStatus.unlockedSurfaces.length > 0
        ? syncSkinUnlockNotifications(user.id, unlockStatus.unlockedSurfaces)
        : Promise.resolve([] as ActivityItem[]),
    ])

  const thoughtCount =
    !cycleThoughtCountResult.error && typeof cycleThoughtCountResult.count === 'number'
      ? cycleThoughtCountResult.count
      : 0
  const rlCount =
    !rateLimitCountResult.error && typeof rateLimitCountResult.count === 'number'
      ? rateLimitCountResult.count
      : 0
  const usedThisCycle = Math.max(thoughtCount, rlCount)
  const remainingInCycle = Math.max(0, MAX_THOUGHTS_PER_CYCLE - usedThisCycle)

  const settings: UserSettings = {
    default_surface: (settingsRow?.default_surface ?? 'obsidian') as SurfaceId,
    default_font: (settingsRow?.default_font ?? 'clean') as FontId,
    sound_on: settingsRow?.sound_on ?? true,
  }

  let activity = (notificationsRows ?? []) as ActivityItem[]
  if (newSkinNotifs.length > 0) {
    const seenIds = new Set<string>()
    activity = [...newSkinNotifs, ...activity]
      .filter((item) => {
        if (seenIds.has(item.id)) return false
        seenIds.add(item.id)
        return true
      })
      .slice(0, 30)
  }

  return NextResponse.json(
    {
      settings,
      activity,
      unlockStatus,
      remainingInCycle,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}
