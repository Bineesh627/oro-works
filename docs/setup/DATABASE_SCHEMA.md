# Database schema (Supabase PostgreSQL)

Migrations live in `supabase/migrations` and must be applied in filename order:

1. `20260101000001_schema.sql` – tables, constraints, indexes, `updated_at` triggers, `is_admin()`.
2. `20260101000002_rls.sql` – Row Level Security, privilege grants, policies.
3. `20260101000003_rpc_and_seed.sql` – atomic reorder functions and the five portfolio categories.

All timestamps are `timestamptz` (stored in UTC). All primary keys are UUIDs.

## Tables

| Table | Purpose | Notable rules |
| --- | --- | --- |
| `profiles` | One row per admin account (`id` = `auth.users.id`) | `role` is `user` or `admin`. Rows are created manually; not writable via the API |
| `categories` | Portfolio categories | unique, URL-safe `slug`; `display_order` |
| `projects` | Case studies | unique `slug`; `category_id` is `ON DELETE RESTRICT`; `deliverables`/`technologies` must be JSON arrays; `cover_image_url` and `cover_image_key` are both set or both null |
| `project_media` | Gallery images (metadata only) | `ON DELETE CASCADE` from project; `file_key` indexed so references can be checked before deleting an UploadThing file |
| `enquiries` | Contact form submissions | `status` in `new, contacted, qualified, converted, closed`; includes optional `budget_range` |

Image bytes are never stored in Postgres; they live in UploadThing.

## Row Level Security

| Role | Can do |
| --- | --- |
| Visitor (`anon`) | Read categories, published projects, and media of published projects |
| Signed-in non-admin | Same as visitor, plus read their own `profiles` row. No writes anywhere |
| Admin (`profiles.role = 'admin'`) | Read everything; create, update, delete categories, projects, media; read, update, delete enquiries |

Enquiries have **no public insert policy** by design. The contact route (Phase 8) validates, rate-limits, and inserts with the server-only secret key, so the public REST API cannot be used to spam the table. The secret key bypasses RLS and must never reach the browser (`lib/supabase/admin.ts` imports `server-only`).

## Atomic reorder functions

`reorder_categories(ordered_ids uuid[])` and `reorder_project_media(target_project_id uuid, ordered_ids uuid[])` update `display_order` in one transaction. They run as the caller (RLS applies) and raise `not authorized` for non-admins.

## Setting up a Supabase project

1. Create a project at supabase.com.
2. Apply the three migrations in order (SQL editor, or `supabase db push` with the Supabase CLI).
3. **Disable public sign-ups:** Authentication > Sign In / Providers > turn off "Allow new users to sign up".
4. Create the admin user: Authentication > Users > Add user (email and password).
5. Grant the admin role (replace the email):

   ```sql
   insert into public.profiles (id, email, role)
   select id, email, 'admin' from auth.users where email = 'you@example.com';
   ```

6. Copy the project URL, publishable key, and secret key into `.env.local` (see [`ENVIRONMENT_SETUP.md`](ENVIRONMENT_SETUP.md)).

## Testing

`npm run test:db` applies the migrations to an in-memory Postgres (PGlite) with Supabase's roles and `auth.uid()` emulated, then checks 38 security and integrity rules (anon/non-admin/admin access, privilege escalation, constraints, cascades, atomic reorders, idempotent seed). It validates the SQL and policies, but it is not a live Supabase project; run the checklist in [`DEPLOYMENT_GUIDE.md`](../guides/DEPLOYMENT_GUIDE.md) (Phase 9) against the real project.

Cached public reads use tags `projects` and `categories`.
