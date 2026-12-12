-- Esquema inicial Supabase/Postgres para Colmenares Dental.
-- Ejecutar primero en un proyecto nuevo. No incluye datos de demostración.
-- Se conservan legacy_id para relacionar registros del objeto local cds_db_v1.

create schema if not exists private;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  legacy_id text unique,
  email text not null,
  full_name text not null default '',
  role text not null default 'paciente' check (role in ('paciente', 'moderador', 'administrador')),
  phone text,
  birth_date date,
  avatar_path text,
  cover_path text,
  referral_code text unique,
  suspended boolean not null default false,
  suspended_until timestamptz,
  preferences jsonb not null default '{"wa":true,"email":true,"promo":true,"public":true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Datos que pueden mostrarse en el perfil social, separados de datos privados.
create table if not exists public.public_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  is_public boolean not null default false,
  nickname text,
  bio text not null default '',
  city text,
  job text,
  interests text,
  visibility jsonb not null default '{"bio":"publica","city":"privada","job":"privada","interests":"privada"}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.patient_private_details (
  patient_id uuid primary key references public.profiles(id) on delete cascade,
  last_name text,
  gender text,
  colony text,
  language text not null default 'Español',
  emergency_name text,
  emergency_relation text,
  emergency_phone text,
  private_data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.patient_medical_details (
  patient_id uuid primary key references public.profiles(id) on delete cascade,
  allergies text not null default '',
  medications text not null default '',
  diseases text not null default '',
  pregnant text not null default 'no',
  reason_for_visit text not null default '',
  notes text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id boolean primary key default true check (id),
  clinic_name text not null default 'Nombre del consultorio',
  logo_path text,
  favicon_path text,
  phone text,
  whatsapp text,
  email text,
  address text,
  map_url text,
  footer_about text not null default '',
  hours_text text not null default 'Horario por configurar',
  hero jsonb not null default '{"title":"Atención dental para tu bienestar","subtitle":"Personaliza este mensaje con la información de tu consultorio.","image_path":"","button_primary":"Agendar cita","button_secondary":"Llamar"}'::jsonb,
  sections jsonb not null default '{}'::jsonb,
  section_texts jsonb not null default '{}'::jsonb,
  counters jsonb not null default '[]'::jsonb,
  theme jsonb not null default '{}'::jsonb,
  social_links jsonb not null default '{}'::jsonb,
  seo jsonb not null default '{}'::jsonb,
  legal_privacy text not null default 'AVISO DE PRIVACIDAD — PLANTILLA DE EJEMPLO. Completa y revisa antes de publicar.',
  legal_terms text not null default 'TÉRMINOS Y CONDICIONES — PLANTILLA DE EJEMPLO. Completa y revisa antes de publicar.',
  legal_reviewed boolean not null default false,
  public_data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Preferencias operativas privadas: límites, módulos, moderación y seguridad.
create table if not exists public.admin_settings (
  id boolean primary key default true check (id),
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.clinic_hours (
  weekday smallint primary key check (weekday between 0 and 6),
  is_closed boolean not null default true,
  opens_at time,
  closes_at time,
  break_start time,
  break_end time,
  check (is_closed or (opens_at is not null and closes_at > opens_at))
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  name text not null,
  description text not null default '',
  icon text not null default 'fa-tooth',
  image_path text,
  price numeric(12,2) check (price is null or price >= 0),
  duration_minutes integer check (duration_minutes is null or duration_minutes > 0),
  post_care text not null default '',
  bookable boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.doctors (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  full_name text not null,
  specialty text not null default '',
  bio text not null default '',
  photo_path text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.doctor_hours (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  is_closed boolean not null default true,
  opens_at time,
  closes_at time,
  unique (doctor_id, weekday),
  check (is_closed or (opens_at is not null and closes_at > opens_at))
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  patient_id uuid not null references public.profiles(id) on delete restrict,
  service_id uuid references public.services(id) on delete set null,
  doctor_id uuid references public.doctors(id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  status text not null default 'pendiente' check (status in ('pendiente','confirmada','completada','cancelada','no_asistio')),
  patient_notes text not null default '',
  internal_notes text not null default '',
  coupon_code text,
  price_at_booking numeric(12,2) check (price_at_booking is null or price_at_booking >= 0),
  survey jsonb,
  survey_dismissed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.appointment_waitlist (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  patient_id uuid references public.profiles(id) on delete cascade,
  patient_name text not null,
  phone text not null,
  service_id uuid references public.services(id) on delete set null,
  preferred_date date not null,
  status text not null default 'pendiente' check (status in ('pendiente','contactado','atendido','cancelado')),
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  author_id uuid not null references public.profiles(id) on delete cascade,
  author_display_name text not null default '',
  author_avatar_path text,
  appointment_id uuid references public.appointments(id) on delete set null,
  rating smallint not null check (rating between 1 and 5),
  body text not null,
  status text not null default 'pendiente' check (status in ('pendiente','aprobada','rechazada')),
  featured boolean not null default false,
  moderator_reply text,
  moderator_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Los testimonios del sitio son reseñas aprobadas; no hay entidad independiente en cds_db_v1.
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  author_id uuid references public.profiles(id) on delete set null,
  author_display_name text not null default '',
  author_avatar_path text,
  clinic_post boolean not null default false,
  body text not null,
  image_path text,
  privacy text not null default 'publica' check (privacy in ('publica','privada','amigos')),
  status text not null default 'pendiente' check (status in ('borrador','pendiente','aprobada','rechazada')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (clinic_post = false or author_id is not null)
);

create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  status text not null default 'pendiente' check (status in ('pendiente','aprobada','rechazada')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('publicacion','comentario','reseña','perfil')),
  target_id text not null,
  reason text not null,
  status text not null default 'pendiente' check (status in ('pendiente','resuelto','descartado')),
  moderator_id uuid references public.profiles(id) on delete set null,
  resolution text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.user_photos (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  owner_id uuid references public.profiles(id) on delete cascade,
  storage_path text not null unique,
  description text not null default '',
  album text not null default 'personal' check (album in ('personal','consultorio')),
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  code text not null unique,
  percent_off numeric(5,2) check (percent_off is null or percent_off between 0 and 100),
  fixed_price numeric(12,2) check (fixed_price is null or fixed_price >= 0),
  expires_at date,
  max_uses integer check (max_uses is null or max_uses >= 0),
  uses integer not null default 0 check (uses >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.patient_coupons (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  coupon_id uuid references public.coupons(id) on delete set null,
  code text not null,
  percent_off numeric(5,2),
  fixed_price numeric(12,2),
  expires_at date,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.profiles(id) on delete cascade,
  referred_name text not null,
  created_at timestamptz not null default now(),
  reward text
);

create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  title text not null,
  description text not null default '',
  discount_label text not null default '',
  coupon_code text,
  starts_on date,
  expires_on date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (expires_on is null or starts_on is null or expires_on >= starts_on)
);

create table if not exists public.promotion_partners (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  title text not null,
  category text not null default '',
  body text not null,
  image_path text,
  status text not null default 'borrador' check (status in ('borrador','programada','publicada','archivada')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  question text not null,
  answer text not null,
  keywords text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  patient_id uuid not null references public.profiles(id) on delete restrict,
  appointment_id uuid references public.appointments(id) on delete set null,
  concept text not null,
  amount numeric(12,2) not null check (amount >= 0),
  method text not null default '',
  paid_on date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.clinical_records (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  patient_id uuid not null unique references public.profiles(id) on delete restrict,
  notes text not null default '',
  allergies text not null default '',
  medications text not null default '',
  diseases text not null default '',
  reason_for_visit text not null default '',
  consent_text text not null default '',
  consent_signed_at timestamptz,
  consent_signature_path text,
  extra_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.clinical_staff_notes (
  id uuid primary key default gen_random_uuid(),
  clinical_record_id uuid not null references public.clinical_records(id) on delete cascade,
  note text not null,
  author_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.odontogram_teeth (
  id uuid primary key default gen_random_uuid(),
  clinical_record_id uuid not null references public.clinical_records(id) on delete cascade,
  tooth_number smallint not null check (tooth_number between 1 and 85),
  state text not null,
  note text not null default '',
  recorded_at timestamptz not null default now(),
  recorded_by uuid references public.profiles(id) on delete set null,
  unique (clinical_record_id, tooth_number)
);

create table if not exists public.tooth_history (
  id uuid primary key default gen_random_uuid(),
  clinical_record_id uuid not null references public.clinical_records(id) on delete cascade,
  tooth_number smallint not null check (tooth_number between 1 and 85),
  state text not null,
  note text not null default '',
  recorded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.treatment_plans (
  id uuid primary key default gen_random_uuid(),
  clinical_record_id uuid not null references public.clinical_records(id) on delete cascade,
  title text not null default 'Plan de tratamiento',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.treatment_plan_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.treatment_plans(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  service_name text not null,
  price numeric(12,2) not null default 0 check (price >= 0),
  discount numeric(12,2) not null default 0 check (discount >= 0),
  paid numeric(12,2) not null default 0 check (paid >= 0),
  sort_order integer not null default 0
);

create table if not exists public.clinical_prescriptions (
  id uuid primary key default gen_random_uuid(),
  clinical_record_id uuid not null references public.clinical_records(id) on delete cascade,
  prescription_text text not null,
  issued_by uuid references public.profiles(id) on delete set null,
  issued_at timestamptz not null default now()
);

create table if not exists public.clinical_attachments (
  id uuid primary key default gen_random_uuid(),
  clinical_record_id uuid not null references public.clinical_records(id) on delete cascade,
  storage_path text not null unique,
  media_type text not null default '',
  description text not null default '',
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  name text not null,
  category text not null default '',
  stock numeric(12,3) not null default 0,
  minimum_stock numeric(12,3) not null default 0,
  unit text not null default 'piezas',
  updated_at timestamptz not null default now(),
  check (stock >= 0 and minimum_stock >= 0)
);

create table if not exists public.moderation_terms (
  id uuid primary key default gen_random_uuid(),
  term text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  sender_id uuid references public.profiles(id) on delete set null,
  sender_name text not null,
  sender_email text not null,
  sender_phone text not null default '',
  subject text not null default '',
  body text not null,
  status text not null default 'nuevo' check (status in ('nuevo','leido','respondido','archivado')),
  reply text,
  created_at timestamptz not null default now(),
  replied_at timestamptz
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_label text not null default '',
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  icon text not null default 'fa-bell',
  appointment_id uuid references public.appointments(id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.before_after_cases (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  title text not null,
  before_path text not null,
  after_path text not null,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  storage_path text not null unique,
  alt_text text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.chatbot_rules (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  keywords text not null,
  reply text not null,
  show_booking_button boolean not null default false,
  is_active boolean not null default true
);

create index if not exists appointments_patient_start_idx on public.appointments(patient_id, starts_at desc);
create index if not exists appointments_doctor_start_idx on public.appointments(doctor_id, starts_at);
create index if not exists reviews_public_idx on public.reviews(status, created_at desc);
create index if not exists posts_public_idx on public.posts(status, privacy, created_at desc);
create index if not exists comments_post_idx on public.comments(post_id, created_at);
create index if not exists reports_status_idx on public.reports(status, created_at desc);
create index if not exists photos_owner_idx on public.user_photos(owner_id, created_at desc);
create index if not exists payments_patient_idx on public.payments(patient_id, paid_on desc);
create index if not exists notifications_user_idx on public.notifications(user_id, is_read, created_at desc);
create index if not exists clinical_records_patient_idx on public.clinical_records(patient_id);

-- Configuración pública vacía, horarios cerrados y catálogo base sin precios ficticios.
insert into public.site_settings (id) values (true) on conflict (id) do nothing;
insert into public.admin_settings (id) values (true) on conflict (id) do nothing;
insert into public.clinic_hours (weekday) select d from generate_series(0, 6) as d on conflict (weekday) do nothing;
insert into public.services (legacy_id, name, description, price, duration_minutes, bookable, sort_order)
values
  ('service_1','Limpieza dental','',null,null,false,1),
  ('service_2','Blanqueamiento dental','',null,null,false,2),
  ('service_3','Ortodoncia','',null,null,false,3),
  ('service_4','Resinas y caries','',null,null,false,4),
  ('service_5','Endodoncia','',null,null,false,5),
  ('service_6','Extracciones','',null,null,false,6),
  ('service_7','Implantes dentales','',null,null,false,7),
  ('service_8','Odontopediatría','',null,null,false,8),
  ('service_9','Urgencias dentales','',null,null,false,9)
on conflict (legacy_id) do nothing;
