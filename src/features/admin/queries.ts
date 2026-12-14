import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { toStringArray } from "@/features/projects/mappers";
import type { EnquiryStatus } from "@/lib/validations/enquiry";

// Admin reads run as the signed-in administrator (RLS applies) and are never
// cached: drafts and enquiries must not leak into the public cache.

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  projectCount: number;
};

export type AdminProjectSummary = {
  id: string;
  title: string;
  slug: string;
  categoryId: string;
  categoryName: string | null;
  isPublished: boolean;
  isFeatured: boolean;
  displayOrder: number;
  coverImageUrl: string | null;
  updatedAt: string;
};

export type AdminProject = AdminProjectSummary & {
  shortDescription: string | null;
  overview: string | null;
  challenge: string | null;
  solution: string | null;
  deliverables: string[];
  technologies: string[];
  metaTitle: string | null;
  metaDescription: string | null;
  gallery: { id: string; url: string; alt: string }[];
};

export type AdminEnquiry = {
  id: string;
  name: string;
  businessName: string;
  email: string;
  phone: string;
  service: string;
  budgetRange: string | null;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
};

export async function getAdminCategories(): Promise<AdminCategory[]> {
  const supabase = await createSupabaseServerClient();
  const [cats, projects] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, slug, description, display_order")
      .order("display_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase.from("projects").select("category_id"),
  ]);
  if (cats.error) throw cats.error;
  if (projects.error) throw projects.error;
  const counts = new Map<string, number>();
  for (const p of projects.data ?? [])
    counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1);
  return (cats.data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    displayOrder: c.display_order,
    projectCount: counts.get(c.id) ?? 0,
  }));
}

const PROJECT_SUMMARY =
  "id, title, slug, category_id, is_published, is_featured, display_order, cover_image_url, updated_at";

type SummaryRow = {
  id: string;
  title: string;
  slug: string;
  category_id: string;
  is_published: boolean;
  is_featured: boolean;
  display_order: number;
  cover_image_url: string | null;
  updated_at: string;
};

function mapSummary(
  r: SummaryRow,
  categoryNames: Map<string, string>,
): AdminProjectSummary {
  return {
    id: r.id,
    title: r.title,
    slug: r.slug,
    categoryId: r.category_id,
    categoryName: categoryNames.get(r.category_id) ?? null,
    isPublished: r.is_published,
    isFeatured: r.is_featured,
    displayOrder: r.display_order,
    coverImageUrl: r.cover_image_url,
    updatedAt: r.updated_at,
  };
}

export async function getAdminProjects(
  limit?: number,
): Promise<AdminProjectSummary[]> {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("projects")
    .select(PROJECT_SUMMARY)
    .order("updated_at", { ascending: false });
  if (limit) query = query.limit(limit);
  const [projects, categories] = await Promise.all([
    query,
    supabase.from("categories").select("id, name"),
  ]);
  if (projects.error) throw projects.error;
  if (categories.error) throw categories.error;
  const names = new Map<string, string>(
    (categories.data ?? []).map((c) => [c.id as string, c.name as string]),
  );
  return (projects.data as SummaryRow[]).map((r) => mapSummary(r, names));
}

export async function getAdminProject(
  id: string,
): Promise<AdminProject | null> {
  const supabase = await createSupabaseServerClient();
  const [project, media, categories] = await Promise.all([
    supabase
      .from("projects")
      .select(
        `${PROJECT_SUMMARY}, short_description, overview, challenge, solution, deliverables, technologies, meta_title, meta_description`,
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("project_media")
      .select("id, file_url, alt_text, display_order")
      .eq("project_id", id)
      .order("display_order", { ascending: true }),
    supabase.from("categories").select("id, name"),
  ]);
  if (project.error) throw project.error;
  if (media.error) throw media.error;
  if (!project.data) return null;

  const names = new Map<string, string>(
    (categories.data ?? []).map((c) => [c.id as string, c.name as string]),
  );
  const row = project.data as unknown as SummaryRow & {
    short_description: string | null;
    overview: string | null;
    challenge: string | null;
    solution: string | null;
    deliverables: unknown;
    technologies: unknown;
    meta_title: string | null;
    meta_description: string | null;
  };
  return {
    ...mapSummary(row, names),
    shortDescription: row.short_description,
    overview: row.overview,
    challenge: row.challenge,
    solution: row.solution,
    deliverables: toStringArray(row.deliverables),
    technologies: toStringArray(row.technologies),
    metaTitle: row.meta_title,
    metaDescription: row.meta_description,
    gallery: (media.data ?? []).map((m) => ({
      id: m.id as string,
      url: m.file_url as string,
      alt: m.alt_text as string,
    })),
  };
}

export async function getAdminEnquiries(
  limit?: number,
): Promise<AdminEnquiry[]> {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("enquiries")
    .select(
      "id, name, business_name, email, phone, service, budget_range, message, status, created_at",
    )
    .order("created_at", { ascending: false });
  if (limit) query = query.limit(limit);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    businessName: r.business_name,
    email: r.email,
    phone: r.phone,
    service: r.service,
    budgetRange: r.budget_range,
    message: r.message,
    status: r.status as EnquiryStatus,
    createdAt: r.created_at,
  }));
}

export type MediaLibraryItem = {
  id: string;
  url: string;
  alt: string;
  projectId: string;
  projectTitle: string;
};

export async function getMediaLibrary(): Promise<MediaLibraryItem[]> {
  const supabase = await createSupabaseServerClient();
  const [media, projects] = await Promise.all([
    supabase
      .from("project_media")
      .select("id, file_url, alt_text, project_id, created_at")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("projects").select("id, title"),
  ]);
  if (media.error) throw media.error;
  if (projects.error) throw projects.error;
  const titles = new Map<string, string>(
    (projects.data ?? []).map((p) => [p.id as string, p.title as string]),
  );
  return (media.data ?? []).map((m) => ({
    id: m.id as string,
    url: m.file_url as string,
    alt: m.alt_text as string,
    projectId: m.project_id as string,
    projectTitle: titles.get(m.project_id as string) ?? "Unknown project",
  }));
}

export async function getDashboardStats() {
  const supabase = await createSupabaseServerClient();
  const head = { count: "exact", head: true } as const;
  const [total, published, categories, newEnquiries] = await Promise.all([
    supabase.from("projects").select("id", head),
    supabase.from("projects").select("id", head).eq("is_published", true),
    supabase.from("categories").select("id", head),
    supabase.from("enquiries").select("id", head).eq("status", "new"),
  ]);
  for (const r of [total, published, categories, newEnquiries])
    if (r.error) throw r.error;
  const t = total.count ?? 0;
  const p = published.count ?? 0;
  return {
    projects: t,
    published: p,
    drafts: t - p,
    categories: categories.count ?? 0,
    newEnquiries: newEnquiries.count ?? 0,
  };
}
