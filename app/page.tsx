import { createClient } from '@/lib/supabase/server'
import KytShell from '@/components/KytShell'
import { EMPTY_UNLOCK_STATUS } from '@/lib/unlocks'
import { isAdminUser } from '@/lib/admin'
import type { ActivityItem, PublicThought, UserSettings } from '@/lib/types'

export const dynamic = 'force-dynamic'

const DEFAULT_SETTINGS: UserSettings = {
  default_surface: 'obsidian',
  default_font: 'clean',
  sound_on: true,
}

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

  // Keep SSR strictly limited to above-the-fold live board data + current user.
  // Vault, Survivors, settings, notifications, unlocks, and cycle quota hydrate lazily on the client.
  const [
    {
      data: { user },
    },
    { data: cycle },
    { data: thoughts },
  ] = await Promise.all([
    supabase.auth.getUser(),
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
  ])

  const isAdmin = isAdminUser(user)

  let initialThoughts = (thoughts ?? []) as PublicThought[]
  let initialActivity: ActivityItem[] = []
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
        initialVault={[]}
        initialSurvivors={[]}
        initialRemainingInCycle={null}
        initialSettings={DEFAULT_SETTINGS}
        initialActivity={initialActivity}
        unlockStatus={EMPTY_UNLOCK_STATUS}
        userEmail={user?.email ?? null}
        isSignedIn={Boolean(user)}
        isAdmin={isAdmin}
        initialMockReload={initialMockReload}
      />
    </>
  )
}
