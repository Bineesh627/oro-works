-- ORO WORKS: atomic reorder functions and category seed

-- SECURITY INVOKER (default): RLS still applies, so non-admins cannot reorder.
-- Each function runs in a single transaction, so a reorder is all-or-nothing.

create or replace function public.reorder_categories(ordered_ids uuid[])
returns void
language plpgsql
set search_path = ''
as $$
begin
  if not (select public.is_admin()) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  update public.categories c
  set display_order = o.position
  from unnest(ordered_ids) with ordinality as o(id, position)
  where c.id = o.id;
end;
$$;

create or replace function public.reorder_project_media(
  target_project_id uuid,
  ordered_ids uuid[]
)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if not (select public.is_admin()) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  update public.project_media m
  set display_order = o.position
  from unnest(ordered_ids) with ordinality as o(id, position)
  where m.id = o.id
    and m.project_id = target_project_id;
end;
$$;

revoke all on function public.reorder_categories(uuid[]) from public, anon;
revoke all on function public.reorder_project_media(uuid, uuid[]) from public, anon;
grant execute on function public.reorder_categories(uuid[]) to authenticated;
grant execute on function public.reorder_project_media(uuid, uuid[]) to authenticated;

-- Portfolio categories defined in the ORO WORKS brief. Safe to re-run.
insert into public.categories (name, slug, display_order) values
  ('Branding & Logo Design', 'branding-logo-design', 1),
  ('Website Development', 'website-development', 2),
  ('Social Media Designs', 'social-media-designs', 3),
  ('Digital Marketing', 'digital-marketing', 4),
  ('Content', 'content', 5)
on conflict (slug) do nothing;
