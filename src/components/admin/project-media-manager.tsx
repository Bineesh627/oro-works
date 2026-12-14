"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp } from "lucide-react";
import {
  ImageUploader,
  type UploadedImage,
} from "@/components/admin/image-uploader";
import { ActionButton } from "@/components/admin/action-button";
import { MediaImage } from "@/components/ui/media-image";
import { FormMessage, inputClass } from "@/components/admin/ui";
import {
  attachGalleryImages,
  deleteProjectMedia,
  removeProjectCover,
  reorderGalleryImages,
  setProjectCover,
  updateMediaAltText,
} from "@/features/media/actions";

type Props = {
  projectId: string;
  title: string;
  coverImageUrl: string | null;
  gallery: { id: string; url: string; alt: string }[];
};

function AltTextEditor({ id, initial }: { id: string; initial: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const dirty = value.trim() !== initial.trim();
  return (
    <div className="space-y-1">
      <label htmlFor={`alt-${id}`} className="text-ink-soft text-xs">
        Alt text (describe the image)
      </label>
      <div className="flex gap-2">
        <input
          id={`alt-${id}`}
          value={value}
          maxLength={300}
          onChange={(e) => {
            setValue(e.target.value);
            setSaved(false);
          }}
          className={inputClass}
        />
        <button
          type="button"
          disabled={!dirty || pending}
          onClick={() =>
            start(async () => {
              setError(null);
              const r = await updateMediaAltText(id, value);
              if (!r.ok) return setError(r.error);
              setSaved(true);
              router.refresh();
            })
          }
          className="border-line hover:border-cyan hover:text-cyan min-h-11 rounded-xl border px-3 text-xs disabled:opacity-50"
        >
          Save
        </button>
      </div>
      {saved && (
        <p role="status" className="text-cyan text-xs">
          Saved.
        </p>
      )}
      <FormMessage error={error} />
    </div>
  );
}

export function ProjectMediaManager({
  projectId,
  title,
  coverImageUrl,
  gallery,
}: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function onCover(files: UploadedImage[]) {
    setError(null);
    const r = await setProjectCover(projectId, files[0]);
    if (!r.ok) setError(r.error);
    else router.refresh();
  }
  async function onGallery(files: UploadedImage[]) {
    setError(null);
    const r = await attachGalleryImages(projectId, files, "");
    if (!r.ok) setError(r.error);
    else router.refresh();
  }

  const ids = gallery.map((g) => g.id);
  function moved(from: number, to: number) {
    const next = [...ids];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    return next;
  }

  return (
    <div className="space-y-10">
      <FormMessage error={error} />

      <section aria-labelledby="cover-heading">
        <h2
          id="cover-heading"
          className="font-display mb-3 text-lg font-semibold"
        >
          Cover image
        </h2>
        {coverImageUrl && (
          <div className="mb-4 max-w-sm">
            <div className="border-line relative aspect-[4/3] overflow-hidden rounded-2xl border">
              <MediaImage
                src={coverImageUrl}
                alt={`${title} cover`}
                fill
                sizes="384px"
                className="object-cover"
              />
            </div>
            <div className="mt-2">
              <ActionButton
                danger
                confirmTitle="Remove cover image?"
                confirmLabel="Remove"
                confirm="The image file is deleted unless another project uses it."
                action={() => removeProjectCover(projectId)}
              >
                Remove cover
              </ActionButton>
            </div>
          </div>
        )}
        <div className="max-w-sm">
          <ImageUploader
            endpoint="projectCover"
            onUploaded={onCover}
            label={
              coverImageUrl
                ? "Replace cover image"
                : "Choose or drop a cover image"
            }
          />
        </div>
      </section>

      <section aria-labelledby="gallery-heading">
        <h2
          id="gallery-heading"
          className="font-display mb-3 text-lg font-semibold"
        >
          Gallery
        </h2>
        {gallery.length > 0 && (
          <ol className="mb-6 grid gap-4 md:grid-cols-2">
            {gallery.map((g, i) => (
              <li
                key={g.id}
                className="border-line bg-card rounded-2xl border p-3"
              >
                <div className="relative mb-3 aspect-[4/3] overflow-hidden rounded-xl">
                  <MediaImage
                    src={g.url}
                    alt={g.alt || `${title} image ${i + 1}`}
                    fill
                    sizes="400px"
                    className="object-cover"
                  />
                </div>
                <AltTextEditor id={g.id} initial={g.alt} />
                <div className="mt-3 flex flex-wrap gap-2">
                  <ActionButton
                    ariaLabel={`Move image ${i + 1} up`}
                    disabled={i === 0}
                    action={() =>
                      reorderGalleryImages(projectId, moved(i, i - 1))
                    }
                  >
                    <ArrowUp className="size-3" aria-hidden /> Up
                  </ActionButton>
                  <ActionButton
                    ariaLabel={`Move image ${i + 1} down`}
                    disabled={i === gallery.length - 1}
                    action={() =>
                      reorderGalleryImages(projectId, moved(i, i + 1))
                    }
                  >
                    <ArrowDown className="size-3" aria-hidden /> Down
                  </ActionButton>
                  <ActionButton
                    danger
                    confirmTitle="Delete image?"
                    confirm="This removes the image from the gallery. The file is deleted unless it is used elsewhere."
                    action={() => deleteProjectMedia(g.id)}
                  >
                    Delete
                  </ActionButton>
                </div>
              </li>
            ))}
          </ol>
        )}
        <div className="max-w-md">
          <ImageUploader endpoint="projectGallery" onUploaded={onGallery} />
        </div>
      </section>
    </div>
  );
}
