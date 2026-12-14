"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { ActionButton } from "@/components/admin/action-button";
import { FormMessage } from "@/components/admin/ui";
import {
  deleteUnusedFile,
  scanUnusedFiles,
  type UnusedFile,
} from "@/features/media/actions";

export function UnusedFilesScanner() {
  const [pending, start] = useTransition();
  const [files, setFiles] = useState<UnusedFile[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <section
      className="border-line bg-card mt-12 rounded-2xl border p-5"
      aria-labelledby="unused-heading"
    >
      <h2 id="unused-heading" className="font-display text-lg font-semibold">
        Unused files in storage
      </h2>
      <p className="text-ink-soft mt-1 mb-4 text-sm">
        Finds uploaded files that no project uses (for example after an
        interrupted upload). Files from the last hour are ignored. Each file is
        re-checked before deletion.
      </p>
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await scanUnusedFiles();
            if (!r.ok) return setError(r.error);
            setFiles(r.data.unused);
          })
        }
      >
        {pending ? "Scanning…" : "Scan storage"}
      </Button>
      <div className="mt-3">
        <FormMessage error={error} />
      </div>
      {files && files.length === 0 && (
        <p role="status" className="text-cyan mt-4 text-sm">
          No unused files found.
        </p>
      )}
      {files && files.length > 0 && (
        <ul className="divide-line mt-4 divide-y text-sm">
          {files.map((f) => (
            <li
              key={f.key}
              className="flex items-center justify-between gap-3 py-2"
            >
              <span className="min-w-0 truncate">
                {f.name}{" "}
                <span className="text-ink-soft">
                  ({Math.max(1, Math.round(f.size / 1024))} KB)
                </span>
              </span>
              <ActionButton
                danger
                confirmTitle="Delete file permanently?"
                confirm={`Permanently delete ${f.name}?`}
                action={() => deleteUnusedFile(f.key)}
                onDone={() =>
                  setFiles((cur) => cur?.filter((x) => x.key !== f.key) ?? null)
                }
              >
                Delete
              </ActionButton>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
