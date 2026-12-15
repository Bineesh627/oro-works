import "server-only";
import { z } from "zod";
import { UnauthorizedError } from "@/lib/authorization/admin";
import type { ActionResult } from "@/lib/actions/types";

// Domain errors with a message that is safe to show to the administrator.
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserFacingError";
  }
}

// Wraps a server action body: maps known errors to friendly messages and
// never leaks internal details (SQL errors, stack traces) to the browser.
export async function runAction<T>(
  name: string,
  fn: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return { ok: false, error: "You must be signed in as an administrator." };
    }
    if (error instanceof UserFacingError) {
      return { ok: false, error: error.message };
    }
    if (error instanceof z.ZodError) {
      return { ok: false, error: error.issues[0]?.message ?? "Invalid input." };
    }
    // Next.js redirect()/notFound() signal through thrown errors.
    if (
      error instanceof Error &&
      "digest" in error &&
      typeof error.digest === "string" &&
      error.digest.startsWith("NEXT_")
    ) {
      throw error;
    }
    console.error(`${name} failed`, error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export function isUniqueViolation(error: { code?: string } | null): boolean {
  return error?.code === "23505";
}
export function isForeignKeyViolation(
  error: { code?: string } | null,
): boolean {
  return error?.code === "23503";
}
