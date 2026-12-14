import { createServerClient } from "@supabase/ssr";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { NextResponse, type NextRequest } from "next/server";

// Refreshes the Supabase session cookie for /admin routes and keeps
// unauthenticated visitors out of the dashboard. This is only a first line of
// defence: every admin page and action re-checks the role on the server
// (see lib/authorization/admin.ts), and RLS enforces it in the database.
export async function proxy(request: NextRequest) {
  const config = getSupabasePublicConfig();
  const url = config?.url;
  const key = config?.key;
  const { pathname } = request.nextUrl;
  const isDashboard = pathname.startsWith("/admin/dashboard");

  const toLogin = () =>
    NextResponse.redirect(new URL("/admin/login", request.url));

  if (!url || !key) return isDashboard ? toLogin() : NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // getClaims() verifies the token signature locally when the project uses
  // asymmetric JWT keys (no network round trip per request) and refreshes an
  // expired session. The authoritative check is still getUser() in actions.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims ?? null;

  if (!user && isDashboard) {
    const redirect = toLogin();
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
