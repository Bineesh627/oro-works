// Public portfolio data access.
//
// Source order:
//   1. Demo data, only when ENABLE_DEMO_DATA=true outside Vercel production.
//   2. Supabase (published rows only), cached and tagged for revalidation.
//   3. Empty, when Supabase is not configured yet.
//
// Cache tags: "projects" and "categories". Admin mutations (Phase 7) call
// revalidateTag for these so published changes appear without a redeploy.

import { cacheLife, cacheTag } from "next/cache";
import type {
  Category,
  PortfolioProject,
  ProjectDetail,
} from "@/types/project";
import { demoCategories, demoProjects } from "@/features/projects/demo-data";
import {
  mapCategory,
  mapProject,
  type CategoryRow,
  type ProjectRow,
} from "@/features/projects/mappers";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabasePublicClient } from "@/lib/supabase/public";

export function isDemoDataEnabled() {
  return (
    process.env.ENABLE_DEMO_DATA === "true" &&
    process.env.VERCEL_ENV !== "production"
  );
}

const PROJECT_SELECT =
  "id, slug, title, short_description, overview, challenge, solution, deliverables, technologies, cover_image_url, is_featured, meta_title, meta_description, categories(name, slug), project_media(id, file_url, alt_text, display_order)";

async function fetchCategories(): Promise<Category[]> {
  "use cache";
  cacheTag("categories");
  cacheLife("hours");

  const { data, error } = await createSupabasePublicClient()
    .from("categories")
    .select("id, name, slug, description")
    .order("display_order", { ascending: true });
  // Throw rather than return []: a failed read must not be cached as "empty".
  if (error) throw new Error(`Failed to load categories: ${error.message}`);
  return ((data ?? []) as CategoryRow[]).map(mapCategory);
}

async function fetchPublishedProjects(): Promise<ProjectDetail[]> {
  "use cache";
  cacheTag("projects");
  cacheLife("hours");

  const { data, error } = await createSupabasePublicClient()
    .from("projects")
    .select(PROJECT_SELECT)
    .eq("is_published", true)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Failed to load projects: ${error.message}`);
  return ((data ?? []) as unknown as ProjectRow[]).map(mapProject);
}

// The cached fetchers throw on failure so an error is never cached. Here, in
// development, an unreachable or misconfigured Supabase shows an empty
// portfolio plus a console warning instead of a 500 page. In production the
// error is rethrown so the platform keeps serving the last good page.
async function orEmptyInDev<T>(
  load: () => Promise<T[]>,
  what: string,
): Promise<T[]> {
  try {
    return await load();
  } catch (error) {
    if (process.env.NODE_ENV === "production") throw error;
    console.warn(
      `[oro-works] Could not load ${what} from Supabase; showing none. Check NEXT_PUBLIC_SUPABASE_URL / keys in .env.local and your network.`,
      error instanceof Error ? error.message : error,
    );
    return [];
  }
}

export async function getCategories(): Promise<Category[]> {
  if (isDemoDataEnabled()) return demoCategories;
  return isSupabaseConfigured()
    ? orEmptyInDev(fetchCategories, "categories")
    : [];
}

async function allPublished(): Promise<ProjectDetail[]> {
  if (isDemoDataEnabled()) return demoProjects;
  return isSupabaseConfigured()
    ? orEmptyInDev(fetchPublishedProjects, "projects")
    : [];
}

function toCard(p: ProjectDetail): PortfolioProject {
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    shortDescription: p.shortDescription,
    categoryName: p.categoryName,
    categorySlug: p.categorySlug,
    coverImageUrl: p.coverImageUrl,
    coverImageAlt: p.coverImageAlt,
  };
}

export async function getPublishedProjects(): Promise<PortfolioProject[]> {
  return (await allPublished()).map(toCard);
}

export async function getFeaturedProjects(
  limit = 6,
): Promise<PortfolioProject[]> {
  return (await allPublished())
    .filter((p) => p.isFeatured)
    .slice(0, limit)
    .map(toCard);
}

export async function getProjectBySlug(
  slug: string,
): Promise<ProjectDetail | null> {
  return (await allPublished()).find((p) => p.slug === slug) ?? null;
}

export async function getRelatedProjects(
  project: ProjectDetail,
  limit = 3,
): Promise<PortfolioProject[]> {
  const others = (await allPublished()).filter((p) => p.id !== project.id);
  const same = others.filter((p) => p.categorySlug === project.categorySlug);
  const rest = others.filter((p) => p.categorySlug !== project.categorySlug);
  return [...same, ...rest].slice(0, limit).map(toCard);
}

export async function getAdjacentProjects(project: ProjectDetail) {
  const list = await allPublished();
  const i = list.findIndex((p) => p.id === project.id);
  if (i === -1 || list.length < 2) return { previous: null, next: null };
  return {
    previous: toCard(list[(i - 1 + list.length) % list.length]),
    next: toCard(list[(i + 1) % list.length]),
  };
}
