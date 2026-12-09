/**
 * Build-time helpers that render the AH monogram to PNG (via next/og) for the
 * apple-touch icon, PWA manifest icons and the Open Graph card. All of these
 * are statically generated during `next build`, so nothing runs at runtime.
 */
import { ImageResponse } from 'next/og'

const HEX = 'M24 4 L41.32 14 L41.32 34 L24 44 L6.68 34 L6.68 14 Z'
const MONO = ['M14.5 31.5 L19.25 16.5 L24 31.5', 'M16.4 26 L22.1 26', 'M27.5 16.5 L27.5 31.5', 'M35 16.5 L35 31.5', 'M27.5 24 L35 24']

export function monogramSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none"><defs><linearGradient id="g" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse"><stop stop-color="#22D3EE"/><stop offset="1" stop-color="#8B5CF6"/></linearGradient></defs><path d="${HEX}" fill="#0E1626" stroke="url(#g)" stroke-width="2.4" stroke-linejoin="round"/><g stroke="#E6EDF7" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${MONO.map((d) => `<path d="${d}"/>`).join('')}</g></svg>`
}

export const monogramDataUri = () => `data:image/svg+xml;base64,${Buffer.from(monogramSvg()).toString('base64')}`

/** Square app icon with the monogram centred on the brand background. */
export function iconResponse(size: number, padding = 0.14) {
  const inner = Math.round(size * (1 - padding * 2))
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#070B14',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={monogramDataUri()} width={inner} height={inner} alt="" />
      </div>
    ),
    { width: size, height: size },
  )
}
