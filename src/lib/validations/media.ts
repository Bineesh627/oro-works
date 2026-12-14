import { z } from "zod";

const KEY_PATTERN = /^[A-Za-z0-9._-]{8,256}$/;

// A file URL is only accepted if it points at UploadThing storage and the
// path carries the same key we were given. When `expectedHost` is provided
// (derived from our own UploadThing app id) it must match exactly.
export function isUploadThingUrl(
  value: string,
  key?: string,
  expectedHost?: string,
): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;

    const host = url.hostname;
    if (expectedHost) {
      if (host !== expectedHost && host !== "utfs.io") return false;
    } else if (!host.endsWith(".ufs.sh") && host !== "utfs.io") {
      return false;
    }

    const match = url.pathname.match(/^\/f\/([^/]+)$/);
    if (!match) return false;
    return key === undefined || decodeURIComponent(match[1]) === key;
  } catch {
    return false;
  }
}

export function uploadedFileSchema(expectedHost?: string) {
  return z
    .object({
      url: z.string().max(2048),
      key: z.string().regex(KEY_PATTERN, "Invalid file key."),
    })
    .refine((f) => isUploadThingUrl(f.url, f.key, expectedHost), {
      message: "File URL does not match an UploadThing file.",
    });
}

export const uuidSchema = z.string().uuid();
export const altTextSchema = z.string().trim().max(300);
