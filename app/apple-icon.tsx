import { ImageResponse } from 'next/og'

export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

export default function AppleIcon() {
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
          color: '#F4F4F5',
          fontSize: 68,
          fontWeight: 800,
          fontFamily: 'monospace',
          letterSpacing: '-0.05em',
        }}
      >
        kyt
      </div>
    ),
    { ...size }
  )
}