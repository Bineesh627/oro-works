"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { ActionResult } from "@/lib/actions/types";
import { cn } from "@/lib/utils/cn";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";

type Props = {
  action: () => Promise<ActionResult<unknown>>;
  children: React.ReactNode;
  /** When set, a confirmation dialog with this message is shown first. */
  confirm?: string;
  confirmTitle?: string;
  confirmLabel?: string;
  danger?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
  onDone?: () => void;
};

// Runs a server action, shows a pending state and any error, then refreshes
// the current route so the list reflects the change.
export function ActionButton({
  action,
  children,
  confirm: confirmText,
  confirmTitle,
  confirmLabel,
  danger,
  disabled,
  ariaLabel,
  className,
  onDone,
}: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  function run() {
    setError(null);
    start(async () => {
      const result = await action();
      setAsking(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onDone?.();
      router.refresh();
    });
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => (confirmText ? setAsking(true) : run())}
        disabled={pending || disabled}
        aria-label={ariaLabel}
        className={cn(
          "border-line text-ink-soft inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs transition-colors focus-visible:outline-2 disabled:opacity-50",
          danger
            ? "hover:border-red-400 hover:text-red-300"
            : "hover:border-cyan hover:text-cyan",
          className,
        )}
      >
        {pending && !asking && (
          <Loader2 className="size-3 animate-spin" aria-hidden />
        )}
        {children}
      </button>
      {error && (
        <span role="alert" className="max-w-56 text-xs text-red-300">
          {error}
        </span>
      )}
      {confirmText && (
        <ConfirmDialog
          open={asking}
          title={
            confirmTitle ?? (danger ? "Delete this item?" : "Are you sure?")
          }
          message={confirmText}
          confirmLabel={confirmLabel ?? (danger ? "Delete" : "Confirm")}
          danger={danger}
          pending={pending}
          onConfirm={run}
          onCancel={() => setAsking(false)}
        />
      )}
    </span>
  );
}
