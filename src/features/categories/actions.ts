"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { assertAdmin } from "@/lib/authorization/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  isForeignKeyViolation,
  isUniqueViolation,
  runAction,
  UserFacingError,
} from "@/lib/actions/run";
import {
  categoryInputSchema,
  type CategoryInput,
} from "@/lib/validations/category";
import { uuidSchema } from "@/lib/validations/media";

function refresh() {
  updateTag("categories");
  updateTag("projects"); // project listings embed the category name
}

export async function createCategory(input: CategoryInput) {
  return runAction("createCategory", async () => {
    await assertAdmin();
    const values = categoryInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const { data: last } = await supabase
      .from("categories")
      .select("display_order")
      .order("display_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { error } = await supabase.from("categories").insert({
      ...values,
      display_order: (last?.display_order ?? 0) + 1,
    });
    if (isUniqueViolation(error))
      throw new UserFacingError("A category with that slug already exists.");
    if (error) throw error;
    refresh();
    return undefined;
  });
}

export async function updateCategory(id: string, input: CategoryInput) {
  return runAction("updateCategory", async () => {
    await assertAdmin();
    const categoryId = uuidSchema.parse(id);
    const values = categoryInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("categories")
      .update(values)
      .eq("id", categoryId);
    if (isUniqueViolation(error))
      throw new UserFacingError("A category with that slug already exists.");
    if (error) throw error;
    refresh();
    return undefined;
  });
}

export async function deleteCategory(id: string) {
  return runAction("deleteCategory", async () => {
    await assertAdmin();
    const categoryId = uuidSchema.parse(id);
    const supabase = await createSupabaseServerClient();

    // The database refuses the delete while projects use the category
    // (ON DELETE RESTRICT), so no pre-check round trip is needed.
    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", categoryId);
    if (isForeignKeyViolation(error)) {
      const { count } = await supabase
        .from("projects")
        .select("id", { count: "exact", head: true })
        .eq("category_id", categoryId);
      throw new UserFacingError(
        count
          ? `This category still has ${count} project${count === 1 ? "" : "s"}. Move or delete them first.`
          : "This category still has projects. Move or delete them first.",
      );
    }
    if (error) throw error;
    refresh();
    return undefined;
  });
}

export async function reorderCategories(orderedIds: string[]) {
  return runAction("reorderCategories", async () => {
    await assertAdmin();
    const ids = z.array(uuidSchema).min(1).max(100).parse(orderedIds);
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("reorder_categories", {
      ordered_ids: ids,
    });
    if (error) throw error;
    refresh();
    return undefined;
  });
}
