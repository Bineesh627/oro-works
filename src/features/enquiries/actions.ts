"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/authorization/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { runAction } from "@/lib/actions/run";
import { enquiryStatusSchema } from "@/lib/validations/enquiry";
import { uuidSchema } from "@/lib/validations/media";

export async function updateEnquiryStatus(id: string, status: string) {
  return runAction("updateEnquiryStatus", async () => {
    await assertAdmin();
    const enquiryId = uuidSchema.parse(id);
    const next = enquiryStatusSchema.parse(status);
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("enquiries")
      .update({ status: next })
      .eq("id", enquiryId);
    if (error) throw error;
    revalidatePath("/admin/dashboard", "layout");
    return undefined;
  });
}

export async function deleteEnquiry(id: string) {
  return runAction("deleteEnquiry", async () => {
    await assertAdmin();
    const enquiryId = uuidSchema.parse(id);
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("enquiries")
      .delete()
      .eq("id", enquiryId);
    if (error) throw error;
    revalidatePath("/admin/dashboard", "layout");
    return undefined;
  });
}
