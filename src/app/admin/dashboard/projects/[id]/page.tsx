import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { z } from "zod";
import { PageHeader, StatusBadge } from "@/components/admin/ui";
import { ProjectForm } from "@/components/admin/project-form";
import { ProjectMediaManager } from "@/components/admin/project-media-manager";
import { FormSkeleton, Skeleton } from "@/components/admin/skeletons";
import { getAdminCategories, getAdminProject } from "@/features/admin/queries";

export const metadata: Metadata = { title: "Edit project" };

export default function EditProjectPage({
  params,
}: PageProps<"/admin/dashboard/projects/[id]">) {
  return (
    <>
      <Link
        href="/admin/dashboard/projects"
        className="text-ink-soft hover:text-cyan mb-4 inline-block text-sm"
      >
        ← All projects
      </Link>
      <Suspense
        fallback={
          <>
            <Skeleton className="mb-8 h-9 w-72" />
            <FormSkeleton />
          </>
        }
      >
        <EditProject params={params} />
      </Suspense>
    </>
  );
}

async function EditProject({
  params,
}: {
  params: PageProps<"/admin/dashboard/projects/[id]">["params"];
}) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const [project, categories] = await Promise.all([
    getAdminProject(id),
    getAdminCategories(),
  ]);
  if (!project) notFound();

  return (
    <>
      <PageHeader
        title={project.title}
        actions={
          <div className="flex items-center gap-3">
            <StatusBadge tone={project.isPublished ? "good" : "muted"}>
              {project.isPublished ? "Published" : "Draft"}
            </StatusBadge>
            {project.isPublished && (
              <Link
                href={`/work/${project.slug}`}
                target="_blank"
                className="text-cyan inline-flex items-center gap-1 text-sm"
              >
                View live <ExternalLink className="size-3" aria-hidden />
              </Link>
            )}
          </div>
        }
      />
      <div className="space-y-12">
        <ProjectForm
          key={project.slug}
          categories={categories}
          project={project}
        />
        <ProjectMediaManager
          projectId={project.id}
          title={project.title}
          coverImageUrl={project.coverImageUrl}
          gallery={project.gallery}
        />
      </div>
    </>
  );
}
