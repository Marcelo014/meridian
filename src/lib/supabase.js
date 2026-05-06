import { createClient } from '@supabase/supabase-js'

// Server-side Supabase client using the service role key.
// This bypasses Row Level Security and should ONLY be imported
// from server-side code (API routes, server components).
//
// NEVER import this from a client component. The service role key
// must never reach the browser.

let cachedClient = null

export function getSupabaseAdmin() {
  if (cachedClient) return cachedClient

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceKey) {
    throw new Error('Missing Supabase environment variables')
  }

  cachedClient = createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })

  return cachedClient
}