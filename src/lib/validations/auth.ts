import { z } from "zod";

export const signInSchema = z.object({
  email: z
    .string({ message: "Enter your email address." })
    .trim()
    .toLowerCase()
    .min(1, "Enter your email address.")
    .email("Enter a valid email address.")
    .max(254),
  password: z
    .string({ message: "Enter your password." })
    .min(1, "Enter your password.")
    .max(200),
});
