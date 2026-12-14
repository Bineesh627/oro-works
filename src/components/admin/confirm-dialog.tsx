"use client";

import { useEffect, useId, useRef } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type Props = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

// Branded replacement for window.confirm, built on the native <dialog>
// element: focus is trapped, Escape closes it, the page behind is inert, and
// screen readers announce it as a modal dialog.
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  danger,
  pending,
  onConfirm,
  onCancel,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const messageId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      cancelRef.current?.focus(); // safest default for destructive actions
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onCancel={(e) => {
        e.preventDefault(); // let React state own the open/closed status
        if (!pending) onCancel();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !pending) onCancel(); // backdrop click
      }}
      className={cn(
        "border-line bg-card text-ink m-auto w-[min(92vw,26rem)] rounded-2xl border p-0 shadow-2xl shadow-black/60",
        "backdrop:bg-midnight/70 backdrop:backdrop-blur-sm",
        "open:animate-[dialog-in_160ms_ease-out]",
      )}
    >
      <div className="p-6">
        <div className="flex items-start gap-4">
          <span
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-full",
              danger ? "bg-red-500/15 text-red-300" : "bg-cyan/15 text-cyan",
            )}
          >
            <AlertTriangle className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 id={titleId} className="font-display text-lg font-semibold">
              {title}
            </h2>
            <p id={messageId} className="text-ink-soft mt-1 text-sm">
              {message}
            </p>
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={pending}
            className="border-line hover:border-cyan hover:text-cyan min-h-11 rounded-full border px-5 text-sm transition-colors focus-visible:outline-2 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className={cn(
              "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-colors focus-visible:outline-2 disabled:opacity-60",
              danger
                ? "bg-red-500 text-white hover:bg-red-400"
                : "bg-cyan text-midnight hover:opacity-90",
            )}
          >
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
