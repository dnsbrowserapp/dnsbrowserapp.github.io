-- DNS Browser Apps marketplace schema (Supabase SQL Editor)
-- Run once in the DNS Browser Cloud project.
-- Uploaded packages stay private. Public catalog visibility requires manual review.

create extension if not exists pgcrypto;

create table if not exists public.dns_browser_apps (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references auth.users(id) on delete cascade,
    name text not null check (char_length(name) between 1 and 80),
    description text not null check (char_length(description) between 1 and 500),
    version text not null check (char_length(version) between 1 and 32),
    author_name text not null default 'Miveyo user' check (char_length(author_name) <= 120),
    package_path text not null unique,
    package_size bigint not null check (package_size between 1 and 52428800),
    status text not null default 'pending' check (status in ('pending','published','rejected')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint dns_browser_apps_package_owner_path check (split_part(package_path, '/', 1) = owner_id::text)
);

create index if not exists dns_browser_apps_catalog_idx
    on public.dns_browser_apps (created_at desc) where status = 'published';
create index if not exists dns_browser_apps_owner_idx
    on public.dns_browser_apps (owner_id, created_at desc);

alter table public.dns_browser_apps enable row level security;
grant select on public.dns_browser_apps to anon, authenticated;
grant insert, update, delete on public.dns_browser_apps to authenticated;

drop policy if exists "Published apps are visible; owners can see their submissions" on public.dns_browser_apps;
create policy "Published apps are visible; owners can see their submissions"
on public.dns_browser_apps for select
using (status = 'published' or owner_id = auth.uid());

drop policy if exists "Authenticated users submit pending apps" on public.dns_browser_apps;
create policy "Authenticated users submit pending apps"
on public.dns_browser_apps for insert
to authenticated
with check (owner_id = auth.uid() and status = 'pending');

drop policy if exists "Owners can edit pending app metadata" on public.dns_browser_apps;
create policy "Owners can edit pending app metadata"
on public.dns_browser_apps for update
to authenticated
using (owner_id = auth.uid() and status = 'pending')
with check (owner_id = auth.uid() and status = 'pending');

drop policy if exists "Owners can delete pending submissions" on public.dns_browser_apps;
create policy "Owners can delete pending submissions"
on public.dns_browser_apps for delete
to authenticated
using (owner_id = auth.uid() and status = 'pending');

-- Private bucket: users can upload only under their own auth UID.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dns-browser-apps', 'dns-browser-apps', false, 52428800, array['application/zip','application/octet-stream'])
on conflict (id) do update
set public = false, file_size_limit = 52428800,
    allowed_mime_types = array['application/zip','application/octet-stream'];

drop policy if exists "Users upload their own DNS Browser app packages" on storage.objects;
create policy "Users upload their own DNS Browser app packages"
on storage.objects for insert
to authenticated
with check (
    bucket_id = 'dns-browser-apps'
    and split_part(name, '/', 1) = auth.uid()::text
);

drop policy if exists "Owners and catalog readers can fetch app packages" on storage.objects;
create policy "Owners and catalog readers can fetch app packages"
on storage.objects for select
to anon, authenticated
using (
    bucket_id = 'dns-browser-apps'
    and exists (
        select 1 from public.dns_browser_apps a
        where a.package_path = storage.objects.name
          and (a.status = 'published' or a.owner_id = auth.uid())
    )
);

drop policy if exists "Owners can remove their own DNS Browser app packages" on storage.objects;
create policy "Owners can remove their own DNS Browser app packages"
on storage.objects for delete
to authenticated
using (
    bucket_id = 'dns-browser-apps'
    and split_part(name, '/', 1) = auth.uid()::text
);

-- Publishing/rejecting is intentionally an administrator action.
-- Review a submission using its UUID, then:
-- update public.dns_browser_apps set status = 'published', updated_at = now() where id = '<app-uuid>';
-- update public.dns_browser_apps set status = 'rejected', updated_at = now() where id = '<app-uuid>';
