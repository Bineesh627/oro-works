"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { UTApi } from "uploadthing/server";
import { assertAdmin } from "@/lib/authorization/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getUploadThingHost } from "@/lib/uploadthing/server-config";
import { MAX_GALLERY_UPLOAD } from "@/lib/uploadthing/config";
import {
  altTextSchema,
  uploadedFileSchema,
  uuidSchema,
} from "@/lib/validations/media";
import { deleteFileIfUnreferenced } from "@/features/media/files";
import { runAction } from "@/lib/actions/run";

// Every action: 1) verifies the caller is an administrator, 2) validates all
// input with Zod, 3) talks to the database as the signed-in user so Row Level
// Security applies as well, 4) refreshes the cached public portfolio.
// Only async actions may be exported from this file.

function refreshPortfolio() {
  updateTag("projects");
}

export async function attachGalleryImages(
  projectId: string,
  files: { url: string; key: string }[],
  altText = "",
) {
  return runAction("media", async () => {
    await assertAdmin();
    const id = uuidSchema.parse(projectId);
    const parsed = z
      .array(uploadedFileSchema(getUploadThingHost()))
      .min(1)
      .max(MAX_GALLERY_UPLOAD)
      .parse(files);
    const alt = altTextSchema.parse(altText);

    const supabase = await createSupabaseServerClient();
    const { data: last } = await supabase
      .from("project_media")
      .select("display_order")
      .eq("project_id", id)
      .order("display_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const start = (last?.display_order ?? 0) + 1;

    const { data, error } = await supabase
      .from("project_media")
      .insert(
        parsed.map((f, i) => ({
          project_id: id,
          file_url: f.url,
          file_key: f.key,
          alt_text: alt,
          display_order: start + i,
        })),
      )
      .select("id");

    if (error || !data) {
      // The files were uploaded but never recorded: remove them again.
      await Promise.all(
        parsed.map((f) => deleteFileIfUnreferenced(supabase, f.key)),
      );
      throw error ?? new Error("Insert returned no rows");
    }

    refreshPortfolio();
    return { ids: data.map((r: { id: string }) => r.id) };
  });
}

export async function setProjectCover(
  projectId: string,
  file: { url: string; key: string },
) {
  return runAction("media", async () => {
    await assertAdmin();
    const id = uuidSchema.parse(projectId);
    const parsed = uploadedFileSchema(getUploadThingHost()).parse(file);

    const supabase = await createSupabaseServerClient();
    const { data: current } = await supabase
      .from("projects")
      .select("cover_image_key")
      .eq("id", id)
      .maybeSingle();

    const { error } = await supabase
      .from("projects")
      .update({ cover_image_url: parsed.url, cover_image_key: parsed.key })
      .eq("id", id);
    if (error) {
      await deleteFileIfUnreferenced(supabase, parsed.key);
      throw error;
    }

    const previous = current?.cover_image_key as string | null | undefined;
    if (previous && previous !== parsed.key) {
      await deleteFileIfUnreferenced(supabase, previous);
    }
    refreshPortfolio();
    return undefined;
  });
}

export async function removeProjectCover(projectId: string) {
  return runAction("media", async () => {
    await assertAdmin();
    const id = uuidSchema.parse(projectId);

    const supabase = await createSupabaseServerClient();
    const { data: current } = await supabase
      .from("projects")
      .select("cover_image_key")
      .eq("id", id)
      .maybeSingle();

    const { error } = await supabase
      .from("projects")
      .update({ cover_image_url: null, cover_image_key: null })
      .eq("id", id);
    if (error) throw error;

    const previous = current?.cover_image_key as string | null | undefined;
    if (previous) await deleteFileIfUnreferenced(supabase, previous);
    refreshPortfolio();
    return undefined;
  });
}

export async function updateMediaAltText(mediaId: string, altText: string) {
  return runAction("media", async () => {
    await assertAdmin();
    const id = uuidSchema.parse(mediaId);
    const alt = altTextSchema.parse(altText);

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("project_media")
      .update({ alt_text: alt })
      .eq("id", id);
    if (error) throw error;
    refreshPortfolio();
    return undefined;
  });
}

export async function deleteProjectMedia(mediaId: string) {
  return runAction("media", async () => {
    await assertAdmin();
    const id = uuidSchema.parse(mediaId);

    const supabase = await createSupabaseServerClient();
    const { data: row } = await supabase
      .from("project_media")
      .select("file_key")
      .eq("id", id)
      .maybeSingle();
    if (!row) throw new Error("Media not found");

    const { error } = await supabase
      .from("project_media")
      .delete()
      .eq("id", id);
    if (error) throw error;

    // Only now that the row is gone can we know if the file is still in use.
    const fileDeleted = await deleteFileIfUnreferenced(
      supabase,
      row.file_key as string,
    );
    refreshPortfolio();
    return { fileDeleted };
  });
}

export async function reorderGalleryImages(
  projectId: string,
  orderedIds: string[],
) {
  return runAction("media", async () => {
    await assertAdmin();
    const id = uuidSchema.parse(projectId);
    const ids = z.array(uuidSchema).min(1).max(100).parse(orderedIds);

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("reorder_project_media", {
      target_project_id: id,
      ordered_ids: ids,
    });
    if (error) throw error;
    refreshPortfolio();
    return undefined;
  });
}

export type UnusedFile = { key: string; name: string; size: number };

// Lists files in UploadThing storage that no database row references.
// Files uploaded in the last hour are skipped: they may be mid-upload and
// not yet attached to a project.
export async function scanUnusedFiles() {
  return runAction("scanUnusedFiles", async () => {
    await assertAdmin();
    const supabase = await createSupabaseServerClient();

    const [covers, media] = await Promise.all([
      supabase
        .from("projects")
        .select("cover_image_key")
        .not("cover_image_key", "is", null),
      supabase.from("project_media").select("file_key"),
    ]);
    if (covers.error || media.error) throw covers.error ?? media.error;
    const used = new Set<string>([
      ...(covers.data ?? []).map(
        (r: { cover_image_key: string }) => r.cover_image_key,
      ),
      ...(media.data ?? []).map((r: { file_key: string }) => r.file_key),
    ]);

    const api = new UTApi();
    const cutoff = Date.now() - 60 * 60 * 1000;
    const unused: UnusedFile[] = [];
    let offset = 0;
    const PAGE = 500;
    for (let page = 0; page < 20; page++) {
      const { files, hasMore } = await api.listFiles({ limit: PAGE, offset });
      for (const f of files) {
        if (f.status !== "Uploaded") continue;
        if (used.has(f.key) || f.uploadedAt > cutoff) continue;
        unused.push({ key: f.key, name: f.name, size: f.size });
      }
      if (!hasMore) break;
      offset += PAGE;
    }
    return { unused };
  });
}

// Re-checks the database right before deleting, so a file that became
// referenced since the scan is never removed.
export async function deleteUnusedFile(key: string) {
  return runAction("deleteUnusedFile", async () => {
    await assertAdmin();
    const parsedKey = z
      .string()
      .regex(/^[A-Za-z0-9._-]{8,256}$/)
      .parse(key);
    const supabase = await createSupabaseServerClient();
    const deleted = await deleteFileIfUnreferenced(supabase, parsedKey);
    return { deleted };
  });
}
