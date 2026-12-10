-- HITO MEMORY: ejecutar en Supabase > SQL Editor.
-- 1) Crear tablas
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  number text default '001',
  slug text not null unique,
  event_date date,
  location text default 'MALLORCA',
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  storage_path text not null unique,
  caption text,
  created_at timestamptz not null default now()
);

-- Perfil para identificar a la cuenta administradora.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.events enable row level security;
alter table public.photos enable row level security;
alter table public.admin_users enable row level security;

-- Lectura pública SOLO de eventos publicados y sus fotografías.
drop policy if exists "Public can read published events" on public.events;
create policy "Public can read published events" on public.events
for select using (published = true or exists (
  select 1 from public.admin_users where user_id = auth.uid()
));

drop policy if exists "Admins manage events" on public.events;
create policy "Admins manage events" on public.events
for all to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid()))
with check (exists (select 1 from public.admin_users where user_id = auth.uid()));

drop policy if exists "Public can read photos of published events" on public.photos;
create policy "Public can read photos of published events" on public.photos
for select using (exists (
  select 1 from public.events e
  where e.id = photos.event_id and e.published = true
) or exists (
  select 1 from public.admin_users where user_id = auth.uid()
));

drop policy if exists "Admins manage photos" on public.photos;
create policy "Admins manage photos" on public.photos
for all to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid()))
with check (exists (select 1 from public.admin_users where user_id = auth.uid()));

-- Nadie puede consultar o modificar la lista de administradores desde el cliente.
drop policy if exists "Admins can read own admin record" on public.admin_users;
create policy "Admins can read own admin record" on public.admin_users
for select to authenticated using (user_id = auth.uid());

-- Bucket público: los visitantes pueden ver fotos; solo administradores suben/borran.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-photos', 'event-photos', true, 15728640,
        array['image/jpeg','image/png','image/webp','image/gif','image/avif'])
on conflict (id) do update set public = true, file_size_limit = 15728640,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/avif'];

drop policy if exists "Public can view event photos" on storage.objects;
create policy "Public can view event photos" on storage.objects
for select using (bucket_id = 'event-photos');

drop policy if exists "Admins upload event photos" on storage.objects;
create policy "Admins upload event photos" on storage.objects
for insert to authenticated with check (
  bucket_id = 'event-photos' and exists (
    select 1 from public.admin_users where user_id = auth.uid()
  )
);

drop policy if exists "Admins delete event photos" on storage.objects;
create policy "Admins delete event photos" on storage.objects
for delete to authenticated using (
  bucket_id = 'event-photos' and exists (
    select 1 from public.admin_users where user_id = auth.uid()
  )
);
