'use client'

import { AIProvider } from '@/lib/aiContext'
import TopBar from './TopBar'
import Sidebar from './Sidebar'
import PageTransition from './PageTransition'

export default function ClientShell({ children }) {
  return (
    <AIProvider>
      <TopBar />
      <Sidebar />
      <main className="ml-56 mt-14 p-6 min-h-screen">
        <PageTransition>
          {children}
        </PageTransition>
      </main>
    </AIProvider>
  )
}