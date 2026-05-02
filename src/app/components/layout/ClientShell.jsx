'use client'

import { ClerkProvider, useAuth } from '@clerk/nextjs'
import { AIProvider } from '@/lib/aiContext'
import TopBar from './TopBar'
import Sidebar from './Sidebar'
import PageTransition from './PageTransition'
import { useRouter, usePathname } from 'next/navigation'
import { useEffect } from 'react'

const PUBLIC_ROUTES = ['/', '/sign-in', '/sign-up']

function AuthGuard({ children }) {
  const { isLoaded, userId } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!isLoaded) return
    const isPublic = PUBLIC_ROUTES.some(route => pathname.startsWith(route))
    if (!userId && !isPublic) {
      window.location.href = '/sign-in'
    }
  }, [isLoaded, userId, pathname, router])

  if (!isLoaded) return null

  return children
}

export default function ClientShell({ children }) {
  return (
    <ClerkProvider publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}>
      <AuthGuard>
        <AIProvider>
          <TopBar />
          <Sidebar />
          <main className="ml-56 mt-14 p-6 min-h-screen">
            <PageTransition>
              {children}
            </PageTransition>
          </main>
        </AIProvider>
      </AuthGuard>
    </ClerkProvider>
  )
}