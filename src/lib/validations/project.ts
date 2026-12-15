import { z } from "zod";
import { slugify } from "@/lib/utils/slugify";
import { slugSchema } from "@/lib/validations/category";

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer.`)
    .optional()
    .default("")
    .transform((v) => v || null);

// One item per line (or comma separated for technologies); blanks removed.
export function splitList(value: string, separator: RegExp): string[] {
  const seen = new Set<string>();
  const items: string[] = [];
  for (const raw of value.split(separator)) {
    const item = raw.trim();
    if (item && !seen.has(item.toLowerCase())) {
      seen.add(item.toLowerCase());
      items.push(item);
    }
  }
  return items;
}

const listField = (separator: RegExp, label: string) =>
  z
    .string()
    .max(4000)
    .optional()
    .default("")
    .transform((v) => splitList(v, separator))
    .pipe(
      z
        .array(
          z
            .string()
            .max(200, `Each ${label} item must be 200 characters or fewer.`),
        )
        .max(30, `Add at most 30 ${label} items.`),
    );

export const projectInputSchema = z
  .object({
    title: z.string().trim().min(1, "Enter a title.").max(160),
    slug: z.string().trim().max(120).optional().default(""),
    categoryId: z.string().uuid("Choose a category."),
    shortDescription: optionalText(400, "Short description"),
    overview: optionalText(8000, "Overview"),
    challenge: optionalText(8000, "Challenge"),
    solution: optionalText(8000, "Solution"),
    deliverables: listField(/\r?\n/, "deliverables"),
    technologies: listField(/[\n,]/, "technologies"),
    metaTitle: optionalText(120, "SEO title"),
    metaDescription: optionalText(320, "SEO description"),
    displayOrder: z.coerce
      .number({ message: "Display order must be a number." })
      .int("Display order must be a whole number.")
      .min(0)
      .max(100000)
      .default(0),
    isFeatured: z.boolean().default(false),
    isPublished: z.boolean().default(false),
  })
  .transform((v) => ({ ...v, slug: v.slug || slugify(v.title, 120) }))
  .pipe(
    z.object({
      title: z.string(),
      slug: slugSchema,
      categoryId: z.string(),
      shortDescription: z.string().nullable(),
      overview: z.string().nullable(),
      challenge: z.string().nullable(),
      solution: z.string().nullable(),
      deliverables: z.array(z.string()),
      technologies: z.array(z.string()),
      metaTitle: z.string().nullable(),
      metaDescription: z.string().nullable(),
      displayOrder: z.number(),
      isFeatured: z.boolean(),
      isPublished: z.boolean(),
    }),
  );
export type ProjectInput = z.input<typeof projectInputSchema>;
export type ProjectValues = z.output<typeof projectInputSchema>;
