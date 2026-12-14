"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage, inputClass } from "@/components/admin/ui";
import { createProject, updateProject } from "@/features/projects/actions";
import type { AdminProject } from "@/features/admin/queries";
import type { ProjectInput } from "@/lib/validations/project";

type Props = {
  categories: { id: string; name: string }[];
  project?: AdminProject;
};

export function ProjectForm({ categories, project }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const text = (k: string) => String(fd.get(k) ?? "");
    const input: ProjectInput = {
      title: text("title"),
      slug: text("slug"),
      categoryId: text("categoryId"),
      shortDescription: text("shortDescription"),
      overview: text("overview"),
      challenge: text("challenge"),
      solution: text("solution"),
      deliverables: text("deliverables"),
      technologies: text("technologies"),
      metaTitle: text("metaTitle"),
      metaDescription: text("metaDescription"),
      displayOrder:
        text("displayOrder") === "" ? 0 : Number(text("displayOrder")),
      isFeatured: fd.get("isFeatured") === "on",
      isPublished: fd.get("isPublished") === "on",
    };
    setError(null);
    setSaved(false);
    start(async () => {
      if (project) {
        const r = await updateProject(project.id, input);
        if (!r.ok) return setError(r.error);
        setSaved(true);
        router.refresh();
      } else {
        const r = await createProject(input);
        if (!r.ok) return setError(r.error);
        router.push(`/admin/dashboard/projects/${r.data.id}`);
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Title" htmlFor="title">
          <input
            id="title"
            name="title"
            required
            maxLength={160}
            defaultValue={project?.title}
            className={inputClass}
          />
        </Field>
        <Field
          label="URL slug"
          htmlFor="slug"
          hint="Leave blank to generate from the title. Changing it changes the public URL."
        >
          <input
            id="slug"
            name="slug"
            maxLength={120}
            defaultValue={project?.slug}
            className={inputClass}
          />
        </Field>
        <Field label="Category" htmlFor="categoryId">
          <select
            id="categoryId"
            name="categoryId"
            required
            defaultValue={project?.categoryId ?? ""}
            className={inputClass}
          >
            <option value="" disabled>
              Choose a category
            </option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Display order"
          htmlFor="displayOrder"
          hint="Lower numbers appear first."
        >
          <input
            id="displayOrder"
            name="displayOrder"
            type="number"
            min={0}
            defaultValue={project?.displayOrder ?? 0}
            className={inputClass}
          />
        </Field>
      </div>

      <Field
        label="Short description"
        htmlFor="shortDescription"
        hint="Shown on project cards. Up to 400 characters."
      >
        <textarea
          id="shortDescription"
          name="shortDescription"
          rows={2}
          maxLength={400}
          defaultValue={project?.shortDescription ?? ""}
          className={inputClass}
        />
      </Field>
      <Field label="Overview" htmlFor="overview">
        <textarea
          id="overview"
          name="overview"
          rows={5}
          defaultValue={project?.overview ?? ""}
          className={inputClass}
        />
      </Field>
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Challenge" htmlFor="challenge">
          <textarea
            id="challenge"
            name="challenge"
            rows={5}
            defaultValue={project?.challenge ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Solution" htmlFor="solution">
          <textarea
            id="solution"
            name="solution"
            rows={5}
            defaultValue={project?.solution ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Deliverables" htmlFor="deliverables" hint="One per line.">
          <textarea
            id="deliverables"
            name="deliverables"
            rows={4}
            defaultValue={project?.deliverables.join("\n") ?? ""}
            className={inputClass}
          />
        </Field>
        <Field
          label="Technologies / tools"
          htmlFor="technologies"
          hint="Separate with commas or new lines."
        >
          <textarea
            id="technologies"
            name="technologies"
            rows={4}
            defaultValue={project?.technologies.join(", ") ?? ""}
            className={inputClass}
          />
        </Field>
        <Field
          label="SEO title"
          htmlFor="metaTitle"
          hint="Optional. Up to 120 characters."
        >
          <input
            id="metaTitle"
            name="metaTitle"
            maxLength={120}
            defaultValue={project?.metaTitle ?? ""}
            className={inputClass}
          />
        </Field>
        <Field
          label="SEO description"
          htmlFor="metaDescription"
          hint="Optional. Up to 320 characters."
        >
          <textarea
            id="metaDescription"
            name="metaDescription"
            rows={2}
            maxLength={320}
            defaultValue={project?.metaDescription ?? ""}
            className={inputClass}
          />
        </Field>
      </div>

      <fieldset className="flex flex-wrap gap-6">
        <legend className="sr-only">Visibility</legend>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="isPublished"
            defaultChecked={project?.isPublished}
            className="accent-cyan size-4"
          />
          Published (visible on the public site)
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="isFeatured"
            defaultChecked={project?.isFeatured}
            className="accent-cyan size-4"
          />
          Featured on the homepage
        </label>
      </fieldset>

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {project ? "Save changes" : "Create project"}
        </Button>
        {saved && (
          <p role="status" className="text-cyan text-sm">
            Saved.
          </p>
        )}
        <FormMessage error={error} />
      </div>
    </form>
  );
}
