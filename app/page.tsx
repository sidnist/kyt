import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import KytShell from '@/components/KytShell'
import { MAX_THOUGHTS_PER_CYCLE, type FrequencyId } from '@/lib/frequencies'
import type { FontId, SurfaceId } from '@/lib/surfaces'
import { EMPTY_UNLOCK_STATUS } from '@/lib/unlocks'
import {
  getUserUnlockStatus,
  syncSkinUnlockNotifications,
} from '@/lib/unlocks-server'
import { isAdminUser } from '@/lib/admin'
import type {
  ActivityItem,
  PublicThought,
  Survivor,
  UserSettings,
  VaultThought,
} from '@/lib/types'

export const dynamic = 'force-dynamic'

const JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      name: 'kyt',
      alternateName: ['kyt.today', 'Key Your Thoughts'],
      url: 'https://kyt.today',
    },
    {
      '@type': 'WebApplication',
      name: 'kyt',
      alternateName: 'Key Your Thoughts',
      url: 'https://kyt.today',
      applicationCategory: 'SocialNetworkingApplication',
      operatingSystem: 'Any',
      description:
        'Anonymous daily text board where every live post vanishes at 00:00 UTC.',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
  ],
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const [
    { data: cycle },
    { data: thoughts },
    { data: survivors },
    vaultResult,
    settingsResult,
    notificationsResult,
    unlockStatus,
  ] = await Promise.all([
    supabase
      .from('cycles')
      .select('id, cycle_number, prompt, ends_at')
      .eq('is_active', true)
      .order('cycle_number', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('public_thoughts')
      .select(
        'id, content, surface, font, frequency, echo_count, reply_count, created_at, is_mine, has_echoed'
      )
      .order('created_at', { ascending: false })
      .limit(60),
    supabase
      .from('survivors')
      .select(
        'id, cycle_number, prompt, content, surface, font, frequency, echo_count, archived_at'
      )
      .order('cycle_number', { ascending: false })
      .limit(30),
    user
      ? supabase
          .from('thoughts')
          .select(
            'id, cycle_id, content, surface, font, frequency, echo_count, reply_count, is_live, created_at, cycles(cycle_number, prompt)'
          )
          .eq('author_id', user.id)
          .is('deleted_at', null)
          .order('created_at', { ascending: false })
          .limit(50)
      : Promise.resolve({ data: null }),
    user
      ? supabase
          .from('user_settings')
          .select('default_surface, default_font, sound_on')
          .eq('user_id', user.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    user
      ? supabase
          .from('notifications')
          .select('id, type, thought_id, title, body, is_read, created_at')
          .eq('user_id', user.id)
          .is('dismissed_at', null)
          .order('created_at', { ascending: false })
          .limit(30)
      : Promise.resolve({ data: null }),
    user
      ? getUserUnlockStatus(user.id)
      : Promise.resolve(EMPTY_UNLOCK_STATUS),
  ])

  const rawVault = vaultResult.data ?? []

  const vaultThoughts: VaultThought[] = rawVault.map((row) => {
    const joined = Array.isArray(row.cycles) ? row.cycles[0] : row.cycles
    return {
      id: row.id,
      content: row.content,
      surface: row.surface as SurfaceId,
      font: row.font as FontId,
      frequency: (row.frequency ?? 'daily-prompt') as FrequencyId,
      echo_count: row.echo_count,
      reply_count: row.reply_count,
      is_live: row.is_live,
      created_at: row.created_at,
      cycle_number: joined?.cycle_number ?? 1,
      prompt: joined?.prompt ?? null,
    }
  })

  let usedThisCycle =
    user && cycle
      ? rawVault.filter((row) => row.cycle_id === cycle.id).length
      : 0

  if (user && cycle) {
    const admin = createAdminClient()
    const { count, error: rlError } = await admin
      .from('rate_limit_events')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('action', 'thought')
      .eq('cycle_id', cycle.id)

    if (!rlError && typeof count === 'number') {
      usedThisCycle = Math.max(usedThisCycle, count)
    }
  }

  const initialRemainingInCycle = user
    ? Math.max(0, MAX_THOUGHTS_PER_CYCLE - usedThisCycle)
    : null

  const initialSettings: UserSettings = {
    default_surface: (settingsResult.data?.default_surface ?? 'obsidian') as SurfaceId,
    default_font: (settingsResult.data?.default_font ?? 'clean') as FontId,
    sound_on: settingsResult.data?.sound_on ?? true,
  }

  const isAdmin = isAdminUser(user)

  let initialThoughts = (thoughts ?? []) as PublicThought[]
  let initialActivity = (notificationsResult.data ?? []) as ActivityItem[]

  if (user && unlockStatus.unlockedSurfaces.length > 0) {
    const newSkinNotifs = await syncSkinUnlockNotifications(
      user.id,
      unlockStatus.unlockedSurfaces
    )
    if (newSkinNotifs.length > 0) {
      const seenIds = new Set<string>()
      initialActivity = [...newSkinNotifs, ...initialActivity]
        .filter((item) => {
          if (seenIds.has(item.id)) return false
          seenIds.add(item.id)
          return true
        })
        .slice(0, 30)
    }
  }

  let initialMockReload = false
  if (
    process.env.NODE_ENV === 'development' &&
    !process.env.VERCEL &&
    !process.env.VERCEL_ENV
  ) {
    const resolvedParams = await searchParams
    if (resolvedParams.mock_tags === '1') {
      const { getDevMockNotifications, getDevMockThoughts } = await import(
        '@/lib/dev-mock-thoughts'
      )
      initialThoughts = getDevMockThoughts()
      initialActivity = getDevMockNotifications()
    }
    if (resolvedParams.mock_reload === '1') {
      initialMockReload = true
    }
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(JSON_LD).replace(/</g, '\\u003c'),
        }}
      />
      <h1 className="sr-only">
        kyt - Key Your Thoughts, an anonymous 24-hour text board
      </h1>
      <KytShell
        initialCycle={cycle}
        initialThoughts={initialThoughts}
        initialVault={vaultThoughts}
        initialSurvivors={(survivors ?? []) as Survivor[]}
        initialRemainingInCycle={initialRemainingInCycle}
        initialSettings={initialSettings}
        initialActivity={initialActivity}
        unlockStatus={unlockStatus}
        userEmail={user?.email ?? null}
        isSignedIn={Boolean(user)}
        isAdmin={isAdmin}
        initialMockReload={initialMockReload}
      />
    </>
  )
}