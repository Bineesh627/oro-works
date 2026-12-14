"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { signIn, type SignInState } from "@/features/auth/actions";
import { Field, FormMessage, inputClass } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { signInSchema } from "@/lib/validations/auth";

const initial: SignInState = { error: null };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initial);
  const [clientFields, setClientFields] = useState<
    NonNullable<SignInState["fields"]>
  >({});
  const formRef = useRef<HTMLFormElement>(null);

  // Instant feedback in the browser; the server validates again.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    const fd = new FormData(e.currentTarget);
    const parsed = signInSchema.safeParse({
      email: fd.get("email") ?? "",
      password: fd.get("password") ?? "",
    });
    // Never let the browser/React submit the form itself: an invalid form must
    // not reach the server, and a valid one is sent through the action below
    // (this also avoids React resetting the typed email after an action).
    e.preventDefault();
    if (parsed.success) {
      setClientFields({});
      startTransition(() => formAction(fd));
      return;
    }
    const next: NonNullable<SignInState["fields"]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] === "password" ? "password" : "email";
      next[key] ??= issue.message;
    }
    setClientFields(next);
    formRef.current
      ?.querySelector<HTMLInputElement>(next.email ? "#email" : "#password")
      ?.focus();
  }

  // Server-side field messages are used when the browser check was bypassed.
  const errors = Object.keys(clientFields).length
    ? clientFields
    : (state.fields ?? {});

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={onSubmit}
      className="space-y-5"
      noValidate
    >
      <Field label="Email" htmlFor="email">
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "email-error" : undefined}
          className={inputClass}
        />
        {errors.email && (
          <p id="email-error" className="mt-1.5 text-sm text-red-300">
            {errors.email}
          </p>
        )}
      </Field>
      <Field label="Password" htmlFor="password">
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={errors.password ? "password-error" : undefined}
          className={inputClass}
        />
        {errors.password && (
          <p id="password-error" className="mt-1.5 text-sm text-red-300">
            {errors.password}
          </p>
        )}
      </Field>
      <FormMessage error={state.error} />
      <Button type="submit" disabled={pending} className="w-full">
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        Sign in
      </Button>
    </form>
  );
}
