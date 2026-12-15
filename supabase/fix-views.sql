-- Parche idempotente para endurecer la lectura de perfiles públicos sin vistas SECURITY DEFINER.
-- Ejecutar después de schema.sql y policies.sql. No crea ni modifica tablas.

drop view if exists public.public_profile_directory;
drop view if exists public.public_profiles_view;

create or replace function public.get_public_profile(p_profile_id uuid)
returns table (
  id uuid,
  nombre text,
  avatar_path text,
  cover_path text,
  biografia_publica text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    p.full_name as nombre,
    p.avatar_path,
    p.cover_path,
    case when pp.visibility ->> 'bio' = 'publica' then pp.bio end as biografia_publica
  from public.public_profiles pp
  join public.profiles p on p.id = pp.user_id
  where p.id = p_profile_id
    and pp.is_public is true
    and (p.suspended is false or (p.suspended_until is not null and p.suspended_until <= now()))
  limit 1;
$$;

revoke all on function public.get_public_profile(uuid) from public;
grant execute on function public.get_public_profile(uuid) to anon, authenticated;

-- Visitantes solo leen la proyección segura vía RPC; las consultas privadas usan las tablas y sus RLS.
revoke all privileges on table public.profiles from public, anon;
grant select on table public.profiles to authenticated;

revoke all privileges on table public.public_profiles from public, anon, authenticated;
grant select, insert, update on table public.public_profiles to authenticated;

-- Las tablas base quedan disponibles solo para lecturas privadas autenticadas bajo RLS.
drop policy if exists public_profiles_read_visible on public.public_profiles;
drop policy if exists public_profiles_owner_or_staff_read on public.public_profiles;
create policy public_profiles_owner_or_staff_read on public.public_profiles for select to authenticated
  using (user_id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']));
