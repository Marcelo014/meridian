import { clerkMiddleware } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

// Exact-match public routes
const PUBLIC_EXACT = ['/']

// Prefix-match public routes (these and anything beneath them are public)
const PUBLIC_PREFIXES = [
  '/sign-in',
  '/sign-up',
  '/stock/',       // /stock/AAPL, /stock/TSLA, etc.
  '/api/stock/',   // all read-only stock data endpoints
  '/data/',        // static public data files (e.g. globe-places.json)
]

function isPublicRoute(pathname) {
  if (PUBLIC_EXACT.includes(pathname)) return true
  return PUBLIC_PREFIXES.some(prefix => pathname.startsWith(prefix))
}

export default clerkMiddleware(async (auth, request) => {
  const { userId } = await auth()
  const pathname = request.nextUrl.pathname

  if (userId || isPublicRoute(pathname)) {
    return NextResponse.next()
  }

  // Unauthenticated and route is not public
  if (pathname.startsWith('/api/')) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  // Page request — redirect to sign-in
  const signInUrl = new URL('/sign-in', request.url)
  return NextResponse.redirect(signInUrl)
})

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}