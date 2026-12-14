import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { UTApi } from "uploadthing/server";

// Not exported from the "use server" actions file on purpose: everything
// exported there becomes a publicly callable endpoint.

// Counts how many database rows still point at an UploadThing file key.
export async function countFileReferences(
  supabase: SupabaseClient,
  key: string,
): Promise<number | null> {
  const [covers, media] = await Promise.all([
    supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("cover_image_key", key),
    supabase
      .from("project_media")
      .select("id", { count: "exact", head: true })
      .eq("file_key", key),
  ]);
  // Unknown is not zero: if either lookup failed, report "don't know".
  if (covers.error || media.error) return null;
  return (covers.count ?? 0) + (media.count ?? 0);
}

// Deletes the stored file only when nothing references it any more.
// Never throws: the database is the source of truth, and a leftover file is
// harmless compared to a broken image on a published project.
export async function deleteFileIfUnreferenced(
  supabase: SupabaseClient,
  key: string,
): Promise<boolean> {
  const references = await countFileReferences(supabase, key);
  if (references !== 0) return false;
  try {
    await new UTApi().deleteFiles(key);
    return true;
  } catch (error) {
    console.error("UploadThing delete failed", key, error);
    return false;
  }
}
