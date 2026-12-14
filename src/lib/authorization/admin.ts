import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type AdminContext = { userId: string; email: string };

export class UnauthorizedError extends Error {
  constructor() {
    super("Not authorized");
    this.name = "UnauthorizedError";
  }
}

async function hasAdminRole(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
) {
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  return profile?.role === "admin";
}

// Page gate (reads only). The token signature is verified with getClaims()
// (local for asymmetric JWT keys, so no extra network round trip), then the
// role is read live from `profiles`. Mutations use getAdminStrict below.
export const getAdmin = cache(async (): Promise<AdminContext | null> => {
  if (!isSupabaseConfigured()) return null;
  // Identity is per-request data: never attempt to prerender it.
  await connection();

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  if (!(await hasAdminRole(supabase, claims.sub))) return null;
  return {
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
  };
});

// Strict check for every server action: asks the Supabase Auth server
// (getUser, not getSession), so a revoked or deleted user is refused at once.
// Never trust anything the browser sends about identity or role.
const getAdminStrict = cache(async (): Promise<AdminContext | null> => {
  if (!isSupabaseConfigured()) return null;
  await connection();

  const supabase = await createSupabaseServerClient();
  // The subject comes from the (locally decoded) token; the role lookup and
  // the Auth-server check then run in parallel (one round trip, not two).
  // The result only counts when the Auth server confirms the same user.
  const { data: claimData } = await supabase.auth.getClaims();
  const sub = claimData?.claims?.sub;
  if (!sub) return null;
  const [{ data: userData, error }, isAdmin] = await Promise.all([
    supabase.auth.getUser(),
    hasAdminRole(supabase, sub),
  ]);
  const user = userData.user;
  if (error || !user || user.id !== sub || !isAdmin) return null;
  return { userId: user.id, email: user.email ?? "" };
});

// For admin pages and layouts: redirect to the login page.
export async function requireAdmin(): Promise<AdminContext> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

// For server actions and route handlers: throw so the operation never runs.
export async function assertAdmin(): Promise<AdminContext> {
  const admin = await getAdminStrict();
  if (!admin) throw new UnauthorizedError();
  return admin;
}
