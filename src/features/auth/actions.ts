"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  isSupabaseConfigured,
  missingSupabaseEnv,
} from "@/lib/supabase/config";
import { signInSchema } from "@/lib/validations/auth";

export type SignInState = {
  error: string | null;
  // Field-level messages for missing or malformed input (these reveal nothing
  // about accounts, so they can be specific).
  fields?: { email?: string; password?: string };
};

// One generic message for every failure so the form never reveals whether an
// account exists or whether it lacks admin rights.
const GENERIC_ERROR = "Invalid email or password.";

export async function signIn(
  _prev: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const missing = missingSupabaseEnv();
  if (missing.length > 0) {
    console.error(
      `Admin sign-in unavailable. Missing env: ${missing.join(", ")}`,
    );
    return {
      error: `Sign-in is not available: missing ${missing.join(" and ")} in the server environment. Add it to .env.local and restart the dev server.`,
    };
  }
  const parsed = signInSchema.safeParse({
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
  });
  if (!parsed.success) {
    const fields: NonNullable<SignInState["fields"]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] === "password" ? "password" : "email";
      fields[key] ??= issue.message;
    }
    return { error: null, fields };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { error: GENERIC_ERROR };

  // Being a valid Supabase user is not enough: only admins may continue.
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();
  if (profile?.role !== "admin") {
    await supabase.auth.signOut();
    return { error: GENERIC_ERROR };
  }

  redirect("/admin/dashboard");
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/admin/login");
}
