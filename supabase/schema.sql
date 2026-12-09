-- Run once in the Supabase SQL editor.
-- Then add your admin email (the same address as ADMIN_EMAIL in .env):
--
--   insert into public.admin_allowlist (email)
--   values ('you@example.com')
--   on conflict (email) do nothing;

create table if not exists public.admin_allowlist (
  email text primary key
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  image text not null default '',
  image_position text not null default '50% 50%',
  summary text not null default '',
  problem text not null default '',
  role text not null default '',
  outcome text not null default '',
  stack text[] not null default '{}',
  highlights text[] not null default '{}',
  features text[] not null default '{}',
  live_url text,
  code_url text,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- For tables created by an earlier version of this file.
alter table public.projects add column if not exists image_position text not null default '50% 50%';

alter table public.admin_allowlist enable row level security;
alter table public.projects enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_allowlist
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

drop policy if exists "public read projects" on public.projects;
create policy "public read projects"
  on public.projects
  for select
  to anon, authenticated
  using (true);

drop policy if exists "admin write projects" on public.projects;
create policy "admin write projects"
  on public.projects
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.set_projects_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists projects_updated_at on public.projects;
create trigger projects_updated_at
  before update on public.projects
  for each row
  execute function public.set_projects_updated_at();
