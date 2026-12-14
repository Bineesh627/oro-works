import type { Category, ProjectDetail } from "@/types/project";

// Row shapes returned by the Supabase queries in queries.ts.
export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
};

export type ProjectRow = {
  id: string;
  slug: string;
  title: string;
  short_description: string | null;
  overview: string | null;
  challenge: string | null;
  solution: string | null;
  deliverables: unknown;
  technologies: unknown;
  cover_image_url: string | null;
  is_featured: boolean;
  meta_title: string | null;
  meta_description: string | null;
  categories: { name: string; slug: string } | null;
  project_media:
    | {
        id: string;
        file_url: string;
        alt_text: string;
        display_order: number;
      }[]
    | null;
};

// jsonb columns are validated as arrays in the database, but the contents are
// free-form, so keep only non-empty strings.
export function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter(Boolean);
}

export function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
  };
}

export function mapProject(row: ProjectRow): ProjectDetail {
  const media = [...(row.project_media ?? [])].sort(
    (a, b) => a.display_order - b.display_order,
  );
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    shortDescription: row.short_description,
    categoryName: row.categories?.name ?? null,
    categorySlug: row.categories?.slug ?? null,
    coverImageUrl: row.cover_image_url,
    coverImageAlt: row.title,
    overview: row.overview,
    challenge: row.challenge,
    solution: row.solution,
    deliverables: toStringArray(row.deliverables),
    technologies: toStringArray(row.technologies),
    gallery: media.map((m, i) => ({
      id: m.id,
      url: m.file_url,
      alt: m.alt_text.trim() || `${row.title} image ${i + 1}`,
    })),
    isFeatured: row.is_featured,
    metaTitle: row.meta_title,
    metaDescription: row.meta_description,
  };
}
