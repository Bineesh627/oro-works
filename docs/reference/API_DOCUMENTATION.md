# API documentation

Only functionality that exists today is listed here. Contact enquiries (`/api/contact`) arrive in Phase 8.

## `GET|POST /api/uploadthing`

UploadThing route handler (`src/app/api/uploadthing/route.ts`).

- Without `UPLOADTHING_TOKEN` it responds `503 {"error":"Uploads are not configured."}`.
- Before issuing upload URLs it verifies the caller is a signed-in administrator (`assertAdmin`). Otherwise `403 {"message":"Not authorized"}`.
- File bytes go from the browser straight to UploadThing; they are not proxied through this app.

| Endpoint slug | Files | Accepted types | Max size |
| --- | --- | --- | --- |
| `projectCover` | 1 | JPEG, PNG, WebP, AVIF | 4 MB |
| `projectGallery` | up to 10 | JPEG, PNG, WebP, AVIF | 4 MB each |

SVG is intentionally not accepted. The browser also downsizes large images (long edge 2400 px, re-encoded as WebP) before uploading.

## Server actions: `src/features/media/actions.ts`

All actions return `{ ok: true, data } | { ok: false, error }`. Each one: checks the caller is an admin, validates input with Zod, writes to Supabase as the signed-in user (so RLS also applies), then refreshes the `projects` cache tag.

| Action | Purpose |
| --- | --- |
| `attachGalleryImages(projectId, files, altText?)` | Records uploaded files as gallery images, appended in order. Removes the uploaded files again if saving fails |
| `setProjectCover(projectId, file)` | Sets the cover; deletes the previous cover file if nothing else uses it |
| `removeProjectCover(projectId)` | Clears the cover and deletes its file if unreferenced |
| `updateMediaAltText(mediaId, altText)` | Edits alt text (max 300 characters) |
| `deleteProjectMedia(mediaId)` | Deletes the record, then the stored file only if no other project or gallery references its key |
| `reorderGalleryImages(projectId, orderedIds)` | Atomic reorder via the `reorder_project_media` database function |

A submitted file URL must be an `https` UploadThing URL whose path ends in `/f/<key>` with a matching key. When `UPLOADTHING_TOKEN` is set, the host must also be this app's own (`<appId>.ufs.sh`).

## `POST /api/contact`

Public endpoint behind the contact form. JSON body: `name`, `businessName`, `email`, `phone`, `service` (one of the listed services or "Other"), `budgetRange` (optional, INR ranges or empty), `message` (10-4000 characters), plus anti-spam fields `website` (honeypot, must be empty) and `startedAt` (ms timestamp when the form was shown).

| Status | Meaning |
| --- | --- |
| 201 | Stored in `enquiries` with status `new` |
| 200 | Honeypot filled or submitted in under 3 seconds: silently discarded (bots get no signal) |
| 400 / 413 / 415 | Invalid JSON / body over 16 KB / not `application/json` |
| 403 | `Origin` header does not match the site host |
| 422 | Validation failed; `fields` maps field name to message |
| 429 | Rate limited (`Retry-After` header) |
| 503 | Supabase or `SUPABASE_SECRET_KEY` not configured |
| 500 | Database error (details are logged, never returned) |

Protection layers: Zod validation (shared with the browser form), same-origin check, per-IP limit of 5 requests per 10 minutes (in server memory, so per serverless instance), then database-backed limits of 3 enquiries per email per hour and 200 per hour overall. The row is inserted with the server-only secret key; anonymous users have no insert policy on `enquiries`. No email notification is sent; enquiries are read in the admin dashboard.

## Server actions: admin dashboard

Same contract and checks as the media actions above (admin check, Zod validation, signed-in-user database access, cache refresh). Errors shown to the administrator are friendly messages; database errors are logged on the server only.

| Module | Actions |
| --- | --- |
| `features/auth/actions.ts` | `signIn` (email + password; non-admin accounts are signed out again and get the same generic error as a wrong password), `signOut` |
| `features/projects/actions.ts` | `createProject`, `updateProject`, `setProjectFlag` (publish / feature), `deleteProject` (removes the project, then each of its cover/gallery files only if no longer referenced) |
| `features/categories/actions.ts` | `createCategory`, `updateCategory`, `deleteCategory` (refused while projects use it), `reorderCategories` (atomic RPC) |
| `features/enquiries/actions.ts` | `updateEnquiryStatus`, `deleteEnquiry` |
| `features/media/actions.ts` | also `scanUnusedFiles` (lists storage files no row references, ignoring files younger than 1 hour) and `deleteUnusedFile` (re-checks references before deleting) |

Slug conflicts and missing categories map to readable messages (Postgres 23505 / 23503).

## Cache tags

Public reads are cached with tags `projects` and `categories`. Admin mutations call `updateTag` so changes appear immediately.
