import { z } from "zod";
import { slugify } from "@/lib/utils/slugify";

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter a URL slug.")
  .max(120)
  .regex(
    /^[a-z0-9]+(-[a-z0-9]+)*$/,
    "Use lowercase letters, numbers and single hyphens only.",
  );

export const categoryInputSchema = z
  .object({
    name: z.string().trim().min(1, "Enter a name.").max(80),
    slug: z.string().trim().max(80).optional().default(""),
    description: z
      .string()
      .trim()
      .max(500, "Keep the description under 500 characters.")
      .optional()
      .default(""),
  })
  .transform((v) => ({
    name: v.name,
    slug: v.slug || slugify(v.name),
    description: v.description || null,
  }))
  .pipe(
    z.object({
      name: z.string(),
      slug: slugSchema.max(80, "Slug is too long."),
      description: z.string().nullable(),
    }),
  );
export type CategoryInput = z.input<typeof categoryInputSchema>;
