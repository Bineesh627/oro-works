"use client";

import { useId, useRef, useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { useUploadThing } from "@/lib/uploadthing/client";
import { prepareImage } from "@/lib/uploadthing/image-resize";
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_FILE_BYTES,
  MAX_GALLERY_UPLOAD,
} from "@/lib/uploadthing/config";
import { cn } from "@/lib/utils/cn";

export type UploadedImage = { url: string; key: string };

type Props = {
  endpoint: "projectCover" | "projectGallery";
  onUploaded: (files: UploadedImage[]) => void | Promise<void>;
  label?: string;
  disabled?: boolean;
};

// Picks, validates, downsizes, and uploads images directly to UploadThing,
// reporting progress. Persisting the result is the caller's job (see the
// actions in features/media/actions.ts).
export function ImageUploader({
  endpoint,
  onUploaded,
  label,
  disabled,
}: Props) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const multiple = endpoint === "projectGallery";
  const maxFiles = multiple ? MAX_GALLERY_UPLOAD : 1;

  const { startUpload } = useUploadThing(endpoint, {
    onUploadProgress: setProgress,
    onUploadError: (e) => setError(e.message || "Upload failed."),
  });

  async function handleFiles(list: FileList | File[]) {
    setError(null);
    const files = Array.from(list);
    if (files.length === 0) return;
    if (files.length > maxFiles) {
      setError(`Choose at most ${maxFiles} image${maxFiles > 1 ? "s" : ""}.`);
      return;
    }
    const accepted: readonly string[] = ACCEPTED_IMAGE_TYPES;
    const unsupported = files.find((f) => !accepted.includes(f.type));
    if (unsupported) {
      setError(`${unsupported.name}: use a JPEG, PNG, WebP or AVIF image.`);
      return;
    }

    setBusy(true);
    setProgress(0);
    try {
      const prepared = await Promise.all(files.map(prepareImage));
      const tooBig = prepared.find((f) => f.size > MAX_FILE_BYTES);
      if (tooBig) {
        setError(`${tooBig.name} is larger than 4 MB. Choose a smaller image.`);
        return;
      }
      const result = await startUpload(prepared);
      if (!result) return; // onUploadError already set the message
      await onUploaded(result.map((r) => ({ url: r.ufsUrl, key: r.key })));
    } catch {
      setError("Upload failed. Please try again.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const inactive = busy || disabled;

  return (
    <div>
      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault();
          if (!inactive) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!inactive) void handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "border-line text-ink-soft hover:border-cyan flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-6 text-center text-sm transition-colors",
          dragging && "border-cyan bg-cyan/5",
          inactive && "cursor-not-allowed opacity-60",
        )}
      >
        {busy ? (
          <Loader2 className="text-cyan size-6 animate-spin" aria-hidden />
        ) : (
          <ImagePlus className="text-cyan size-6" aria-hidden />
        )}
        <span>
          {busy
            ? `Uploading… ${Math.round(progress)}%`
            : (label ??
              (multiple ? "Choose or drop images" : "Choose or drop an image"))}
        </span>
        <span className="text-xs">
          JPEG, PNG, WebP or AVIF, up to 4 MB each
        </span>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          className="sr-only"
          accept={ACCEPTED_IMAGE_TYPES.join(",")}
          multiple={multiple}
          disabled={inactive}
          onChange={(e) => e.target.files && void handleFiles(e.target.files)}
        />
      </label>

      {busy && (
        <div
          role="progressbar"
          aria-label="Upload progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          className="bg-line mt-3 h-1.5 overflow-hidden rounded-full"
        >
          <div
            className="from-cyan to-digital-blue h-full bg-gradient-to-r transition-[width]"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
