import { ImageResponse } from 'next/og'
import { monogramDataUri } from '@/lib/brand-image'

export const dynamic = 'force-static'
export const alt = 'Faraday Cage Wi-Fi Lab by Abdelrahman Hesham'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          color: '#E6EDF7',
          background:
            'radial-gradient(circle at 100% 0%, rgba(139,92,246,0.28), transparent 55%), radial-gradient(circle at 0% 100%, rgba(34,211,238,0.24), transparent 55%), #070B14',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={monogramDataUri()} width={88} height={88} alt="" />
          <div style={{ fontSize: 36, fontWeight: 600, letterSpacing: '0.02em' }}>Abdelrahman Hesham</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05 }}>Faraday Cage Wi-Fi Lab</div>
          <div style={{ fontSize: 32, color: '#8FA3BF', maxWidth: 900 }}>
            How do aluminium-foil layers around a router antenna change the signal 3 m away?
          </div>
        </div>
        <div style={{ display: 'flex', gap: 16, fontSize: 26, color: '#22D3EE' }}>
          <span>0 – 6 layers</span>
          <span style={{ color: '#8FA3BF' }}>·</span>
          <span>2.4 GHz</span>
          <span style={{ color: '#8FA3BF' }}>·</span>
          <span>dBm vs layers</span>
        </div>
      </div>
    ),
    size,
  )
}
