-- Parche idempotente para endurecer la lectura de perfiles públicos.
-- Ejecutar después de schema.sql y policies.sql. No crea ni modifica tablas.

drop view if exists public.public_profile_directory;

create or replace view public.public_profiles_view
with (security_barrier = true, security_invoker = false) as
select
  p.id,
  p.full_name as nombre,
  p.avatar_path,
  p.cover_path,
  case when pp.visibility ->> 'bio' = 'publica' then pp.bio end as biografia_publica
from public.public_profiles pp
join public.profiles p on p.id = pp.user_id
where pp.is_public is true
  and p.suspended is false
  and (p.suspended_until is null or p.suspended_until <= now());

-- Visitantes solo leen la proyección segura; las consultas privadas usan las tablas y sus RLS.
revoke all privileges on table public.profiles from public, anon;
grant select on table public.profiles to authenticated;

revoke all privileges on table public.public_profiles from public, anon, authenticated;
grant select, insert, update on table public.public_profiles to authenticated;

revoke all privileges on table public.public_profiles_view from public, anon, authenticated;
grant select on table public.public_profiles_view to anon, authenticated;

-- Las tablas base quedan disponibles solo para lecturas privadas autenticadas bajo RLS.
drop policy if exists public_profiles_read_visible on public.public_profiles;
create policy public_profiles_owner_or_staff_read on public.public_profiles for select to authenticated
  using (user_id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']));
