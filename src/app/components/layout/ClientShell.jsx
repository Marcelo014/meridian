'use client'

import { useCallback, useState } from 'react'
import { ClerkProvider } from '@clerk/nextjs'
import { MotionConfig } from 'framer-motion'
import { AIProvider } from '@/lib/aiContext'
import { IndexQuotesProvider } from '@/lib/indexQuotes'
import TopBar from './TopBar'
import TickerTape from './TickerTape'
import Sidebar from './Sidebar'
import PageTransition from './PageTransition'
import BottomChart from './BottomChart'

export default function ClientShell({ children, sampleData = false }) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  return (
    <ClerkProvider publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}>
      <MotionConfig reducedMotion="user">
        <AIProvider>
          <IndexQuotesProvider>
            <TopBar
              sampleData={sampleData}
              drawerOpen={drawerOpen}
              onToggleDrawer={() => setDrawerOpen(o => !o)}
            />
            <TickerTape />
            <Sidebar drawerOpen={drawerOpen} onCloseDrawer={closeDrawer} />
            {/* At least one window tall, so the decorative chart always sits
                at the bottom edge, even on short pages. */}
            <main
              className="md:ml-56 flex flex-col"
              style={{ marginTop: 'var(--chrome-h)', minHeight: 'calc(100dvh - var(--chrome-h))' }}>
              <div className="flex-1 min-w-0 px-4 py-6 md:p-8">
                <PageTransition>
                  {children}
                </PageTransition>
              </div>
              <BottomChart />
            </main>
          </IndexQuotesProvider>
        </AIProvider>
      </MotionConfig>
    </ClerkProvider>
  )
}
