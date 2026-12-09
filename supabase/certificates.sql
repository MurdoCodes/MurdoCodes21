-- Certificates: run once in the Supabase SQL editor, after schema.sql
-- (it reuses public.is_admin() and admin_allowlist from that file).

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  issuer text not null default '',
  issued_on date,
  credential_url text,
  group_name text not null default '',   -- e.g. "Google AI Professional Certificate"
  is_program boolean not null default false, -- the program/specialization certificate that heads its group
  image_path text not null,          -- a path in the "certificates" bucket, or a site path such as /certificates/x.webp
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- For tables created by an earlier version of this file.
alter table public.certificates add column if not exists group_name text not null default '';
alter table public.certificates add column if not exists is_program boolean not null default false;

alter table public.certificates enable row level security;

drop policy if exists "public read certificates" on public.certificates;
create policy "public read certificates"
  on public.certificates
  for select
  to anon, authenticated
  using (true);

drop policy if exists "admin write certificates" on public.certificates;
create policy "admin write certificates"
  on public.certificates
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.set_certificates_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists certificates_updated_at on public.certificates;
create trigger certificates_updated_at
  before update on public.certificates
  for each row
  execute function public.set_certificates_updated_at();

-- Storage bucket for the images. Public, so the site can show them by URL.
-- 5 MB per file, images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'certificates',
  'certificates',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/avif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Only the admin can upload, replace or delete files in the bucket.
drop policy if exists "admin read certificate files" on storage.objects;
create policy "admin read certificate files"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'certificates' and public.is_admin());

drop policy if exists "admin upload certificate files" on storage.objects;
create policy "admin upload certificate files"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'certificates' and public.is_admin());

drop policy if exists "admin update certificate files" on storage.objects;
create policy "admin update certificate files"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'certificates' and public.is_admin())
  with check (bucket_id = 'certificates' and public.is_admin());

drop policy if exists "admin delete certificate files" on storage.objects;
create policy "admin delete certificate files"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'certificates' and public.is_admin());
