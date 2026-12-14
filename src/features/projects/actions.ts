"use server";

import { revalidatePath, updateTag } from "next/cache";
import { assertAdmin } from "@/lib/authorization/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  isForeignKeyViolation,
  isUniqueViolation,
  runAction,
  UserFacingError,
} from "@/lib/actions/run";
import {
  projectInputSchema,
  type ProjectInput,
  type ProjectValues,
} from "@/lib/validations/project";
import { uuidSchema } from "@/lib/validations/media";
import { deleteFileIfUnreferenced } from "@/features/media/files";

function refresh() {
  updateTag("projects");
  // Also drop cached route output, so a slug that was requested (and 404ed)
  // before it was published does not keep serving the stale page.
  revalidatePath("/work", "layout");
  revalidatePath("/");
}

function toRow(v: ProjectValues) {
  return {
    category_id: v.categoryId,
    title: v.title,
    slug: v.slug,
    short_description: v.shortDescription,
    overview: v.overview,
    challenge: v.challenge,
    solution: v.solution,
    deliverables: v.deliverables,
    technologies: v.technologies,
    meta_title: v.metaTitle,
    meta_description: v.metaDescription,
    display_order: v.displayOrder,
    is_featured: v.isFeatured,
    is_published: v.isPublished,
  };
}

function mapWriteError(error: { code?: string } | null) {
  if (isUniqueViolation(error))
    throw new UserFacingError("Another project already uses that URL slug.");
  if (isForeignKeyViolation(error))
    throw new UserFacingError("The chosen category no longer exists.");
  if (error) throw error;
}

export async function createProject(input: ProjectInput) {
  return runAction("createProject", async () => {
    await assertAdmin();
    const values = projectInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("projects")
      .insert(toRow(values))
      .select("id")
      .single();
    mapWriteError(error);
    refresh();
    return { id: (data as { id: string }).id };
  });
}

export async function updateProject(id: string, input: ProjectInput) {
  return runAction("updateProject", async () => {
    await assertAdmin();
    const projectId = uuidSchema.parse(id);
    const values = projectInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("projects")
      .update(toRow(values))
      .eq("id", projectId);
    mapWriteError(error);
    refresh();
    return undefined;
  });
}

export async function setProjectFlag(
  id: string,
  flag: "is_published" | "is_featured",
  value: boolean,
) {
  return runAction("setProjectFlag", async () => {
    await assertAdmin();
    const projectId = uuidSchema.parse(id);
    if (flag !== "is_published" && flag !== "is_featured")
      throw new UserFacingError("Unknown setting.");
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("projects")
      .update({ [flag]: Boolean(value) })
      .eq("id", projectId)
      .select("slug");
    if (error) throw error;
    refresh();
    for (const row of (data ?? []) as { slug: string }[])
      revalidatePath(`/work/${row.slug}`);
    return undefined;
  });
}

export async function deleteProject(id: string) {
  return runAction("deleteProject", async () => {
    await assertAdmin();
    const projectId = uuidSchema.parse(id);
    const supabase = await createSupabaseServerClient();

    const [{ data: project }, { data: media }] = await Promise.all([
      supabase
        .from("projects")
        .select("cover_image_key")
        .eq("id", projectId)
        .maybeSingle(),
      supabase
        .from("project_media")
        .select("file_key")
        .eq("project_id", projectId),
    ]);
    if (!project) throw new UserFacingError("Project not found.");

    const keys = new Set<string>();
    if (project.cover_image_key) keys.add(project.cover_image_key as string);
    for (const m of media ?? []) keys.add(m.file_key as string);

    // Gallery rows are removed by ON DELETE CASCADE with the project.
    const { error } = await supabase
      .from("projects")
      .delete()
      .eq("id", projectId);
    if (error) throw error;

    // Delete files only if nothing else still references them.
    await Promise.all(
      [...keys].map((k) => deleteFileIfUnreferenced(supabase, k)),
    );
    refresh();
    return undefined;
  });
}
