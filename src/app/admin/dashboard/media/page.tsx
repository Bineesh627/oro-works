import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/admin/ui";
import { MediaImage } from "@/components/ui/media-image";
import { UnusedFilesScanner } from "@/components/admin/unused-files-scanner";
import { GridSkeleton } from "@/components/admin/skeletons";
import { getMediaLibrary } from "@/features/admin/queries";

export const metadata: Metadata = { title: "Media" };

export default function MediaPage() {
  return (
    <>
      <PageHeader
        title="Media library"
        description="Gallery images across all projects. Upload, reorder, edit alt text or delete from each project’s page."
      />
      <Suspense fallback={<GridSkeleton />}>
        <MediaGrid />
      </Suspense>
      <UnusedFilesScanner />
    </>
  );
}

async function MediaGrid() {
  const items = await getMediaLibrary();
  return (
    <>
      {items.length === 0 ? (
        <EmptyState>No gallery images yet.</EmptyState>
      ) : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {items.map((m) => (
            <li key={m.id}>
              <Link
                href={`/admin/dashboard/projects/${m.projectId}`}
                className="group block"
              >
                <div className="border-line relative aspect-square overflow-hidden rounded-xl border">
                  <MediaImage
                    src={m.url}
                    alt={m.alt || `Image from ${m.projectTitle}`}
                    fill
                    sizes="260px"
                    className="object-cover"
                  />
                </div>
                <p className="group-hover:text-cyan mt-2 truncate text-xs">
                  {m.projectTitle}
                </p>
                {!m.alt && (
                  <p className="text-xs text-amber-300">Missing alt text</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
