import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

// Cookie-based client acting as the signed-in user. Subject to RLS.
// Use for admin pages and server actions. Requires request context, so it
// cannot be used inside `"use cache"` functions.
export async function createSupabaseServerClient() {
  // Session handling reads the clock: always render at request time (this
  // also keeps admin pages from running during the build).
  await connection();
  const config = getSupabasePublicConfig();
  if (!config) throw new Error("Supabase is not configured.");
  const cookieStore = await cookies();

  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // The proxy refreshes the session, so this is safe to ignore.
        }
      },
    },
  });
}
