import type { Metadata, Viewport } from 'next'
import { Cairo, Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'

// Fonts are downloaded at build time and self-hosted with the static export.
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const cairo = Cairo({ subsets: ['arabic', 'latin'], variable: '--font-cairo', display: 'swap' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' })

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
const title = 'Faraday Cage Wi-Fi Lab | Abdelrahman Hesham'
const description =
  'Interactive 3D virtual lab: how do 0–6 aluminium-foil layers around a Wi-Fi router antenna change the signal strength (dBm) on a laptop 3 m away?'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  applicationName: 'Faraday Cage Wi-Fi Lab',
  authors: [{ name: 'Abdelrahman Hesham' }],
  creator: 'Abdelrahman Hesham',
  keywords: ['Faraday cage', 'Wi-Fi', 'dBm', 'aluminium foil', 'physics lab', 'virtual lab', 'skin depth'],
  openGraph: {
    type: 'website',
    title,
    description,
    siteName: 'Abdelrahman Hesham',
    locale: 'ar_EG',
    alternateLocale: ['en_US'],
  },
  twitter: { card: 'summary_large_image', title, description, creator: 'Abdelrahman Hesham' },
  appleWebApp: { capable: true, title: 'Faraday Lab', statusBarStyle: 'black-translucent' },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#070B14',
  colorScheme: 'dark',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${inter.variable} ${cairo.variable} ${mono.variable} bg-bg`}
      suppressHydrationWarning
    >
      <body className="antialiased">{children}</body>
    </html>
  )
}
