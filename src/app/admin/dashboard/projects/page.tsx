import type { Metadata } from "next";
import Link from "next/link";
import { LinkButton } from "@/components/ui/button";
import { ProjectRowActions } from "@/components/admin/project-row-actions";
import { EmptyState, PageHeader, StatusBadge } from "@/components/admin/ui";
import { getAdminProjects } from "@/features/admin/queries";

// Admin screens are per-user, per-request data behind a login: they are not
// meant to be prerendered, so skip instant-navigation validation here.
export const instant = false;

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const projects = await getAdminProjects();
  return (
    <>
      <PageHeader
        title="Projects"
        description="Only published projects appear on the public site."
        actions={<LinkButton href="/admin/dashboard/projects/new">New project</LinkButton>}
      />
      {projects.length === 0 ? (
        <EmptyState>No projects yet. Create your first one.</EmptyState>
      ) : (
        <ul className="divide-line border-line divide-y rounded-2xl border">
          {projects.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <Link href={`/admin/dashboard/projects/${p.id}`} className="hover:text-cyan block truncate font-medium">
                  {p.title}
                </Link>
                <p className="text-ink-soft truncate text-xs">
                  {p.categoryName ?? "No category"} · /work/{p.slug}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={p.isPublished ? "good" : "muted"}>
                  {p.isPublished ? "Published" : "Draft"}
                </StatusBadge>
                {p.isFeatured && <StatusBadge tone="info">Featured</StatusBadge>}
                <ProjectRowActions id={p.id} title={p.title} isPublished={p.isPublished} isFeatured={p.isFeatured} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
