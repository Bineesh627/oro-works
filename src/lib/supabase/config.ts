// Public Supabase settings. NEXT_PUBLIC_* values must be read with static
// property access so Next.js can inline them into the browser bundle.

function readPublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  // The older "anon" key name is accepted as a fallback for existing projects.
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )?.trim();
  return { url, key };
}

export function getSupabasePublicConfig() {
  const { url, key } = readPublicEnv();
  return url && key ? { url, key } : null;
}

export function isSupabaseConfigured() {
  return getSupabasePublicConfig() !== null;
}

// Names of the missing variables, for developer-facing error messages.
export function missingSupabaseEnv(): string[] {
  const { url, key } = readPublicEnv();
  const missing: string[] = [];
  if (!url) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!key) missing.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  return missing;
}
