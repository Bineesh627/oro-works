-- ORO WORKS: Row Level Security
--
-- Model:
--   * Visitors (anon) can read categories and PUBLISHED projects/media only.
--   * Administrators (profiles.role = 'admin') can manage everything.
--   * Enquiries are inserted by the Next.js server using the secret key after
--     validation and rate limiting. There is deliberately NO public insert
--     policy, so the public REST API cannot be used to spam the table.
--   * profiles are readable by their owner only and are not writable through
--     the API. Admin roles are granted manually (see DATABASE_SCHEMA.md).

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.projects enable row level security;
alter table public.project_media enable row level security;
alter table public.enquiries enable row level security;

-- Defense in depth: strip default privileges, then grant only what is needed.
revoke all on public.profiles from anon, authenticated;
revoke all on public.categories from anon, authenticated;
revoke all on public.projects from anon, authenticated;
revoke all on public.project_media from anon, authenticated;
revoke all on public.enquiries from anon, authenticated;

grant select on public.profiles to authenticated;
grant select on public.categories, public.projects, public.project_media to anon, authenticated;
grant insert, update, delete on public.categories, public.projects, public.project_media to authenticated;
grant select, update, delete on public.enquiries to authenticated;

-- profiles --------------------------------------------------------------
create policy "profiles: read own row"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

-- categories ------------------------------------------------------------
create policy "categories: public read"
  on public.categories for select
  to anon, authenticated
  using (true);

create policy "categories: admin insert"
  on public.categories for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "categories: admin update"
  on public.categories for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "categories: admin delete"
  on public.categories for delete
  to authenticated
  using ((select public.is_admin()));

-- projects --------------------------------------------------------------
create policy "projects: public read published, admin read all"
  on public.projects for select
  to anon, authenticated
  using (is_published or (select public.is_admin()));

create policy "projects: admin insert"
  on public.projects for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "projects: admin update"
  on public.projects for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "projects: admin delete"
  on public.projects for delete
  to authenticated
  using ((select public.is_admin()));

-- project_media ---------------------------------------------------------
create policy "project_media: public read for published projects, admin read all"
  on public.project_media for select
  to anon, authenticated
  using (
    (select public.is_admin())
    or exists (
      select 1
      from public.projects p
      where p.id = project_media.project_id
        and p.is_published
    )
  );

create policy "project_media: admin insert"
  on public.project_media for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "project_media: admin update"
  on public.project_media for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "project_media: admin delete"
  on public.project_media for delete
  to authenticated
  using ((select public.is_admin()));

-- enquiries -------------------------------------------------------------
create policy "enquiries: admin read"
  on public.enquiries for select
  to authenticated
  using ((select public.is_admin()));

create policy "enquiries: admin update"
  on public.enquiries for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "enquiries: admin delete"
  on public.enquiries for delete
  to authenticated
  using ((select public.is_admin()));
