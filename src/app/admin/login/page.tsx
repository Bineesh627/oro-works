import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/authorization/admin";
import { Logo } from "@/components/layout/logo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

async function RedirectIfSignedIn() {
  if (await getAdmin()) redirect("/admin/dashboard");
  return null;
}

export default function LoginPage() {
  return (
    <main
      id="main"
      className="flex min-h-screen items-center justify-center px-4"
    >
      <div className="border-line bg-card w-full max-w-sm rounded-2xl border p-8">
        <Logo />
        <h1 className="font-display mt-6 mb-1 text-2xl font-semibold">
          Admin sign in
        </h1>
        <p className="text-ink-soft mb-6 text-sm">
          Authorized administrators only.
        </p>
        <LoginForm />
        <Suspense fallback={null}>
          <RedirectIfSignedIn />
        </Suspense>
      </div>
    </main>
  );
}
