import { Instrument_Serif, Hanken_Grotesk, IBM_Plex_Mono } from 'next/font/google'
import './globals.css'
import ClientShell from './components/layout/ClientShell'
import { getOgImage } from '@/lib/assets'
import { isMockMarket } from '@/lib/mockMarket'

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-instrument',
  display: 'swap',
})

const hankenGrotesk = Hanken_Grotesk({
  subsets: ['latin'],
  variable: '--font-hanken',
  display: 'swap',
})

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-plex-mono',
  display: 'swap',
})

const TITLE = 'Meridian: a calmer way to understand the market'
const DESCRIPTION =
  'Meridian: a calmer way to understand the market. Live market data, paper trading and an AI tutor that explains it at your level.'
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://meridian-umber-one.vercel.app'

export function generateMetadata() {
  const ogImage = getOgImage()
  const images = ogImage ? [{ url: ogImage, width: 1200, height: 630, alt: 'Meridian' }] : undefined
  return {
    metadataBase: new URL(SITE_URL),
    title: TITLE,
    description: DESCRIPTION,
    openGraph: {
      title: TITLE,
      description: DESCRIPTION,
      siteName: 'Meridian',
      type: 'website',
      images,
    },
    twitter: {
      card: ogImage ? 'summary_large_image' : 'summary',
      title: TITLE,
      description: DESCRIPTION,
      images: ogImage ? [ogImage] : undefined,
    },
  }
}

// Runs before first paint so the saved theme never flashes. Dark is the
// default; anything other than a stored 'light' stays dark.
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('theme');document.documentElement.setAttribute('data-theme',t==='light'?'light':'dark')}catch(e){}})()`

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${instrumentSerif.variable} ${hankenGrotesk.variable} ${plexMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="font-sans antialiased">
        <ClientShell sampleData={isMockMarket()}>
          {children}
        </ClientShell>
      </body>
    </html>
  )
}
