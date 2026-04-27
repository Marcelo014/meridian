import { Inter } from 'next/font/google'
import './globals.css'
import TopBar from './components/layout/TopBar'
import Sidebar from './components/layout/Sidebar'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'Meridian',
  description: 'Calm stock dashboard for beginner investors',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <TopBar />
        <Sidebar />
        <main className="ml-56 mt-14 p-6 min-h-screen">
          {children}
        </main>
      </body>
    </html>
  )
}