-- Row Level Security. Ejecutar después de schema.sql.
-- 'administrador' no se puede asignar desde el navegador; promover perfiles desde Supabase Dashboard.

create or replace function private.has_any_role(allowed_roles text[])
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = any (allowed_roles)
  );
$$;
revoke all on function private.has_any_role(text[]) from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.has_any_role(text[]) to anon, authenticated;

create or replace function private.create_patient_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role, phone, birth_date)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    'paciente',
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    case
      when (new.raw_user_meta_data ->> 'birth_date') ~ '^\d{4}-\d{2}-\d{2}$'
      then (new.raw_user_meta_data ->> 'birth_date')::date
      else null
    end
  )
  on conflict (id) do nothing;
  insert into public.public_profiles (user_id) values (new.id) on conflict (user_id) do nothing;
  insert into public.patient_private_details (patient_id) values (new.id) on conflict (patient_id) do nothing;
  insert into public.patient_medical_details (patient_id) values (new.id) on conflict (patient_id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile after insert on auth.users
  for each row execute function private.create_patient_profile();

create or replace function private.prevent_client_role_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is not null and not private.has_any_role(array['administrador']) then
    if tg_op = 'INSERT' and new.role <> 'paciente' then
      raise exception 'El rol inicial solo puede ser paciente';
    end if;
    if tg_op = 'UPDATE' and new.role is distinct from old.role then
      raise exception 'Solo un administrador puede cambiar roles';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists prevent_client_profile_role_change on public.profiles;
create trigger prevent_client_profile_role_change before insert or update of role on public.profiles
  for each row execute function private.prevent_client_role_change();

create or replace function private.protect_patient_appointment_update()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is not null
     and old.patient_id = auth.uid()
     and not private.has_any_role(array['moderador','administrador']) then
    if (to_jsonb(new) - array['status','patient_notes','survey','survey_dismissed','updated_at'])
       is distinct from
       (to_jsonb(old) - array['status','patient_notes','survey','survey_dismissed','updated_at']) then
      raise exception 'Para reprogramar, solicita un nuevo horario mediante el flujo de citas';
    end if;
    if new.status not in ('pendiente','cancelada') then
      raise exception 'El paciente solo puede cancelar una cita pendiente';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists protect_patient_appointment_update on public.appointments;
create trigger protect_patient_appointment_update before update on public.appointments
  for each row execute function private.protect_patient_appointment_update();

-- RLS está habilitado en cada tabla de la aplicación.
alter table public.profiles enable row level security;
alter table public.public_profiles enable row level security;
alter table public.patient_private_details enable row level security;
alter table public.patient_medical_details enable row level security;
alter table public.site_settings enable row level security;
alter table public.admin_settings enable row level security;
alter table public.clinic_hours enable row level security;
alter table public.services enable row level security;
alter table public.doctors enable row level security;
alter table public.doctor_hours enable row level security;
alter table public.appointments enable row level security;
alter table public.appointment_waitlist enable row level security;
alter table public.reviews enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.comments enable row level security;
alter table public.reports enable row level security;
alter table public.user_photos enable row level security;
alter table public.coupons enable row level security;
alter table public.patient_coupons enable row level security;
alter table public.referrals enable row level security;
alter table public.promotions enable row level security;
alter table public.promotion_partners enable row level security;
alter table public.blog_posts enable row level security;
alter table public.faqs enable row level security;
alter table public.payments enable row level security;
alter table public.clinical_records enable row level security;
alter table public.clinical_staff_notes enable row level security;
alter table public.odontogram_teeth enable row level security;
alter table public.tooth_history enable row level security;
alter table public.treatment_plans enable row level security;
alter table public.treatment_plan_items enable row level security;
alter table public.clinical_prescriptions enable row level security;
alter table public.clinical_attachments enable row level security;
alter table public.inventory_items enable row level security;
alter table public.moderation_terms enable row level security;
alter table public.contact_messages enable row level security;
alter table public.audit_logs enable row level security;
alter table public.notifications enable row level security;
alter table public.before_after_cases enable row level security;
alter table public.gallery_items enable row level security;
alter table public.chatbot_rules enable row level security;

-- Perfil privado; la tabla separada permite exponer solo los campos de public_profiles.
drop policy if exists profiles_read_self_or_staff on public.profiles;
create policy profiles_read_self_or_staff on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']));
drop policy if exists profiles_insert_self_patient on public.profiles;
create policy profiles_insert_self_patient on public.profiles for insert to authenticated
  with check (id = (select auth.uid()) and role = 'paciente');
drop policy if exists profiles_update_self_or_admin on public.profiles;
create policy profiles_update_self_or_admin on public.profiles for update to authenticated
  using (id = (select auth.uid()) or private.has_any_role(array['administrador']))
  with check (id = (select auth.uid()) or private.has_any_role(array['administrador']));

drop policy if exists public_profiles_read_visible on public.public_profiles;
create policy public_profiles_read_visible on public.public_profiles for select to anon, authenticated
  using (is_public or user_id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']));
drop policy if exists public_profiles_insert_self on public.public_profiles;
create policy public_profiles_insert_self on public.public_profiles for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists public_profiles_update_self_or_admin on public.public_profiles;
create policy public_profiles_update_self_or_admin on public.public_profiles for update to authenticated
  using (user_id = (select auth.uid()) or private.has_any_role(array['administrador']))
  with check (user_id = (select auth.uid()) or private.has_any_role(array['administrador']));

drop policy if exists patient_private_read_owner_or_staff on public.patient_private_details;
create policy patient_private_read_owner_or_staff on public.patient_private_details for select to authenticated
  using (patient_id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']));
drop policy if exists patient_private_write_owner_or_staff on public.patient_private_details;
create policy patient_private_write_owner_or_staff on public.patient_private_details for all to authenticated
  using (patient_id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']))
  with check (patient_id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']));
drop policy if exists patient_medical_read_owner_or_staff on public.patient_medical_details;
create policy patient_medical_read_owner_or_staff on public.patient_medical_details for select to authenticated
  using (patient_id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']));
drop policy if exists patient_medical_write_owner_or_staff on public.patient_medical_details;
create policy patient_medical_write_owner_or_staff on public.patient_medical_details for all to authenticated
  using (patient_id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']))
  with check (patient_id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']));

-- Configuración pública solo lectura y escritura de administración.
drop policy if exists site_settings_public_read on public.site_settings;
create policy site_settings_public_read on public.site_settings for select to anon, authenticated using (true);
drop policy if exists site_settings_admin_write on public.site_settings;
create policy site_settings_admin_write on public.site_settings for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));
drop policy if exists admin_settings_admin_only on public.admin_settings;
create policy admin_settings_admin_only on public.admin_settings for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));
drop policy if exists clinic_hours_public_read on public.clinic_hours;
create policy clinic_hours_public_read on public.clinic_hours for select to anon, authenticated using (true);
drop policy if exists clinic_hours_admin_write on public.clinic_hours;
create policy clinic_hours_admin_write on public.clinic_hours for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));

drop policy if exists services_public_read on public.services;
create policy services_public_read on public.services for select to anon, authenticated using (is_active);
drop policy if exists services_admin_write on public.services;
create policy services_admin_write on public.services for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));
drop policy if exists doctors_public_read on public.doctors;
create policy doctors_public_read on public.doctors for select to anon, authenticated using (is_active);
drop policy if exists doctors_admin_write on public.doctors;
create policy doctors_admin_write on public.doctors for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));
drop policy if exists doctor_hours_public_read on public.doctor_hours;
create policy doctor_hours_public_read on public.doctor_hours for select to anon, authenticated using (true);
drop policy if exists doctor_hours_admin_write on public.doctor_hours;
create policy doctor_hours_admin_write on public.doctor_hours for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));
drop policy if exists blog_public_read on public.blog_posts;
create policy blog_public_read on public.blog_posts for select to anon, authenticated
  using (status = 'publicada' and published_at <= now());
drop policy if exists blog_admin_write on public.blog_posts;
create policy blog_admin_write on public.blog_posts for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));
drop policy if exists faqs_public_read on public.faqs;
create policy faqs_public_read on public.faqs for select to anon, authenticated using (is_active);
drop policy if exists faqs_admin_write on public.faqs;
create policy faqs_admin_write on public.faqs for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));
drop policy if exists promos_public_read on public.promotions;
create policy promos_public_read on public.promotions for select to anon, authenticated
  using (is_active and (starts_on is null or starts_on <= current_date) and (expires_on is null or expires_on >= current_date));
drop policy if exists promos_admin_write on public.promotions;
create policy promos_admin_write on public.promotions for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));
drop policy if exists partners_public_read on public.promotion_partners;
create policy partners_public_read on public.promotion_partners for select to anon, authenticated using (is_active);
drop policy if exists partners_admin_write on public.promotion_partners;
create policy partners_admin_write on public.promotion_partners for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));
drop policy if exists before_after_public_read on public.before_after_cases;
create policy before_after_public_read on public.before_after_cases for select to anon, authenticated using (is_active);
drop policy if exists before_after_admin_write on public.before_after_cases;
create policy before_after_admin_write on public.before_after_cases for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));
drop policy if exists gallery_public_read on public.gallery_items;
create policy gallery_public_read on public.gallery_items for select to anon, authenticated using (is_active);
drop policy if exists gallery_admin_write on public.gallery_items;
create policy gallery_admin_write on public.gallery_items for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));
drop policy if exists chatbot_active_public_read on public.chatbot_rules;
create policy chatbot_active_public_read on public.chatbot_rules for select to anon, authenticated using (is_active);
drop policy if exists chatbot_admin_write on public.chatbot_rules;
create policy chatbot_admin_write on public.chatbot_rules for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));

-- Citas: pacientes leen y solicitan las propias, y solo cancelan una cita pendiente.
drop policy if exists appointments_read_owner_or_staff on public.appointments;
create policy appointments_read_owner_or_staff on public.appointments for select to authenticated
  using (patient_id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']));
drop policy if exists appointments_insert_own_pending on public.appointments;
create policy appointments_insert_own_pending on public.appointments for insert to authenticated
  with check (patient_id = (select auth.uid()) and status = 'pendiente');
drop policy if exists appointments_cancel_own_pending on public.appointments;
create policy appointments_cancel_own_pending on public.appointments for update to authenticated
  using (patient_id = (select auth.uid()) and status = 'pendiente')
  with check (patient_id = (select auth.uid()) and status in ('pendiente','cancelada'));
drop policy if exists appointments_staff_manage on public.appointments;
create policy appointments_staff_manage on public.appointments for all to authenticated
  using (private.has_any_role(array['moderador','administrador']))
  with check (private.has_any_role(array['moderador','administrador']));

drop policy if exists waitlist_read_owner_or_staff on public.appointment_waitlist;
create policy waitlist_read_owner_or_staff on public.appointment_waitlist for select to authenticated
  using (patient_id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']));
drop policy if exists waitlist_insert_own on public.appointment_waitlist;
create policy waitlist_insert_own on public.appointment_waitlist for insert to authenticated
  with check (patient_id = (select auth.uid()));
drop policy if exists waitlist_staff_manage on public.appointment_waitlist;
create policy waitlist_staff_manage on public.appointment_waitlist for all to authenticated
  using (private.has_any_role(array['moderador','administrador']))
  with check (private.has_any_role(array['moderador','administrador']));

-- Reseñas se insertan como pendientes; solo moderadores y administradores moderan.
drop policy if exists reviews_public_approved_read on public.reviews;
create policy reviews_public_approved_read on public.reviews for select to anon, authenticated using (status = 'aprobada');
drop policy if exists reviews_owner_read on public.reviews;
create policy reviews_owner_read on public.reviews for select to authenticated using (author_id = (select auth.uid()));
drop policy if exists reviews_owner_insert_pending on public.reviews;
create policy reviews_owner_insert_pending on public.reviews for insert to authenticated
  with check (author_id = (select auth.uid()) and status = 'pendiente');
drop policy if exists reviews_owner_update_pending on public.reviews;
create policy reviews_owner_update_pending on public.reviews for update to authenticated
  using (author_id = (select auth.uid()) and status = 'pendiente')
  with check (author_id = (select auth.uid()) and status = 'pendiente');
drop policy if exists reviews_staff_manage on public.reviews;
create policy reviews_staff_manage on public.reviews for all to authenticated
  using (private.has_any_role(array['moderador','administrador']))
  with check (private.has_any_role(array['moderador','administrador']));

drop policy if exists posts_public_approved_read on public.posts;
create policy posts_public_approved_read on public.posts for select to anon, authenticated
  using (status = 'aprobada' and privacy = 'publica');
drop policy if exists posts_owner_read on public.posts;
create policy posts_owner_read on public.posts for select to authenticated using (author_id = (select auth.uid()));
drop policy if exists posts_owner_insert on public.posts;
create policy posts_owner_insert on public.posts for insert to authenticated
  with check (author_id = (select auth.uid()) and not clinic_post and status in ('pendiente','borrador'));
drop policy if exists posts_owner_update_pending on public.posts;
create policy posts_owner_update_pending on public.posts for update to authenticated
  using (author_id = (select auth.uid()) and status in ('pendiente','borrador'))
  with check (author_id = (select auth.uid()) and not clinic_post and status in ('pendiente','borrador'));
drop policy if exists posts_owner_delete_pending on public.posts;
create policy posts_owner_delete_pending on public.posts for delete to authenticated
  using (author_id = (select auth.uid()) and status in ('pendiente','borrador'));
drop policy if exists posts_staff_manage on public.posts;
create policy posts_staff_manage on public.posts for all to authenticated
  using (private.has_any_role(array['moderador','administrador']))
  with check (private.has_any_role(array['moderador','administrador']));

drop policy if exists likes_read_public_posts on public.post_likes;
create policy likes_read_public_posts on public.post_likes for select to anon, authenticated
  using (exists (select 1 from public.posts p where p.id = post_id and p.status = 'aprobada' and p.privacy = 'publica'));
drop policy if exists likes_insert_self on public.post_likes;
create policy likes_insert_self on public.post_likes for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists likes_delete_self on public.post_likes;
create policy likes_delete_self on public.post_likes for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists comments_public_approved_read on public.comments;
create policy comments_public_approved_read on public.comments for select to anon, authenticated
  using (status = 'aprobada' and exists (select 1 from public.posts p where p.id = post_id and p.status = 'aprobada' and p.privacy = 'publica'));
drop policy if exists comments_owner_read on public.comments;
create policy comments_owner_read on public.comments for select to authenticated using (author_id = (select auth.uid()));
drop policy if exists comments_owner_insert_pending on public.comments;
create policy comments_owner_insert_pending on public.comments for insert to authenticated
  with check (author_id = (select auth.uid()) and status = 'pendiente');
drop policy if exists comments_owner_update_pending on public.comments;
create policy comments_owner_update_pending on public.comments for update to authenticated
  using (author_id = (select auth.uid()) and status = 'pendiente')
  with check (author_id = (select auth.uid()) and status = 'pendiente');
drop policy if exists comments_owner_delete_pending on public.comments;
create policy comments_owner_delete_pending on public.comments for delete to authenticated
  using (author_id = (select auth.uid()) and status = 'pendiente');
drop policy if exists comments_staff_manage on public.comments;
create policy comments_staff_manage on public.comments for all to authenticated
  using (private.has_any_role(array['moderador','administrador']))
  with check (private.has_any_role(array['moderador','administrador']));

drop policy if exists reports_owner_read on public.reports;
create policy reports_owner_read on public.reports for select to authenticated using (reporter_id = (select auth.uid()));
drop policy if exists reports_owner_insert on public.reports;
create policy reports_owner_insert on public.reports for insert to authenticated with check (reporter_id = (select auth.uid()));
drop policy if exists reports_staff_manage on public.reports;
create policy reports_staff_manage on public.reports for all to authenticated
  using (private.has_any_role(array['moderador','administrador']))
  with check (private.has_any_role(array['moderador','administrador']));

drop policy if exists photos_public_read on public.user_photos;
create policy photos_public_read on public.user_photos for select to anon, authenticated using (is_public);
drop policy if exists photos_owner_read on public.user_photos;
create policy photos_owner_read on public.user_photos for select to authenticated using (owner_id = (select auth.uid()));
drop policy if exists photos_owner_insert on public.user_photos;
create policy photos_owner_insert on public.user_photos for insert to authenticated with check (owner_id = (select auth.uid()));
drop policy if exists photos_owner_update on public.user_photos;
create policy photos_owner_update on public.user_photos for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
drop policy if exists photos_owner_delete on public.user_photos;
create policy photos_owner_delete on public.user_photos for delete to authenticated using (owner_id = (select auth.uid()));
drop policy if exists photos_admin_manage on public.user_photos;
create policy photos_admin_manage on public.user_photos for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));

drop policy if exists coupons_public_active_read on public.coupons;
create policy coupons_public_active_read on public.coupons for select to anon, authenticated
  using (is_active and (expires_at is null or expires_at >= current_date));
drop policy if exists coupons_admin_manage on public.coupons;
create policy coupons_admin_manage on public.coupons for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));
drop policy if exists patient_coupons_owner_read on public.patient_coupons;
create policy patient_coupons_owner_read on public.patient_coupons for select to authenticated
  using (patient_id = (select auth.uid()) or private.has_any_role(array['administrador']));
drop policy if exists patient_coupons_admin_manage on public.patient_coupons;
create policy patient_coupons_admin_manage on public.patient_coupons for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));
drop policy if exists referrals_owner_read on public.referrals;
create policy referrals_owner_read on public.referrals for select to authenticated
  using (referrer_id = (select auth.uid()) or private.has_any_role(array['administrador']));
drop policy if exists referrals_owner_insert on public.referrals;
create policy referrals_owner_insert on public.referrals for insert to authenticated with check (referrer_id = (select auth.uid()));

drop policy if exists payments_owner_read on public.payments;
create policy payments_owner_read on public.payments for select to authenticated
  using (patient_id = (select auth.uid()) or private.has_any_role(array['administrador']));
drop policy if exists payments_admin_manage on public.payments;
create policy payments_admin_manage on public.payments for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));

-- Historia clínica y odontograma: el paciente dueño puede leer; solo personal autorizado escribe notas clínicas.
drop policy if exists clinical_read_owner_or_staff on public.clinical_records;
create policy clinical_read_owner_or_staff on public.clinical_records for select to authenticated
  using (patient_id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']));
drop policy if exists clinical_staff_write on public.clinical_records;
create policy clinical_staff_write on public.clinical_records for all to authenticated
  using (private.has_any_role(array['moderador','administrador']))
  with check (private.has_any_role(array['moderador','administrador']));
drop policy if exists clinical_staff_notes_staff_only on public.clinical_staff_notes;
create policy clinical_staff_notes_staff_only on public.clinical_staff_notes for all to authenticated
  using (private.has_any_role(array['moderador','administrador']))
  with check (private.has_any_role(array['moderador','administrador']));
drop policy if exists odontogram_read_owner_or_staff on public.odontogram_teeth;
create policy odontogram_read_owner_or_staff on public.odontogram_teeth for select to authenticated
  using (exists (select 1 from public.clinical_records r where r.id = clinical_record_id and (r.patient_id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']))));
drop policy if exists odontogram_staff_write on public.odontogram_teeth;
create policy odontogram_staff_write on public.odontogram_teeth for all to authenticated
  using (private.has_any_role(array['moderador','administrador']))
  with check (private.has_any_role(array['moderador','administrador']));
drop policy if exists tooth_history_read_owner_or_staff on public.tooth_history;
create policy tooth_history_read_owner_or_staff on public.tooth_history for select to authenticated
  using (exists (select 1 from public.clinical_records r where r.id = clinical_record_id and (r.patient_id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']))));
drop policy if exists tooth_history_staff_write on public.tooth_history;
create policy tooth_history_staff_write on public.tooth_history for all to authenticated
  using (private.has_any_role(array['moderador','administrador']))
  with check (private.has_any_role(array['moderador','administrador']));
drop policy if exists plans_read_owner_or_staff on public.treatment_plans;
create policy plans_read_owner_or_staff on public.treatment_plans for select to authenticated
  using (exists (select 1 from public.clinical_records r where r.id = clinical_record_id and (r.patient_id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']))));
drop policy if exists plans_staff_write on public.treatment_plans;
create policy plans_staff_write on public.treatment_plans for all to authenticated
  using (private.has_any_role(array['moderador','administrador']))
  with check (private.has_any_role(array['moderador','administrador']));
drop policy if exists plan_items_read_owner_or_staff on public.treatment_plan_items;
create policy plan_items_read_owner_or_staff on public.treatment_plan_items for select to authenticated
  using (exists (select 1 from public.treatment_plans p join public.clinical_records r on r.id = p.clinical_record_id where p.id = plan_id and (r.patient_id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']))));
drop policy if exists plan_items_staff_write on public.treatment_plan_items;
create policy plan_items_staff_write on public.treatment_plan_items for all to authenticated
  using (private.has_any_role(array['moderador','administrador']))
  with check (private.has_any_role(array['moderador','administrador']));
drop policy if exists prescriptions_read_owner_or_staff on public.clinical_prescriptions;
create policy prescriptions_read_owner_or_staff on public.clinical_prescriptions for select to authenticated
  using (exists (select 1 from public.clinical_records r where r.id = clinical_record_id and (r.patient_id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']))));
drop policy if exists prescriptions_staff_write on public.clinical_prescriptions;
create policy prescriptions_staff_write on public.clinical_prescriptions for all to authenticated
  using (private.has_any_role(array['moderador','administrador']))
  with check (private.has_any_role(array['moderador','administrador']));
drop policy if exists attachments_read_owner_or_staff on public.clinical_attachments;
create policy attachments_read_owner_or_staff on public.clinical_attachments for select to authenticated
  using (exists (select 1 from public.clinical_records r where r.id = clinical_record_id and (r.patient_id = (select auth.uid()) or private.has_any_role(array['moderador','administrador']))));
drop policy if exists attachments_staff_manage on public.clinical_attachments;
create policy attachments_staff_manage on public.clinical_attachments for all to authenticated
  using (private.has_any_role(array['moderador','administrador']))
  with check (private.has_any_role(array['moderador','administrador']));

drop policy if exists inventory_admin_only on public.inventory_items;
create policy inventory_admin_only on public.inventory_items for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));
drop policy if exists moderation_terms_public_read on public.moderation_terms;
create policy moderation_terms_public_read on public.moderation_terms for select to anon, authenticated using (is_active);
drop policy if exists moderation_terms_admin_manage on public.moderation_terms;
create policy moderation_terms_admin_manage on public.moderation_terms for all to authenticated
  using (private.has_any_role(array['administrador'])) with check (private.has_any_role(array['administrador']));
drop policy if exists messages_public_insert on public.contact_messages;
create policy messages_public_insert on public.contact_messages for insert to anon, authenticated
  with check (status = 'nuevo' and (sender_id is null or sender_id = (select auth.uid())));
drop policy if exists messages_staff_read on public.contact_messages;
create policy messages_staff_read on public.contact_messages for select to authenticated
  using (private.has_any_role(array['moderador','administrador']));
drop policy if exists messages_staff_manage on public.contact_messages;
create policy messages_staff_manage on public.contact_messages for update to authenticated
  using (private.has_any_role(array['moderador','administrador']))
  with check (private.has_any_role(array['moderador','administrador']));
drop policy if exists messages_admin_delete on public.contact_messages;
create policy messages_admin_delete on public.contact_messages for delete to authenticated
  using (private.has_any_role(array['administrador']));

-- Bitácora: insertable y consultable por personal, sin UPDATE ni DELETE.
drop policy if exists audit_staff_read on public.audit_logs;
create policy audit_staff_read on public.audit_logs for select to authenticated
  using (private.has_any_role(array['moderador','administrador']));
drop policy if exists audit_authenticated_insert_self on public.audit_logs;
create policy audit_authenticated_insert_self on public.audit_logs for insert to authenticated
  with check (actor_id = (select auth.uid()));
revoke update, delete on public.audit_logs from anon, authenticated;

drop policy if exists notifications_owner_read on public.notifications;
create policy notifications_owner_read on public.notifications for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists notifications_staff_insert on public.notifications;
create policy notifications_staff_insert on public.notifications for insert to authenticated
  with check (private.has_any_role(array['moderador','administrador']));
drop policy if exists notifications_owner_update on public.notifications;
create policy notifications_owner_update on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists notifications_staff_manage on public.notifications;
create policy notifications_staff_manage on public.notifications for all to authenticated
  using (private.has_any_role(array['moderador','administrador']))
  with check (private.has_any_role(array['moderador','administrador']));

-- Privilegios: RLS determina qué filas toca cada rol.
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
grant insert on public.contact_messages to anon;
grant insert, select on public.audit_logs to authenticated;
revoke update, delete on public.audit_logs from anon, authenticated;
revoke update on public.notifications from authenticated;
grant update (is_read) on public.notifications to authenticated;
revoke select on public.public_profiles from anon, authenticated;
-- La proyección pública se define en supabase/fix-views.sql.

-- Storage: MIME y tamaño se verifican en el bucket; autorización por ruta y rol.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('profile-photos','profile-photos',true,5242880,array['image/jpeg','image/png','image/webp']),
  ('profile-covers','profile-covers',true,10485760,array['image/jpeg','image/png','image/webp']),
  ('clinic-gallery','clinic-gallery',true,10485760,array['image/jpeg','image/png','image/webp']),
  ('clinical-files','clinical-files',false,26214400,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists storage_public_images_read on storage.objects;
create policy storage_public_images_read on storage.objects for select to anon, authenticated
  using (bucket_id in ('profile-photos','profile-covers','clinic-gallery'));
drop policy if exists storage_owner_avatar_insert on storage.objects;
create policy storage_owner_avatar_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists storage_owner_avatar_update on storage.objects;
create policy storage_owner_avatar_update on storage.objects for update to authenticated
  using (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists storage_owner_avatar_delete on storage.objects;
create policy storage_owner_avatar_delete on storage.objects for delete to authenticated
  using (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists storage_owner_cover_insert on storage.objects;
create policy storage_owner_cover_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-covers' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists storage_owner_cover_update on storage.objects;
create policy storage_owner_cover_update on storage.objects for update to authenticated
  using (bucket_id = 'profile-covers' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'profile-covers' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists storage_owner_cover_delete on storage.objects;
create policy storage_owner_cover_delete on storage.objects for delete to authenticated
  using (bucket_id = 'profile-covers' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists storage_gallery_admin_insert on storage.objects;
create policy storage_gallery_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'clinic-gallery' and private.has_any_role(array['administrador']));
drop policy if exists storage_gallery_admin_update on storage.objects;
create policy storage_gallery_admin_update on storage.objects for update to authenticated
  using (bucket_id = 'clinic-gallery' and private.has_any_role(array['administrador']))
  with check (bucket_id = 'clinic-gallery' and private.has_any_role(array['administrador']));
drop policy if exists storage_gallery_admin_delete on storage.objects;
create policy storage_gallery_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'clinic-gallery' and private.has_any_role(array['administrador']));
drop policy if exists storage_clinical_read_owner_or_staff on storage.objects;
create policy storage_clinical_read_owner_or_staff on storage.objects for select to authenticated
  using (bucket_id = 'clinical-files' and ((storage.foldername(name))[1] = (select auth.uid())::text or private.has_any_role(array['moderador','administrador'])));
drop policy if exists storage_clinical_insert_owner_or_staff on storage.objects;
create policy storage_clinical_insert_owner_or_staff on storage.objects for insert to authenticated
  with check (bucket_id = 'clinical-files' and ((storage.foldername(name))[1] = (select auth.uid())::text or private.has_any_role(array['moderador','administrador'])));
drop policy if exists storage_clinical_update_staff on storage.objects;
create policy storage_clinical_update_staff on storage.objects for update to authenticated
  using (bucket_id = 'clinical-files' and private.has_any_role(array['moderador','administrador']))
  with check (bucket_id = 'clinical-files' and private.has_any_role(array['moderador','administrador']));
drop policy if exists storage_clinical_delete_staff on storage.objects;
create policy storage_clinical_delete_staff on storage.objects for delete to authenticated
  using (bucket_id = 'clinical-files' and private.has_any_role(array['moderador','administrador']));

