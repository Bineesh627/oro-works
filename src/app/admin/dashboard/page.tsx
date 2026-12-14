import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { EmptyState, PageHeader, StatusBadge } from "@/components/admin/ui";
import { LinkButton } from "@/components/ui/button";
import { OverviewSkeleton } from "@/components/admin/skeletons";
import {
  getAdminEnquiries,
  getAdminProjects,
  getDashboardStats,
} from "@/features/admin/queries";

export const metadata: Metadata = { title: "Overview" };

const dateFmt = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeZone: "Asia/Kolkata",
});

// The heading and button render immediately; the numbers stream in.
export default function OverviewPage() {
  return (
    <>
      <PageHeader
        title="Overview"
        actions={
          <LinkButton href="/admin/dashboard/projects/new">
            New project
          </LinkButton>
        }
      />
      <Suspense fallback={<OverviewSkeleton />}>
        <OverviewData />
      </Suspense>
    </>
  );
}

async function OverviewData() {
  const [stats, projects, enquiries] = await Promise.all([
    getDashboardStats(),
    getAdminProjects(5),
    getAdminEnquiries(5),
  ]);
  const tiles = [
    { label: "Projects", value: stats.projects },
    { label: "Published", value: stats.published },
    { label: "Drafts", value: stats.drafts },
    { label: "Categories", value: stats.categories },
    { label: "New enquiries", value: stats.newEnquiries },
  ];
  return (
    <>
      <dl className="mb-10 grid grid-cols-2 gap-4 md:grid-cols-5">
        {tiles.map((t) => (
          <Card key={t.label} className="p-4">
            <dt className="text-ink-soft text-xs">{t.label}</dt>
            <dd className="font-display mt-1 text-3xl font-semibold">
              {t.value}
            </dd>
          </Card>
        ))}
      </dl>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="recent-projects">
          <h2
            id="recent-projects"
            className="font-display mb-3 text-lg font-semibold"
          >
            Recently updated projects
          </h2>
          {projects.length === 0 ? (
            <EmptyState>No projects yet.</EmptyState>
          ) : (
            <ul className="divide-line border-line divide-y rounded-2xl border">
              {projects.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-3 p-4"
                >
                  <Link
                    href={`/admin/dashboard/projects/${p.id}`}
                    className="hover:text-cyan min-w-0 truncate text-sm"
                  >
                    {p.title}
                  </Link>
                  <StatusBadge tone={p.isPublished ? "good" : "muted"}>
                    {p.isPublished ? "Published" : "Draft"}
                  </StatusBadge>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="recent-enquiries">
          <h2
            id="recent-enquiries"
            className="font-display mb-3 text-lg font-semibold"
          >
            Latest enquiries
          </h2>
          {enquiries.length === 0 ? (
            <EmptyState>No enquiries yet.</EmptyState>
          ) : (
            <ul className="divide-line border-line divide-y rounded-2xl border">
              {enquiries.map((e) => (
                <li
                  key={e.id}
                  className="flex items-center justify-between gap-3 p-4"
                >
                  <Link
                    href="/admin/dashboard/enquiries"
                    className="hover:text-cyan min-w-0 truncate text-sm"
                  >
                    {e.name} · {e.service}
                  </Link>
                  <span className="text-ink-soft shrink-0 text-xs">
                    {dateFmt.format(new Date(e.createdAt))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
