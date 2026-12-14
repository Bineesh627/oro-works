import { cn } from "@/lib/utils/cn";

export const inputClass =
  "border-line bg-midnight text-ink placeholder:text-ink-soft/60 focus:border-cyan w-full rounded-xl border px-4 py-3 text-sm outline-none transition-colors focus-visible:outline-2 disabled:opacity-60";

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="text-ink mb-2 block text-sm font-medium"
      >
        {label}
      </label>
      {children}
      {hint && <p className="text-ink-soft mt-1.5 text-xs">{hint}</p>}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-ink text-2xl font-semibold md:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="text-ink-soft mt-1 text-sm">{description}</p>
        )}
      </div>
      {actions}
    </div>
  );
}

export function StatusBadge({
  tone,
  children,
}: {
  tone: "good" | "muted" | "info";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tone === "good" && "border-cyan/40 text-cyan",
        tone === "info" && "border-digital-blue/50 text-digital-blue",
        tone === "muted" && "border-line text-ink-soft",
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-line text-ink-soft rounded-2xl border border-dashed p-10 text-center text-sm">
      {children}
    </div>
  );
}

export function FormMessage({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="text-sm text-red-300">
      {error}
    </p>
  );
}
