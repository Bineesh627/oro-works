import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

// Stateless anonymous client for public reads. It never touches cookies, so
// it is safe inside `"use cache"` functions. Subject to RLS (anon role).
export function createSupabasePublicClient() {
  const config = getSupabasePublicConfig();
  if (!config) throw new Error("Supabase is not configured.");
  return createClient(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
