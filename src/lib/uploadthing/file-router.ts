import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { assertAdmin } from "@/lib/authorization/admin";
import {
  MAX_FILE_SIZE_LABEL,
  MAX_GALLERY_UPLOAD,
} from "@/lib/uploadthing/config";

const f = createUploadthing();

function imageRules(maxFileCount: number) {
  const rule = { maxFileSize: MAX_FILE_SIZE_LABEL, maxFileCount } as const;
  return {
    "image/jpeg": rule,
    "image/png": rule,
    "image/webp": rule,
    "image/avif": rule,
  };
}

// Runs on the server before UploadThing issues upload URLs. Only verified
// administrators get that far; the file bytes then go straight from the
// browser to UploadThing (never through our serverless functions).
async function authorizeUpload() {
  try {
    const admin = await assertAdmin();
    return { userId: admin.userId };
  } catch {
    throw new UploadThingError({
      code: "FORBIDDEN",
      message: "Not authorized",
    });
  }
}

// The database record is written by a server action after the upload
// finishes (see features/media/actions.ts), using the admin's own session so
// Row Level Security still applies.
export const ourFileRouter = {
  projectCover: f(imageRules(1))
    .middleware(authorizeUpload)
    .onUploadComplete(({ file }) => ({ url: file.ufsUrl, key: file.key })),

  projectGallery: f(imageRules(MAX_GALLERY_UPLOAD))
    .middleware(authorizeUpload)
    .onUploadComplete(({ file }) => ({ url: file.ufsUrl, key: file.key })),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
