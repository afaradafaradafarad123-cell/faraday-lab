import type { Metadata, Viewport } from 'next'
import { Cairo, Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'

// Fonts are downloaded at build time and self-hosted with the static export.
// Cairo is the primary UI font (Arabic); Inter is kept for the English brand
// wordmark only; JetBrains Mono renders all numbers and dBm values (LTR).
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const cairo = Cairo({ weight: ['400', '600', '700'], subsets: ['arabic', 'latin'], variable: '--font-cairo', display: 'swap' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' })

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
const title = 'مختبر قفص فاراداي والواي فاي | Abdelrahman Hesham'
const description =
  'مختبر افتراضي تفاعلي ثلاثي الأبعاد: كيف يؤثر عدد طبقات ورق الألومنيوم (0–6) حول هوائي الراوتر على شدة الإشارة (dBm) على حاسوب يبعد 3 م؟'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  applicationName: 'مختبر قفص فاراداي والواي فاي',
  authors: [{ name: 'Abdelrahman Hesham' }],
  creator: 'Abdelrahman Hesham',
  keywords: ['قفص فاراداي', 'واي فاي', 'dBm', 'ورق الألومنيوم', 'عمق القشرة', 'مختبر فيزياء', 'Faraday cage', 'Wi-Fi', 'skin depth'],
  openGraph: {
    type: 'website',
    title,
    description,
    siteName: 'Abdelrahman Hesham',
    locale: 'ar_EG',
  },
  twitter: { card: 'summary_large_image', title, description, creator: 'Abdelrahman Hesham' },
  appleWebApp: { capable: true, title: 'مختبر فاراداي', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#070B14',
  colorScheme: 'dark light',
}

/**
 * Sets the day/night class before first paint so there is no flash of the
 * wrong theme. The choice is read from localStorage, falling back to the OS
 * preference (night by default). React state in lib/lab-store syncs with it.
 */
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('ah-faraday-theme');if(t)t=JSON.parse(t);if(t!=='dark'&&t!=='light')t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';var r=document.documentElement;r.classList.remove('dark','light');r.classList.add(t);r.style.colorScheme=t;r.dataset.theme=t;}catch(e){}})();`

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`dark ${inter.variable} ${cairo.variable} ${mono.variable} bg-bg`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  )
}
