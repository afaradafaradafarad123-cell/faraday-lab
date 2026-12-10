import { ImageResponse } from 'next/og'
import { monogramDataUri } from '@/lib/brand-image'

export const dynamic = 'force-static'
export const alt = 'مختبر قفص فاراداي والواي فاي | Abdelrahman Hesham'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/**
 * Loads one Cairo weight (arabic subset) at build time so Arabic letters shape
 * correctly in Satori. Returns null on any failure — the card then falls back
 * to its English text instead of failing the build.
 */
async function loadCairoFont(weight: number): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(`https://fonts.googleapis.com/css2?family=Cairo:wght@${weight}&display=swap`, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    }).then((r) => {
      if (!r.ok) throw new Error('font css failed')
      return r.text()
    })
    const arabic = css.split('/* arabic */')[1] ?? css
    const url = arabic.match(/url\((https:[^)]+\.woff2)\)/)?.[1]
    if (!url) return null
    return await fetch(url).then((r) => {
      if (!r.ok) throw new Error('font file failed')
      return r.arrayBuffer()
    })
  } catch {
    return null
  }
}

export default async function OpenGraphImage() {
  const [cairo600, cairo700] = await Promise.all([loadCairoFont(600), loadCairoFont(700)])
  const hasArabic = cairo600 !== null && cairo700 !== null
  const fonts = hasArabic
    ? [
        { name: 'Cairo', data: cairo600 as ArrayBuffer, weight: 600 as const, style: 'normal' as const },
        { name: 'Cairo', data: cairo700 as ArrayBuffer, weight: 700 as const, style: 'normal' as const },
      ]
    : undefined
  const fontFamily = hasArabic ? "'Cairo', sans-serif" : 'sans-serif'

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
          fontFamily,
          background:
            'radial-gradient(circle at 100% 0%, rgba(139,92,246,0.28), transparent 55%), radial-gradient(circle at 0% 100%, rgba(34,211,238,0.24), transparent 55%), #070B14',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={monogramDataUri()} width={88} height={88} alt="" />
          <div style={{ fontSize: 36, fontWeight: 600, letterSpacing: '0.02em' }}>Abdelrahman Hesham</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, direction: hasArabic ? 'rtl' : 'ltr' }}>
          <div style={{ fontSize: hasArabic ? 68 : 76, fontWeight: 700, lineHeight: 1.15 }}>
            {hasArabic ? 'مختبر قفص فاراداي والواي فاي' : 'Faraday Cage Wi-Fi Lab'}
          </div>
          <div style={{ fontSize: 32, color: '#8FA3BF', maxWidth: 980 }}>
            {hasArabic
              ? 'كيف تؤثر طبقات ورق الألومنيوم حول هوائي الراوتر على الإشارة على بُعد 3 م؟'
              : 'How do aluminium-foil layers around a router antenna change the signal 3 m away?'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 16, fontSize: 26, color: '#22D3EE' }}>
          <span>{hasArabic ? '0 – 6 طبقات' : '0 – 6 layers'}</span>
          <span style={{ color: '#8FA3BF' }}>·</span>
          <span>2.4 GHz</span>
          <span style={{ color: '#8FA3BF' }}>·</span>
          <span>{hasArabic ? 'dBm مقابل الطبقات' : 'dBm vs layers'}</span>
        </div>
      </div>
    ),
    { ...size, fonts },
  )
}
