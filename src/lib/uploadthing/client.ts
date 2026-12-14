import { generateReactHelpers } from "@uploadthing/react";
import type { OurFileRouter } from "@/lib/uploadthing/file-router";

export const { useUploadThing } = generateReactHelpers<OurFileRouter>();
