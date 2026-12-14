// Upload rules shared by the file router (server) and the uploader (client).
// SVG is deliberately excluded: it can carry scripts.

export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const MAX_FILE_SIZE_LABEL = "4MB" as const;
export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export const MAX_GALLERY_UPLOAD = 10;
