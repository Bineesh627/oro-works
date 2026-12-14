-- ORO WORKS: core schema
-- Timestamps are timestamptz (stored in UTC). Primary keys are UUIDs.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles: one row per administrator account (created manually, never by
-- public sign-up). Role is not writable through the API.
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Used by RLS policies. SECURITY DEFINER so policies can read profiles
-- without recursion; search_path is pinned to prevent hijacking.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- categories
-- ---------------------------------------------------------------------------

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  description text check (char_length(description) <= 500),
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index categories_display_order_idx on public.categories (display_order);

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- projects
-- ---------------------------------------------------------------------------

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  -- RESTRICT: a category that still has projects cannot be deleted.
  category_id uuid not null references public.categories (id) on delete restrict,
  title text not null check (char_length(title) between 1 and 160),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  short_description text check (char_length(short_description) <= 400),
  overview text,
  challenge text,
  solution text,
  deliverables jsonb not null default '[]'::jsonb
    check (jsonb_typeof(deliverables) = 'array'),
  technologies jsonb not null default '[]'::jsonb
    check (jsonb_typeof(technologies) = 'array'),
  cover_image_url text,
  cover_image_key text,
  is_featured boolean not null default false,
  is_published boolean not null default false,
  display_order integer not null default 0,
  meta_title text check (char_length(meta_title) <= 120),
  meta_description text check (char_length(meta_description) <= 320),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- A cover image URL and its storage key always travel together.
  constraint projects_cover_pair check (
    (cover_image_url is null) = (cover_image_key is null)
  )
);

create index projects_category_id_idx on public.projects (category_id);
create index projects_display_order_idx on public.projects (display_order, created_at desc);
-- Public listing only ever reads published projects.
create index projects_published_idx
  on public.projects (display_order, created_at desc)
  where is_published;
create index projects_featured_idx
  on public.projects (display_order)
  where is_published and is_featured;

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- project_media (gallery). File bytes live in UploadThing; only metadata here.
-- ---------------------------------------------------------------------------

create table public.project_media (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  file_url text not null,
  file_key text not null,
  alt_text text not null default '' check (char_length(alt_text) <= 300),
  media_type text not null default 'image' check (media_type in ('image')),
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index project_media_project_order_idx
  on public.project_media (project_id, display_order);
-- Lets the app check "is this file still referenced?" before deleting it.
create index project_media_file_key_idx on public.project_media (file_key);

-- ---------------------------------------------------------------------------
-- enquiries (contact form submissions)
-- ---------------------------------------------------------------------------

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  business_name text not null check (char_length(business_name) between 1 and 160),
  email text not null check (char_length(email) between 3 and 254),
  phone text not null check (char_length(phone) between 5 and 30),
  service text not null check (char_length(service) between 1 and 120),
  budget_range text check (char_length(budget_range) <= 80),
  message text not null check (char_length(message) between 1 and 4000),
  status text not null default 'new'
    check (status in ('new', 'contacted', 'qualified', 'converted', 'closed')),
  created_at timestamptz not null default now()
);

create index enquiries_status_created_idx
  on public.enquiries (status, created_at desc);
create index enquiries_created_idx on public.enquiries (created_at desc);
