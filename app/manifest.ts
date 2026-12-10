import type { MetadataRoute } from 'next'

export const dynamic = 'force-static'

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'مختبر قفص فاراداي والواي فاي | Abdelrahman Hesham',
    short_name: 'مختبر فاراداي',
    description: 'مختبر افتراضي تفاعلي ثلاثي الأبعاد: طبقات ورق الألومنيوم مقابل شدة إشارة الواي فاي.',
    start_url: `${base}/`,
    scope: `${base}/`,
    display: 'standalone',
    orientation: 'any',
    background_color: '#070B14',
    theme_color: '#070B14',
    lang: 'ar',
    dir: 'rtl',
    icons: [
      { src: `${base}/icon.svg`, sizes: 'any', type: 'image/svg+xml' },
      { src: `${base}/icons/icon-192.png`, sizes: '192x192', type: 'image/png' },
      { src: `${base}/icons/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: `${base}/icons/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  }
}
