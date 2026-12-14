import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { CategoryManager } from "@/components/admin/category-manager";
import { getAdminCategories } from "@/features/admin/queries";

// Admin screens are per-user, per-request data behind a login: they are not
// meant to be prerendered, so skip instant-navigation validation here.
export const instant = false;

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const categories = await getAdminCategories();
  return (
    <>
      <PageHeader
        title="Categories"
        description="Categories that still contain projects cannot be deleted."
      />
      <CategoryManager categories={categories} />
    </>
  );
}
