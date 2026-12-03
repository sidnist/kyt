import { ImageResponse } from 'next/og'
import { notFound } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import { createAdminClient } from '@/lib/supabase/admin'
import { isValidUuid } from '@/lib/security'
import { stripInlineFormat } from '@/lib/inlineFormat'
import { LOGO_MARK } from '@/lib/logoMark'
import type { SurfaceId } from '@/lib/surfaces'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const OG_COLORS: Record<
  SurfaceId,
  { card: string; border: string; text: string; muted: string }
> = {
  obsidian: { card: '#111114', border: '#27272A', text: '#F4F4F5', muted: '#71717A' },
  receipt: { card: '#F4F1EA', border: '#D8D1C2', text: '#18181B', muted: '#71717A' },
  sticky: { card: '#FEF08A', border: '#EAB308', text: '#18181B', muted: '#713F12' },
  dusk: { card: '#161126', border: '#4F46E5', text: '#F4F4F5', muted: '#A5B4FC' },
  terminal: { card: '#050D07', border: '#10B981', text: '#6EE7B7', muted: '#059669' },
  newsprint: { card: '#F3EFE6', border: '#A8A29E', text: '#1C1917', muted: '#57534E' },
  gilded: { card: '#0E0C09', border: '#D97706', text: '#FFFBEB', muted: '#FDE68A' },
  ember: { card: '#130B08', border: '#F97316', text: '#FFF7ED', muted: '#FDBA74' },
  blueprint: { card: '#0A2240', border: '#7DD3FC', text: '#F0F9FF', muted: '#BAE6FD' },
  static: { card: '#0B0A14', border: '#A78BFA', text: '#F5F3FF', muted: '#C4B5FD' },
  kraft: { card: '#D4BC9B', border: '#8C6A43', text: '#231A10', muted: '#5A432B' },
  monolith: { card: '#060608', border: '#A1A1AA', text: '#FFFFFF', muted: '#A1A1AA' },
}

export default async function OgImage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  if (!isValidUuid(id)) {
    notFound()
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  )

  const { data: thought } = await supabase
    .from('public_thoughts')
    .select('content, surface, echo_count, reply_count')
    .eq('id', id)
    .maybeSingle()

  if (!thought) {
    const admin = createAdminClient()
    const { data: statusRow } = await admin
      .from('thoughts')
      .select('deleted_at')
      .eq('id', id)
      .maybeSingle()

    if (statusRow?.deleted_at) {
      notFound()
    }
  }

  const theme =
    OG_COLORS[(thought?.surface ?? 'obsidian') as SurfaceId] ?? OG_COLORS.obsidian
  const logoHeight = 36
  const logoWidth = Math.round((LOGO_MARK.width / LOGO_MARK.height) * logoHeight)

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: '#050507',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px 72px',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            color: '#F4F4F5',
            fontSize: 30,
            fontWeight: 700,
          }}
        >
          <svg
            width={logoWidth}
            height={logoHeight}
            viewBox={`${LOGO_MARK.minX} ${LOGO_MARK.minY} ${LOGO_MARK.width} ${LOGO_MARK.height}`}
            fill="none"
          >
            {LOGO_MARK.paths.map((path, index) => (
              <path
                key={index}
                d={path.d}
                fill={path.fill ?? '#F4F4F5'}
                fillRule={path.fillRule ?? 'nonzero'}
              />
            ))}
          </svg>
          <span style={{ fontSize: 20, color: '#71717A', fontWeight: 500 }}>
            ANONYMOUS · WIPES EVERY 24H
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            background: theme.card,
            border: `2px solid ${theme.border}`,
            borderRadius: 28,
            padding: '44px 48px',
            minHeight: 340,
            width: '100%',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex',
              color: theme.text,
              fontSize: 38,
              lineHeight: 1.35,
              fontWeight: 500,
              maxWidth: '100%',
              wordBreak: 'break-word',
              overflowWrap: 'anywhere',
            }}
          >
            {thought
              ? stripInlineFormat(thought.content).slice(0, 220)
              : 'This thought vanished in the 24h wipe. Key yours before midnight.'}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              color: theme.muted,
              fontSize: 22,
              marginTop: 28,
            }}
          >
            <span>
              {thought ? `${thought.echo_count} echoes · ${thought.reply_count} replies` : 'live board'}
            </span>
            <span>key your thoughts</span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      headers: {
        'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=60',
      },
    }
  )
}