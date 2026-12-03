import { ImageResponse } from 'next/og'
import { LOGO_MARK } from '@/lib/logoMark'

export const alt = 'kyt - Key Your Thoughts'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  const logoHeight = 84
  const logoWidth = Math.round((LOGO_MARK.width / LOGO_MARK.height) * logoHeight)

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: '#09090B',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 80px',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span
            style={{
              fontSize: 20,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: '#A1A1AA',
              fontFamily: 'monospace',
            }}
          >
            24-HOUR CYCLES
          </span>
          <span
            style={{
              fontSize: 18,
              color: '#F97316',
              border: '1px solid rgba(249, 115, 22, 0.35)',
              background: 'rgba(249, 115, 22, 0.12)',
              borderRadius: 999,
              padding: '8px 18px',
              fontFamily: 'monospace',
            }}
          >
            WIPES AT 00:00 UTC
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 26,
            background: '#111114',
            border: '2px solid #27272A',
            borderRadius: 32,
            padding: '52px 56px',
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
                fill={path.fill ?? '#FFFFFF'}
                fillRule={path.fillRule ?? 'nonzero'}
              />
            ))}
          </svg>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div
              style={{
                display: 'flex',
                fontSize: 44,
                fontWeight: 700,
                color: '#F4F4F5',
                letterSpacing: '-0.02em',
              }}
            >
              key your thoughts
            </div>
            <div
              style={{
                display: 'flex',
                fontSize: 26,
                lineHeight: 1.4,
                color: '#A1A1AA',
              }}
            >
              Anonymous text board. Wipes every 24 hours at 00:00 UTC.
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontFamily: 'monospace',
            fontSize: 22,
            color: '#71717A',
          }}
        >
          <span>kyt.today</span>
          <span>anonymous publicly · saved privately</span>
        </div>
      </div>
    ),
    { ...size }
  )
}
