"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionButton } from "@/components/admin/action-button";
import { Field, FormMessage, inputClass } from "@/components/admin/ui";
import {
  createCategory,
  deleteCategory,
  reorderCategories,
  updateCategory,
} from "@/features/categories/actions";
import type { AdminCategory } from "@/features/admin/queries";

function CategoryForm({
  category,
  onDone,
}: {
  category?: AdminCategory;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const idp = category?.id ?? "new";

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const input = {
      name: String(fd.get("name") ?? ""),
      slug: String(fd.get("slug") ?? ""),
      description: String(fd.get("description") ?? ""),
    };
    setError(null);
    start(async () => {
      const r = category
        ? await updateCategory(category.id, input)
        : await createCategory(input);
      if (!r.ok) return setError(r.error);
      if (!category) form.reset();
      onDone?.();
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Name" htmlFor={`name-${idp}`}>
          <input
            id={`name-${idp}`}
            name="name"
            required
            maxLength={80}
            defaultValue={category?.name}
            className={inputClass}
          />
        </Field>
        <Field
          label="URL slug"
          htmlFor={`slug-${idp}`}
          hint="Leave blank to generate from the name."
        >
          <input
            id={`slug-${idp}`}
            name="slug"
            maxLength={80}
            defaultValue={category?.slug}
            className={inputClass}
          />
        </Field>
      </div>
      <Field label="Description" htmlFor={`desc-${idp}`}>
        <textarea
          id={`desc-${idp}`}
          name="description"
          rows={2}
          maxLength={500}
          defaultValue={category?.description ?? ""}
          className={inputClass}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {category ? "Save category" : "Add category"}
        </Button>
        {category && (
          <button
            type="button"
            onClick={onDone}
            className="text-ink-soft hover:text-cyan text-sm"
          >
            Cancel
          </button>
        )}
        <FormMessage error={error} />
      </div>
    </form>
  );
}

export function CategoryManager({
  categories,
}: {
  categories: AdminCategory[];
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const ids = categories.map((c) => c.id);
  function moved(from: number, to: number) {
    const next = [...ids];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    return next;
  }

  return (
    <div className="space-y-8">
      <section
        className="border-line bg-card rounded-2xl border p-5"
        aria-labelledby="add-category"
      >
        <h2
          id="add-category"
          className="font-display mb-4 text-lg font-semibold"
        >
          Add a category
        </h2>
        <CategoryForm />
      </section>

      <ul className="divide-line border-line divide-y rounded-2xl border">
        {categories.map((c, i) => (
          <li key={c.id} className="p-4">
            {editing === c.id ? (
              <CategoryForm category={c} onDone={() => setEditing(null)} />
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{c.name}</p>
                  <p className="text-ink-soft truncate text-xs">
                    /{c.slug} · {c.projectCount} project
                    {c.projectCount === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <ActionButton
                    ariaLabel={`Move ${c.name} up`}
                    disabled={i === 0}
                    action={() => reorderCategories(moved(i, i - 1))}
                  >
                    <ArrowUp className="size-3" aria-hidden /> Up
                  </ActionButton>
                  <ActionButton
                    ariaLabel={`Move ${c.name} down`}
                    disabled={i === categories.length - 1}
                    action={() => reorderCategories(moved(i, i + 1))}
                  >
                    <ArrowDown className="size-3" aria-hidden /> Down
                  </ActionButton>
                  <button
                    type="button"
                    onClick={() => setEditing(c.id)}
                    className="border-line hover:border-cyan hover:text-cyan text-ink-soft min-h-9 rounded-full border px-3 text-xs"
                  >
                    Edit
                  </button>
                  <ActionButton
                    danger
                    confirmTitle="Delete category?"
                    disabled={c.projectCount > 0}
                    confirm={`Delete the category “${c.name}”?`}
                    action={() => deleteCategory(c.id)}
                  >
                    Delete
                  </ActionButton>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
