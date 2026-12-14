import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, EmptyState } from "@/components/admin/ui";
import { ProjectForm } from "@/components/admin/project-form";
import { getAdminCategories } from "@/features/admin/queries";

// Admin screens are per-user, per-request data behind a login: they are not
// meant to be prerendered, so skip instant-navigation validation here.
export const instant = false;

export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage() {
  const categories = await getAdminCategories();
  return (
    <>
      <PageHeader title="New project" description="Create the project first; you can add images on the next screen." />
      {categories.length === 0 ? (
        <EmptyState>
          Create a category first on the{" "}
          <Link href="/admin/dashboard/categories" className="text-cyan underline">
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
