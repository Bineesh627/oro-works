import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { PageHeader, EmptyState } from "@/components/admin/ui";
import { ProjectForm } from "@/components/admin/project-form";
import { FormSkeleton } from "@/components/admin/skeletons";
import { getAdminCategories } from "@/features/admin/queries";

export const metadata: Metadata = { title: "New project" };

export default function NewProjectPage() {
  return (
    <>
      <PageHeader
        title="New project"
        description="Create the project first; you can add images on the next screen."
      />
      <Suspense fallback={<FormSkeleton />}>
        <NewProjectForm />
      </Suspense>
    </>
  );
}

async function NewProjectForm() {
  const categories = await getAdminCategories();
  return (
    <>
      {categories.length === 0 ? (
        <EmptyState>
          Create a category first on the{" "}
          <Link
            href="/admin/dashboard/categories"
            className="text-cyan underline"
          >
            Categories
          </Link>{" "}
          page.
        </EmptyState>
      ) : (
        <ProjectForm categories={categories} />
      )}
    </>
  );
}
