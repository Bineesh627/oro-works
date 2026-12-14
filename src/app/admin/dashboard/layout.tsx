import { Suspense } from "react";
import { requireAdmin } from "@/lib/authorization/admin";
import { AdminNav } from "@/components/admin/admin-nav";
import { SignOutButton } from "@/components/admin/sign-out-button";
import { PageSkeleton } from "@/components/admin/skeletons";
import { Logo } from "@/components/layout/logo";

async function AdminEmail() {
  const admin = await requireAdmin();
  return (
    <p className="text-ink-soft mt-2 hidden text-xs break-all md:block">
      {admin.email}
    </p>
  );
}

// The authoritative gate: page content is only rendered after the admin check
// passes. The shell (sidebar) paints immediately and the content streams in
// behind a skeleton. Client navigations re-render only the page segment, so
// this check does not repeat on every click.
async function Gate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}

// Every page under /admin/dashboard is rendered behind this check. The proxy
// also redirects unauthenticated visitors, but this is the authoritative gate.
function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 md:flex-row md:gap-10 md:px-8">
      <aside className="md:sticky md:top-6 md:h-fit md:w-56 md:shrink-0">
        <div className="mb-4 flex items-center justify-between md:block">
          <Logo />
          <Suspense fallback={null}>
            <AdminEmail />
          </Suspense>
        </div>
        {/* usePathname() is runtime data on dynamic routes, so it needs a boundary. */}
        <Suspense fallback={<div className="h-40" aria-hidden />}>
          <AdminNav />
        </Suspense>
        <div className="mt-2 hidden md:block">
          <SignOutButton />
        </div>
      </aside>
      <main id="main" className="min-w-0 flex-1 pb-16">
        <Suspense fallback={<PageSkeleton />}>
          <Gate>{children}</Gate>
        </Suspense>
        <div className="mt-10 md:hidden">
          <SignOutButton />
        </div>
      </main>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: LayoutProps<"/admin/dashboard">) {
  return <AdminShell>{children}</AdminShell>;
}
