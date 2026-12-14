import { Suspense } from "react";
import { requireAdmin } from "@/lib/authorization/admin";
import { AdminNav } from "@/components/admin/admin-nav";
import { SignOutButton } from "@/components/admin/sign-out-button";
import { Logo } from "@/components/layout/logo";

// Every page under /admin/dashboard is rendered behind this check. The proxy
// also redirects unauthenticated visitors, but this is the authoritative gate.
async function AdminShell({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 md:flex-row md:gap-10 md:px-8">
      <aside className="md:sticky md:top-6 md:h-fit md:w-56 md:shrink-0">
        <div className="mb-4 flex items-center justify-between md:block">
          <Logo />
          <p className="text-ink-soft mt-2 hidden text-xs break-all md:block">
            {admin.email}
          </p>
        </div>
        <AdminNav />
        <div className="mt-2 hidden md:block">
          <SignOutButton />
        </div>
      </aside>
      <main id="main" className="min-w-0 flex-1 pb-16">
        {children}
        <div className="mt-10 md:hidden">
          <SignOutButton />
        </div>
      </main>
    </div>
  );
}

// Admin screens are per-user, per-request data behind a login: they are not
// meant to be prerendered, so skip instant-navigation validation here.
export const instant = false;

export default function DashboardLayout({
  children,
}: LayoutProps<"/admin/dashboard">) {
  return (
    <Suspense
      fallback={<p className="text-ink-soft p-8 text-sm">Loading admin…</p>}
    >
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
