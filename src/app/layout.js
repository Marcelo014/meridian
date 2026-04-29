import { Inter } from 'next/font/google'
import './globals.css'
import ClientShell from './components/layout/ClientShell'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'Meridian',
  description: 'Calm stock dashboard for beginner investors',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <ClientShell>
          {children}
        </ClientShell>
      </body>
    </html>
  )
}