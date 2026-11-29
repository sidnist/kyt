import { ImageResponse } from 'next/og'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ size: string }> }
) {
  const { size } = await params
  const dim = size === '512' ? 512 : 192

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: '#09090B',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: dim * 0.22,
          border: `${Math.max(4, dim * 0.03)}px solid #27272A`,
          color: '#F4F4F5',
          fontSize: dim * 0.38,
          fontWeight: 800,
          fontFamily: 'monospace',
          letterSpacing: '-0.05em',
        }}
      >
        kyt
      </div>
    ),
    { width: dim, height: dim }
  )
}