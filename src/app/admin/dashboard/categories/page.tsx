import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/ui";
import { CategoryManager } from "@/components/admin/category-manager";
import { ListSkeleton } from "@/components/admin/skeletons";
import { getAdminCategories } from "@/features/admin/queries";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <>
      <PageHeader
        title="Categories"
        description="Categories that still contain projects cannot be deleted."
      />
      <Suspense fallback={<ListSkeleton rows={4} />}>
        <Categories />
      </Suspense>
    </>
  );
}

async function Categories() {
  const categories = await getAdminCategories();
  return <CategoryManager categories={categories} />;
}
