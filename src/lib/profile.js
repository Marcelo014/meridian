import { getSupabaseAdmin } from './supabase'

// Ensures a user has rows in `profiles` and `ai_preferences`.
// Called from API routes that need user data.
// Returns the profile row.

export async function ensureProfile(clerkUserId) {
  if (!clerkUserId) {
    throw new Error('ensureProfile called without clerkUserId')
  }

  const supabase = getSupabaseAdmin()

  // Check if profile exists
  const { data: existing, error: fetchError } = await supabase
    .from('profiles')
    .select('*')
    .eq('clerk_user_id', clerkUserId)
    .maybeSingle()

  if (fetchError) {
    throw new Error(`Failed to fetch profile: ${fetchError.message}`)
  }

  if (existing) return existing

  // Create profile FIRST (ai_preferences has a foreign key to it)
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .insert({ clerk_user_id: clerkUserId })
    .select()
    .single()

  if (profileError) {
    // Race condition: another request created the profile between our
    // check and our insert. Re-fetch and return that one.
    if (profileError.code === '23505') {
      const { data: raceWinner } = await supabase
        .from('profiles')
        .select('*')
        .eq('clerk_user_id', clerkUserId)
        .single()
      if (raceWinner) return raceWinner
    }
    throw new Error(`Failed to create profile: ${profileError.message}`)
  }

  // Now create AI preferences
  const { error: prefsError } = await supabase
    .from('ai_preferences')
    .insert({ clerk_user_id: clerkUserId })

  if (prefsError) {
    // Profile created but prefs didn't — clean up to avoid orphans
    await supabase
      .from('profiles')
      .delete()
      .eq('clerk_user_id', clerkUserId)
    throw new Error(`Failed to create AI preferences: ${prefsError.message}`)
  }

  return profile
}