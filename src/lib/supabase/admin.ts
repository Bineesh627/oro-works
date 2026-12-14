import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

// Service-level client that BYPASSES RLS. Server-only (the `server-only`
// import makes a client-bundle import a build error). Use it solely for
// operations that have already been validated and authorized, such as
// inserting a contact enquiry after validation and rate limiting.
export function createSupabaseAdminClient() {
  const config = getSupabasePublicConfig();
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!config || !secret) {
    throw new Error("Supabase secret key is not configured.");
  }
  return createClient(config.url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
