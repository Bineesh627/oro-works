"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import {
  BUDGET_OPTIONS,
  contactSchema,
  SERVICE_OPTIONS,
} from "@/lib/validations/contact";

type Errors = Partial<Record<string, string>>;

const inputClass =
  "border-line bg-midnight text-ink placeholder:text-ink-soft/60 focus:border-cyan aria-[invalid=true]:border-red-400 w-full rounded-xl border px-4 py-3 text-base outline-none transition-colors focus-visible:outline-2 disabled:opacity-60";

function Field({
  id,
  label,
  error,
  required,
  optionalNote,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  required?: boolean;
  optionalNote?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="text-ink mb-2 block text-sm font-medium">
        {label}
        {required && (
          <span aria-hidden className="text-cyan">
            {" "}
            *
          </span>
        )}
        {optionalNote && (
          <span className="text-ink-soft font-normal"> (optional)</span>
        )}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

export function ContactForm() {
  const uid = useId();
  const startedAt = useRef<number | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const id = (n: string) => `${uid}-${n}`;
  const aria = (n: string) => ({
    "aria-invalid": errors[n] ? true : undefined,
    "aria-describedby": errors[n] ? `${id(n)}-error` : undefined,
  });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const get = (k: string) => String(fd.get(k) ?? "");
    const payload = {
      name: get("name"),
      businessName: get("businessName"),
      email: get("email"),
      phone: get("phone"),
      service: get("service"),
      budgetRange: get("budgetRange"),
      message: get("message"),
      website: get("website"),
      startedAt: startedAt.current ?? undefined,
    };

    // Same schema as the server, for instant feedback. The server re-validates.
    const check = contactSchema.safeParse(payload);
    if (!check.success) {
      const next: Errors = {};
      for (const issue of check.error.issues) {
        const key = String(issue.path[0]);
        next[key] ??= issue.message;
      }
      setErrors(next);
      setFormError(null);
      requestAnimationFrame(() =>
        form.querySelector<HTMLElement>(`[aria-invalid="true"]`)?.focus(),
      );
      return;
    }

    setErrors({});
    setFormError(null);
    setPending(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        fields?: Errors;
      } | null;
      if (res.ok && body?.ok) {
        setSent(true);
        return;
      }
      if (body?.fields) setErrors(body.fields);
      setFormError(
        body?.error ?? "Something went wrong. Please try again in a moment.",
      );
    } catch {
      setFormError("Network error. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  if (sent) {
    return (
      <div
        role="status"
        className="border-cyan/40 bg-card rounded-3xl border p-8 text-center md:p-12"
      >
        <CheckCircle2 className="text-cyan mx-auto mb-4 size-10" aria-hidden />
        <h2 className="font-display text-2xl font-semibold">Thank you.</h2>
        <p className="text-ink-soft mt-2">
          Your message has been sent. We will get back to you soon.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="space-y-5"
      aria-label="Contact form"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={id("name")} label="Name" required error={errors.name}>
          <input
            id={id("name")}
            name="name"
            autoComplete="name"
            maxLength={120}
            className={inputClass}
            {...aria("name")}
          />
        </Field>
        <Field
          id={id("businessName")}
          label="Business name"
          required
          error={errors.businessName}
        >
          <input
            id={id("businessName")}
            name="businessName"
            autoComplete="organization"
            maxLength={160}
            className={inputClass}
            {...aria("businessName")}
          />
        </Field>
        <Field id={id("email")} label="Email" required error={errors.email}>
          <input
            id={id("email")}
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            className={inputClass}
            {...aria("email")}
          />
        </Field>
        <Field
          id={id("phone")}
          label="Phone number"
          required
          error={errors.phone}
        >
          <input
            id={id("phone")}
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            maxLength={30}
            className={inputClass}
            {...aria("phone")}
          />
        </Field>
        <Field
          id={id("service")}
          label="Service needed"
          required
          error={errors.service}
        >
          <select
            id={id("service")}
            name="service"
            defaultValue=""
            className={cn(inputClass)}
            {...aria("service")}
          >
            <option value="" disabled>
              Choose a service
            </option>
            {SERVICE_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>
        <Field
          id={id("budgetRange")}
          label="Budget range"
          optionalNote
          error={errors.budgetRange}
        >
          <select
            id={id("budgetRange")}
            name="budgetRange"
            defaultValue=""
            className={inputClass}
            {...aria("budgetRange")}
          >
            <option value="">Prefer not to say</option>
            {BUDGET_OPTIONS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field id={id("message")} label="Message" required error={errors.message}>
        <textarea
          id={id("message")}
          name="message"
          rows={6}
          maxLength={4000}
          className={inputClass}
          {...aria("message")}
        />
      </Field>

      {/* Honeypot: invisible to people and assistive tech, bots fill it in. */}
      <div
        aria-hidden
        className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
      >
        <label>
          Leave this field empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {formError && (
        <p role="alert" className="text-sm text-red-300">
          {formError}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {pending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
