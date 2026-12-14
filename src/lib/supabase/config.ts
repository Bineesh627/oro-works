// Public Supabase settings. NEXT_PUBLIC_* values must be read with static
// property access so Next.js can inline them into the browser bundle.

export function getSupabasePublicConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

export function isSupabaseConfigured() {
  return getSupabasePublicConfig() !== null;
}
