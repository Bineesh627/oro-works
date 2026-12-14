import { z } from "zod";
import { services } from "@/lib/site";

export const SERVICE_OPTIONS = [...services, "Other"] as const;

// Budget is optional. Ranges are in INR.
export const BUDGET_OPTIONS = [
  "Under ₹25,000",
  "₹25,000 – ₹50,000",
  "₹50,000 – ₹1,00,000",
  "₹1,00,000 – ₹3,00,000",
  "Above ₹3,00,000",
  "Not sure yet",
] as const;

// Minimum seconds a human needs to fill the form; faster posts are bots.
export const MIN_FILL_SECONDS = 3;

const clean = (max: number, label: string, min = 1) =>
  z
    .string({ message: `${label} is required.` })
    .trim()
    .min(min, min > 1 ? `${label} is too short.` : `${label} is required.`)
    .max(max, `${label} is too long.`)
    // No control characters (prevents header/log injection and junk).
    .refine((v) => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v), {
      message: `${label} contains invalid characters.`,
    });

export const contactSchema = z.object({
  name: clean(120, "Name"),
  businessName: clean(160, "Business name"),
  email: z
    .string({ message: "Email is required." })
    .trim()
    .toLowerCase()
    .max(254, "Email is too long.")
    .email("Enter a valid email address."),
  phone: z
    .string({ message: "Phone number is required." })
    .trim()
    .max(30, "Phone number is too long.")
    .regex(/^\+?[0-9][0-9\s\-()]{5,28}$/, "Enter a valid phone number.")
    .refine((v) => v.replace(/\D/g, "").length >= 7, {
      message: "Enter a valid phone number.",
    }),
  service: z.enum(SERVICE_OPTIONS, { message: "Choose a service." }),
  budgetRange: z
    .union([z.enum(BUDGET_OPTIONS), z.literal("")])
    .optional()
    .transform((v) => v || null),
  message: clean(4000, "Message", 10),
  // Anti-spam fields (not stored):
  website: z.string().max(200).optional().default(""), // honeypot, must stay empty
  startedAt: z.number().int().optional(), // client timestamp (ms) when form was rendered
});

export type ContactInput = z.input<typeof contactSchema>;
export type ContactValues = z.output<typeof contactSchema>;
