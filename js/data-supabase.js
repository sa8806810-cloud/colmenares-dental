/* Adaptador Supabase: contenido público, Auth (login/registro), citas, lista de espera y contacto. */
(function attachSupabaseData(global) {
  let client = null;
  let sdkLoading = null;

  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  function loadSdk() {
    if (sdkLoading) return sdkLoading;
    sdkLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
      script.onload = resolve;
      script.onerror = () => {
        sdkLoading = null;
        script.remove();
        reject(new Error('No se pudo descargar el cliente de Supabase.'));
      };
      document.head.appendChild(script);
    });
    return sdkLoading;
  }

  async function getClient() {
    if (global.DATA_BACKEND !== 'supabase') throw new Error('El backend configurado no es Supabase.');
    if (!global.SUPABASE_URL || !global.SUPABASE_ANON_KEY) {
      throw new Error('Configura SUPABASE_URL y SUPABASE_ANON_KEY para usar Supabase.');
    }
    if (!global.supabase?.createClient) await loadSdk();
    if (!global.supabase?.createClient) throw new Error('No se pudo cargar el cliente de Supabase.');
    if (!client) {
      client = global.supabase.createClient(global.SUPABASE_URL, global.SUPABASE_ANON_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      });
    }
    return client;
  }

  function publicAsset(supabase, bucket, path) {
    if (!path) return '';
    const value = String(path).trim();
    if (!value) return '';
    if (/^https:\/\//i.test(value)) {
      // Solo se aceptan URLs https de hosts confiables.
      try {
        const parse = global.URL || (typeof URL !== 'undefined' ? URL : null);
        if (parse) {
          const url = new parse(value);
          const base = new parse(global.SUPABASE_URL || 'https://invalid.invalid');
          const okHost =
            url.hostname === base.hostname ||
            url.hostname === 'images.unsplash.com' ||
            url.hostname === 'images.pexels.com';
          return okHost ? value : '';
        }
        const hostMatch = value.match(/^https:\/\/([^/?#]+)/i);
        const host = hostMatch ? hostMatch[1].toLowerCase() : '';
        if (!host) return '';
        const baseHost = String(global.SUPABASE_URL || '')
          .replace(/^https?:\/\//i, '')
          .split(/[/?#]/)[0]
          .toLowerCase();
        const okHost =
          (baseHost && host === baseHost) || host === 'images.unsplash.com' || host === 'images.pexels.com';
        return okHost ? value : '';
      } catch (e) {
        return '';
      }
    }
    if (/^[a-z][a-z0-9+.-]*:/i.test(value) || value.startsWith('//')) return '';
    if (value.includes('..')) return '';
    return supabase.storage.from(bucket).getPublicUrl(value).data.publicUrl;
  }

  function toLocalISODate(isoValue) {
    if (!isoValue) return '';
    const date = new Date(isoValue);
    if (Number.isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  async function loadPublicSiteData() {
    const supabase = await getClient();
    const [settingsResult, servicesResult, blogResult, doctorsResult, doctorHoursResult, clinicHoursResult] =
      await Promise.all([
        supabase
          .from('site_settings')
          .select(
            'clinic_name,logo_path,favicon_path,phone,whatsapp,email,address,map_url,footer_about,hours_text,hero,sections,section_texts,counters,theme,social_links,seo,legal_privacy,legal_terms,legal_reviewed,public_data'
          )
          .eq('id', true)
          .maybeSingle(),
        supabase
          .from('services')
          .select('id,name,description,icon,image_path,price,duration_minutes,bookable,sort_order')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('blog_posts')
          .select('id,title,category,body,image_path,published_at')
          .eq('status', 'publicada')
          .lte('published_at', new Date().toISOString())
          .order('published_at', { ascending: false }),
        supabase
          .from('doctors')
          .select('id,full_name,specialty,bio,photo_path,sort_order')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabase.from('doctor_hours').select('doctor_id,weekday,is_closed,opens_at,closes_at'),
        supabase.from('clinic_hours').select('weekday,is_closed,opens_at,closes_at'),
      ]);
    for (const result of [settingsResult, servicesResult, blogResult]) {
      if (result.error) throw result.error;
    }
    const doctorsError = doctorsResult.error || doctorHoursResult.error;
    const hasDoctors = !doctorsError;
    const clinicHours = {};
    (clinicHoursResult.error ? [] : clinicHoursResult.data || []).forEach((h) => {
      clinicHours[h.weekday] =
        h.is_closed || !h.opens_at || !h.closes_at
          ? null
          : [String(h.opens_at).slice(0, 5), String(h.closes_at).slice(0, 5)];
    });

    const row = settingsResult.data;
    const site = row
      ? {
          name: row.clinic_name,
          logo: publicAsset(supabase, 'clinic-gallery', row.logo_path),
          favicon: publicAsset(supabase, 'clinic-gallery', row.favicon_path),
          phone: row.phone || '',
          whatsapp: row.whatsapp || '',
          email: row.email || '',
          address: row.address || '',
          mapUrl: row.map_url || '',
          footerAbout: row.footer_about || '',
          hoursText: row.hours_text || '',
          hero: {
            title: row.hero?.title || '',
            subtitle: row.hero?.subtitle || '',
            img: publicAsset(supabase, 'clinic-gallery', row.hero?.image_path),
            btn1: row.hero?.button_primary || '',
            btn2: row.hero?.button_secondary || '',
          },
          sections: row.sections || {},
          sectionTexts: row.section_texts || {},
          counters: Array.isArray(row.counters) ? row.counters : [],
          theme: row.theme || {},
          social: row.social_links || {},
          seo: row.seo || {},
          legal: { privacy: row.legal_privacy, terms: row.legal_terms, reviewed: row.legal_reviewed === true },
          publicData: row.public_data || {},
          aboutImg: publicAsset(supabase, 'clinic-gallery', row.public_data?.aboutImg),
          raw: {
            logo_path: row.logo_path || '',
            favicon_path: row.favicon_path || '',
            hero_image_path: row.hero?.image_path || '',
            about_image_path: row.public_data?.aboutImg || '',
          },
        }
      : null;

    return {
      site,
      clinicHours,
      services: (servicesResult.data || []).map((service) => ({
        id: service.id,
        name: service.name,
        desc: service.description,
        icon: service.icon,
        img: publicAsset(supabase, 'clinic-gallery', service.image_path),
        price: service.price === null || service.price === undefined ? null : Number(service.price),
        duration: service.duration_minutes || 0,
        bookable: service.bookable,
      })),
      blog: (blogResult.data || []).map((post) => {
        const localDate = toLocalISODate(post.published_at);
        return {
          id: post.id,
          title: post.title,
          cat: post.category,
          body: post.body,
          img: publicAsset(supabase, 'clinic-gallery', post.image_path),
          date: localDate,
          scheduled: localDate,
        };
      }),
      doctors: (hasDoctors ? doctorsResult.data || [] : []).map((doctor) => {
        const hoursByWeekday = {};
        if (hasDoctors && !doctorHoursResult.error) {
          (doctorHoursResult.data || [])
            .filter((h) => h.doctor_id === doctor.id)
            .forEach((h) => {
              if (h.weekday === 1 || h.weekday === 6) {
                hoursByWeekday[h.weekday] = {
                  is_closed: h.is_closed,
                  opens_at: h.opens_at,
                  closes_at: h.closes_at,
                };
              }
            });
        }
        const wd = hoursByWeekday[1];
        const sat = hoursByWeekday[6];
        const schedule = {
          wd:
            !wd || wd.is_closed
              ? null
              : [String(wd.opens_at || '09:00').slice(0, 5), String(wd.closes_at || '19:00').slice(0, 5)],
          sat:
            !sat || sat.is_closed
              ? null
              : [String(sat.opens_at || '09:00').slice(0, 5), String(sat.closes_at || '14:00').slice(0, 5)],
        };
        const hoursText = [
          schedule.wd ? `Lun a Vie ${schedule.wd[0]}–${schedule.wd[1]}` : '',
          schedule.sat ? `Sáb ${schedule.sat[0]}–${schedule.sat[1]}` : '',
        ]
          .filter(Boolean)
          .join(' · ');
        return {
          id: doctor.id,
          name: doctor.full_name || '',
          spec: doctor.specialty || '',
          bio: doctor.bio || '',
          img: publicAsset(supabase, 'clinic-gallery', doctor.photo_path),
          hours: hoursText || 'Previa cita',
          schedule,
        };
      }),
    };
  }

  async function getPublicProfile(profileId) {
    if (!profileId || !UUID_RE.test(String(profileId).trim())) return null;
    const supabase = await getClient();
    const { data, error } = await supabase.rpc('get_public_profile', {
      p_profile_id: String(profileId).trim(),
    });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] || null : data || null;
    if (!row) return null;
    return {
      id: row.id,
      name: row.nombre || '',
      avatar: publicAsset(supabase, 'profile-photos', row.avatar_path),
      cover: publicAsset(supabase, 'profile-covers', row.cover_path),
      bio: row.biografia_publica || '',
    };
  }

  const TZ_OFFSET = '-06:00';

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function localDateTimeToIso(dateISO, timeHHMM) {
    const date = String(dateISO || '').slice(0, 10);
    const time = String(timeHHMM || '09:00').slice(0, 5);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    if (!/^\d{2}:\d{2}$/.test(time)) return null;
    const dt = new Date(`${date}T${time}:00${TZ_OFFSET}`);
    if (Number.isNaN(dt.getTime())) return null;
    return dt.toISOString();
  }

  function dateBoundsUTC(dateISO) {
    const date = String(dateISO || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const start = new Date(`${date}T00:00:00${TZ_OFFSET}`);
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    if (Number.isNaN(start.getTime())) return null;
    return { start, end };
  }

  function formatTimeHHMM(date) {
    if (Number.isNaN(date.getTime())) return '09:00';
    return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  }

  function mapAppointmentRow(row, profilesById = {}, servicesById = {}) {
    const a = row || {};
    const profile = a.profiles || profilesById[a.patient_id] || {};
    const patient = Array.isArray(profile) ? profile[0] || {} : profile;
    const service = a.services || servicesById[a.service_id] || {};
    const svc = Array.isArray(service) ? service[0] || {} : service;
    const start = a.starts_at ? new Date(a.starts_at) : null;
    const validStart = start && !Number.isNaN(start.getTime()) ? start : null;
    const date = validStart ? toLocalISODate(validStart.toISOString()) : '';
    const time = validStart ? formatTimeHHMM(validStart) : '09:00';
    return {
      id: a.id,
      userId: a.patient_id || null,
      name: patient.full_name || patient.email || '',
      phone: patient.phone || '',
      email: patient.email || '',
      serviceId: a.service_id || null,
      service: svc.name || '',
      doctorId: a.doctor_id || '',
      doctor: 'Por asignar',
      date,
      time,
      status: a.status || 'pendiente',
      notes: a.patient_notes || '',
      coupon: a.coupon_code || '',
      price: a.price_at_booking === null || a.price_at_booking === undefined ? null : Number(a.price_at_booking),
      survey: a.survey || null,
      surveyDismissed: a.survey_dismissed === true,
      createdAt: a.created_at ? new Date(a.created_at).getTime() : Date.now(),
      updatedAt: a.updated_at ? new Date(a.updated_at).getTime() : Date.now(),
    };
  }

  function mapWaitlistRow(row, profilesById = {}, servicesById = {}) {
    const w = row || {};
    const profile = w.profiles || profilesById[w.patient_id] || {};
    const patient = Array.isArray(profile) ? profile[0] || {} : profile;
    const service = w.services || servicesById[w.service_id] || {};
    const svc = Array.isArray(service) ? service[0] || {} : service;
    return {
      id: w.id,
      userId: w.patient_id || null,
      name: w.patient_name || patient.full_name || '',
      phone: w.phone || patient.phone || '',
      serviceId: w.service_id || null,
      service: svc.name || 'General',
      date: w.preferred_date || '',
      status: w.status || 'pendiente',
      createdAt: w.created_at ? new Date(w.created_at).getTime() : Date.now(),
    };
  }

  const ROLE_MAP = {
    paciente: 'paciente',
    moderador: 'moderador',
    administrador: 'admin',
    admin: 'admin',
  };
  const ROLE_INVERSE = { paciente: 'paciente', moderador: 'moderador', admin: 'administrador' };

  function mapRoleFromDb(role) {
    return ROLE_MAP[String(role || '').toLowerCase()] || 'paciente';
  }

  function storagePathFromUrl(bucket, url) {
    const value = String(url || '').trim();
    if (!value) return '';
    const marker = `/storage/v1/object/public/${bucket}/`;
    const idx = value.indexOf(marker);
    if (idx === -1) return '';
    return decodeURIComponent(value.slice(idx + marker.length).split(/[?#]/)[0]);
  }

  const BUCKET_LIMITS = {
    'profile-photos': { maxBytes: 5 * 1024 * 1024, mimes: ['image/jpeg', 'image/png', 'image/webp'] },
    'profile-covers': { maxBytes: 10 * 1024 * 1024, mimes: ['image/jpeg', 'image/png', 'image/webp'] },
    'clinic-gallery': { maxBytes: 10 * 1024 * 1024, mimes: ['image/jpeg', 'image/png', 'image/webp'] },
    'clinical-files': {
      maxBytes: 25 * 1024 * 1024,
      mimes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    },
  };

  async function uploadPublicImage(bucket, path, dataUrl, contentType = 'image/jpeg') {
    const supabase = await getClient();
    const value = String(dataUrl || '').trim();
    if (!value) return '';
    if (/^https?:\/\//i.test(value)) {
      const existing = storagePathFromUrl(bucket, value);
      return existing || value;
    }
    const match = value.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) throw new Error('La imagen no tiene un formato válido para subirla.');
    const mime = String(match[1] || contentType).toLowerCase();
    const limits = BUCKET_LIMITS[bucket];
    if (limits) {
      if (!limits.mimes.includes(mime)) {
        throw new Error('Formato de imagen no permitido. Usa JPG, PNG o WebP.');
      }
    }
    const decode = global.atob;
    if (typeof decode !== 'function') throw new Error('El navegador no soporta la carga de imágenes.');
    let binary;
    try {
      binary = decode(match[2]);
    } catch (e) {
      throw new Error('La imagen está dañada o no se pudo decodificar.');
    }
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    if (limits && bytes.length > limits.maxBytes) {
      const maxMb = Math.round(limits.maxBytes / (1024 * 1024));
      throw new Error(`La imagen pesa demasiado (máximo ${maxMb} MB). Elige una más ligera.`);
    }
    const { error } = await supabase.storage.from(bucket).upload(path, bytes, {
      contentType: mime,
      upsert: true,
      cacheControl: '3600',
    });
    if (error) throw new Error(mapAuthError(error));
    return path;
  }

  async function saveSiteSettings(site) {
    const supabase = await getClient();
    if (!site) throw new Error('No hay configuración para guardar.');
    const current = await supabase
      .from('site_settings')
      .select('hero, public_data, logo_path, favicon_path, social_links, seo, theme')
      .eq('id', true)
      .maybeSingle();
    const existing = current.data || {};
    const hero = {
      ...(existing.hero || {}),
      ...(site.hero || {}),
      image_path: site.heroImagePath !== undefined ? site.heroImagePath : existing.hero?.image_path || '',
    };
    const publicData = {
      ...(existing.public_data || {}),
      ...(site.publicData || {}),
    };
    if (site.about !== undefined) publicData.about = site.about;
    if (site.aboutImagePath !== undefined) publicData.aboutImg = site.aboutImagePath;
    const payload = {
      clinic_name: site.name,
      phone: site.phone ?? '',
      whatsapp: site.whatsapp ?? '',
      email: site.email ?? '',
      address: site.address ?? '',
      map_url: site.mapUrl ?? '',
      footer_about: site.footerAbout ?? '',
      hours_text: site.hoursText ?? '',
      hero,
      sections: site.sections ?? existing.sections ?? {},
      section_texts: site.sectionTexts ?? existing.section_texts ?? {},
      counters: site.counters ?? [],
      theme: site.theme ?? existing.theme ?? {},
      social_links: site.social ?? existing.social_links ?? {},
      seo: site.seo ?? existing.seo ?? {},
      legal_privacy: site.legalPrivacy ?? '',
      legal_terms: site.legalTerms ?? '',
      legal_reviewed: site.legalReviewed === true,
      public_data: publicData,
      updated_at: new Date().toISOString(),
    };
    if (site.logoPath !== undefined) payload.logo_path = site.logoPath;
    if (site.faviconPath !== undefined) payload.favicon_path = site.faviconPath;
    const { data, error } = await supabase
      .from('site_settings')
      .upsert(payload, { onConflict: 'id' })
      .select('id')
      .maybeSingle();
    if (error) throw new Error(mapAuthError(error));
    return data;
  }

  async function uploadProfileImage(kind, dataUrl, userId) {
    const supabase = await getClient();
    const session = await getCurrentSession();
    const uid = userId || session?.user?.id;
    if (!uid) throw new Error('Inicia sesión para actualizar tu foto de perfil.');
    const bucket = kind === 'cover' ? 'profile-covers' : 'profile-photos';
    const ext =
      dataUrl && /^data:image\/(png|webp)/i.test(dataUrl)
        ? dataUrl.startsWith('data:image/png')
          ? 'png'
          : 'webp'
        : 'jpg';
    const path = `${uid}/${kind}-${Date.now()}.${ext}`;
    const storedPath = await uploadPublicImage(bucket, path, dataUrl);
    const column = kind === 'cover' ? 'cover_path' : 'avatar_path';
    const { data, error } = await supabase
      .from('profiles')
      .update({ [column]: storedPath, updated_at: new Date().toISOString() })
      .eq('id', uid)
      .select('id, avatar_path, cover_path')
      .maybeSingle();
    if (error) throw new Error(mapAuthError(error));
    const publicUrl = resolveProfileAssetUrl(bucket, storedPath) || publicAsset(supabase, bucket, storedPath);
    return { path: storedPath, url: publicUrl, row: data || null };
  }

  async function uploadGalleryImage(dataUrl, name = '') {
    const supabase = await getClient();
    const safeName = String(name || 'img')
      .replace(/[^a-z0-9._-]/gi, '-')
      .toLowerCase();
    const ext = /^data:image\/png/i.test(dataUrl) ? 'png' : /^data:image\/webp/i.test(dataUrl) ? 'webp' : 'jpg';
    const path = `gallery/${Date.now()}-${safeName || 'img'}.${ext}`;
    const storedPath = await uploadPublicImage('clinic-gallery', path, dataUrl);
    return { path: storedPath, url: publicAsset(supabase, 'clinic-gallery', storedPath) };
  }

  async function updateProfileMine(updates = {}) {
    const supabase = await getClient();
    const session = await getCurrentSession();
    const uid = session?.user?.id;
    if (!uid) throw new Error('Inicia sesión para actualizar tu perfil.');
    const payload = { updated_at: new Date().toISOString() };
    if (updates.fullName !== undefined) payload.full_name = String(updates.fullName || '').trim();
    if (updates.phone !== undefined) payload.phone = String(updates.phone || '').trim();
    if (updates.birth !== undefined) payload.birth_date = updates.birth || null;
    const { data, error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', uid)
      .select('id, avatar_path, cover_path, full_name, phone, birth_date')
      .maybeSingle();
    if (error) throw new Error(mapAuthError(error));
    return data || null;
  }

  async function updatePreferencesMine(preferences = {}) {
    const supabase = await getClient();
    const session = await getCurrentSession();
    const uid = session?.user?.id;
    if (!uid) throw new Error('Inicia sesión para guardar tus preferencias.');
    const clean = {
      wa: preferences.wa !== false,
      email: preferences.email !== false,
      promo: preferences.promo !== false,
      public: preferences.public !== false,
    };
    const { error } = await supabase
      .from('profiles')
      .update({ preferences: clean, updated_at: new Date().toISOString() })
      .eq('id', uid);
    if (error) throw new Error(mapAuthError(error));
    return true;
  }

  async function savePatientProfile({ profile = {}, publicProfile = {}, privateDetails = {}, medical = {} }) {
    const supabase = await getClient();
    const session = await getCurrentSession();
    const uid = session?.user?.id;
    if (!uid) throw new Error('Inicia sesión para guardar tu perfil.');
    if (Object.keys(profile).length) {
      const { error } = await supabase
        .from('profiles')
        .update({ ...profile, updated_at: new Date().toISOString() })
        .eq('id', uid);
      if (error) throw new Error(mapAuthError(error));
    }
    if (Object.keys(publicProfile).length) {
      const { error } = await supabase
        .from('public_profiles')
        .upsert({ user_id: uid, ...publicProfile, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
      if (error) throw new Error(mapAuthError(error));
    }
    if (Object.keys(privateDetails).length) {
      const { error } = await supabase
        .from('patient_private_details')
        .upsert(
          { patient_id: uid, ...privateDetails, updated_at: new Date().toISOString() },
          { onConflict: 'patient_id' }
        );
      if (error) throw new Error(mapAuthError(error));
    }
    if (Object.keys(medical).length) {
      const { error } = await supabase
        .from('patient_medical_details')
        .upsert({ patient_id: uid, ...medical, updated_at: new Date().toISOString() }, { onConflict: 'patient_id' });
      if (error) throw new Error(mapAuthError(error));
    }
    return true;
  }

  async function updatePublicProfileMine(updates = {}) {
    const supabase = await getClient();
    const session = await getCurrentSession();
    const uid = session?.user?.id;
    if (!uid) throw new Error('Inicia sesión para actualizar tu perfil.');
    const payload = { user_id: uid, updated_at: new Date().toISOString() };
    if (updates.bio !== undefined) payload.bio = String(updates.bio || '');
    if (updates.city !== undefined) payload.city = String(updates.city || '');
    if (updates.job !== undefined) payload.job = String(updates.job || '');
    if (updates.nickname !== undefined) payload.nickname = String(updates.nickname || '');
    if (updates.isPublic !== undefined) payload.is_public = updates.isPublic === true;
    const { error } = await supabase.from('public_profiles').upsert(payload, { onConflict: 'user_id' });
    if (error) throw new Error(mapAuthError(error));
    return true;
  }

  function mapAuthError(error) {
    const msg = String(error?.message || error || '').toLowerCase();
    const code = String(error?.code || '');
    if (
      code === 'invalid_credentials' ||
      msg.includes('invalid login credentials') ||
      msg.includes('invalid_credentials')
    ) {
      return 'Correo o contraseña incorrectos.';
    }
    if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
      return 'Debes confirmar tu correo antes de iniciar sesión. Revisa tu bandeja de entrada.';
    }
    if (code === 'user_already_exists' || msg.includes('already registered') || msg.includes('user already exists')) {
      return 'Ya existe una cuenta con ese correo.';
    }
    if (code === 'weak_password' || msg.includes('weak password')) {
      return 'La contraseña no cumple los requisitos de seguridad.';
    }
    if (code === 'same_password' || msg.includes('should be different')) {
      return 'La nueva contraseña debe ser diferente a la actual.';
    }
    if (code === 'email_exists' || msg.includes('email exists')) {
      return 'Ya existe una cuenta con ese correo.';
    }
    if (code === 'email_address_invalid' || msg.includes('invalid email') || msg.includes('unable to validate email')) {
      return 'El correo electrónico no es válido.';
    }
    if (code === 'signup_disabled' || msg.includes('signups not allowed')) {
      return 'El registro de nuevas cuentas está deshabilitado temporalmente.';
    }
    if (code === 'user_banned' || msg.includes('user is banned')) {
      return 'Tu cuenta está suspendida. Contacta al consultorio.';
    }
    if (code === 'otp_expired' || msg.includes('link is invalid') || msg.includes('expired')) {
      return 'El enlace de recuperación expiró o no es válido. Solicita uno nuevo.';
    }
    if (code === 'validation_failed' || msg.includes('password should be')) {
      return 'La contraseña no cumple los requisitos de seguridad.';
    }
    if (code === 'over_email_send_rate_limit' || msg.includes('rate limit') || msg.includes('too many requests')) {
      return 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.';
    }
    if (code === '23505' || msg.includes('duplicate key')) {
      return 'Ya existe un registro con esos datos.';
    }
    if (code === '23503' || msg.includes('violates foreign key')) {
      return 'Algunos datos relacionados no son válidos en este momento.';
    }
    if (code === '42501' || msg.includes('row-level security') || msg.includes('permission denied')) {
      return 'No tienes permisos para realizar esta operación.';
    }
    if (msg.includes('failed to fetch') || msg.includes('network') || msg.includes('fetch failed')) {
      return 'No se pudo conectar con el servidor. Revisa tu conexión a internet.';
    }
    return error?.message ? String(error.message) : 'Ocurrió un error inesperado. Inténtalo de nuevo.';
  }

  function toLocalUser(profile) {
    const p = profile || {};
    return {
      id: p.id,
      legacy_id: p.legacy_id || '',
      name: p.full_name || p.email || '',
      email: p.email || '',
      role: mapRoleFromDb(p.role),
      phone: p.phone || '',
      birth: p.birth_date || '',
      avatar: resolveProfileAssetUrl('profile-photos', p.avatar_path),
      cover: resolveProfileAssetUrl('profile-covers', p.cover_path),
      bio: p.public_profiles?.[0]?.bio || '',
      createdAt: p.created_at ? new Date(p.created_at).getTime() : Date.now(),
      profile: {
        lastName: '',
        nickname: p.public_profiles?.[0]?.nickname || '',
        gender: p.patient_private_details?.[0]?.gender || '',
        city: p.public_profiles?.[0]?.city || '',
        colony: p.patient_private_details?.[0]?.colony || '',
        job: p.public_profiles?.[0]?.job || '',
        language: p.patient_private_details?.[0]?.language || 'Español',
        bio: p.public_profiles?.[0]?.bio || '',
        interests: p.public_profiles?.[0]?.interests || '',
      },
      medical: {
        allergies: p.patient_medical_details?.[0]?.allergies || '',
        meds: p.patient_medical_details?.[0]?.medications || '',
        diseases: p.patient_medical_details?.[0]?.diseases || '',
        pregnant: p.patient_medical_details?.[0]?.pregnant || 'no',
        reason: p.patient_medical_details?.[0]?.reason_for_visit || '',
        notes: p.patient_medical_details?.[0]?.notes || '',
      },
      emergency: {
        name: p.patient_private_details?.[0]?.emergency_name || '',
        relation: p.patient_private_details?.[0]?.emergency_relation || '',
        phone: p.patient_private_details?.[0]?.emergency_phone || '',
      },
      privacy: {
        bio: 'publica',
        city: 'publica',
        job: 'publica',
        interests: 'publica',
        birth: 'privada',
        phone: 'privada',
        email: 'privada',
        gender: 'privada',
      },
      prefs: Object.assign({ wa: true, email: true, promo: true, public: true }, p.preferences || {}),
      referralCode: p.referral_code || '',
      referrals: [],
      coupons: [],
      suspended: p.suspended === true,
      suspendedUntil: p.suspended_until ? new Date(p.suspended_until).getTime() : 0,
      failed: 0,
      lockedUntil: 0,
      lastLogin: Date.now(),
    };
  }

  function publicAssetFromColumn(value) {
    const v = String(value || '').trim();
    if (!v) return '';
    if (/^https:\/\//i.test(v)) return v;
    return '';
  }

  function resolveProfileAssetUrl(bucket, value) {
    const v = String(value || '').trim();
    if (!v) return '';
    if (/^https:\/\//i.test(v)) return v;
    const url = publicAssetFromColumn(v);
    if (url) return url;
    // Es una ruta de Storage (p.ej. "<uid>/avatar-123.jpg"): construir URL pública.
    try {
      const base = String(global.SUPABASE_URL || '').replace(/\/$/, '');
      if (!base) return '';
      const safePath = v
        .replace(/^\/+/, '')
        .split('/')
        .map((seg) => encodeURIComponent(seg))
        .join('/');
      return `${base}/storage/v1/object/public/${bucket}/${safePath}`;
    } catch (e) {
      return '';
    }
  }

  async function signInWithPassword(email, password) {
    const supabase = await getClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: String(email || '')
        .trim()
        .toLowerCase(),
      password: String(password || ''),
    });
    if (error) throw new Error(mapAuthError(error));
    const authUser = data?.user;
    if (!authUser) throw new Error('No se pudo iniciar sesión.');
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*, public_profiles(*), patient_private_details(*) , patient_medical_details(*)')
      .eq('id', authUser.id)
      .maybeSingle();
    if (profileError) throw new Error(mapAuthError(profileError));
    return {
      session: data.session || null,
      user: toLocalUser(
        profile || {
          id: authUser.id,
          email: authUser.email,
          full_name: authUser.user_metadata?.name || '',
          role: 'paciente',
        }
      ),
    };
  }

  async function loadPublicProfilesByIds(ids) {
    const clean = Array.isArray(ids) ? ids.map((id) => String(id || '')).filter(Boolean) : [];
    if (!clean.length) return [];
    const supabase = await getClient();
    const { data, error } = await supabase
      .from('profiles')
      .select(
        'id, public_profiles(*) , patient_private_details(*), patient_medical_details(*) , email, full_name, role, phone, birth_date, avatar_path, cover_path, referral_code, suspended, suspended_until, preferences, created_at'
      )
      .in('id', clean);
    if (error) return [];
    return (data || []).map(toLocalUser);
  }

  async function loadProfileById(profileId) {
    if (!profileId) return null;
    const supabase = await getClient();
    const { data, error } = await supabase
      .from('profiles')
      .select(
        'id, public_profiles(*) , patient_private_details(*), patient_medical_details(*) , email, full_name, role, phone, birth_date, avatar_path, cover_path, referral_code, suspended, suspended_until, preferences, created_at'
      )
      .eq('id', profileId)
      .maybeSingle();
    if (error) return null;
    return data ? toLocalUser(data) : null;
  }

  async function signUp({ name, email, password, phone, birth, referralCode }) {
    const supabase = await getClient();
    const cleanEmail = String(email || '')
      .trim()
      .toLowerCase();
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: String(password || ''),
      options: {
        data: {
          name: String(name || '').trim(),
          phone: String(phone || '').trim(),
          birth_date: birth || null,
        },
      },
    });
    if (error) throw new Error(mapAuthError(error));
    const authUser = data?.user;
    if (!authUser) throw new Error('No se pudo crear la cuenta. Inténtalo de nuevo.');
    return {
      user: authUser,
      session: data.session || null,
      needsEmailConfirmation: !data.session,
      referralCode,
    };
  }

  async function completeRegistration(userId, { name, phone, birth, referralCode }) {
    const supabase = await getClient();
    const updates = {
      full_name: String(name || '').trim(),
      phone: String(phone || '').trim(),
      birth_date: birth || null,
      updated_at: new Date().toISOString(),
    };
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select('*')
      .maybeSingle();
    if (profileError) {
      // Si el trigger aún no creó el perfil, intentar insertarlo.
      const { error: insertError } = await supabase.from('profiles').insert([
        {
          id: userId,
          email: supabase.auth.getUser ? (await supabase.auth.getUser()).data?.user?.email : '',
          full_name: updates.full_name,
          phone: updates.phone,
          birth_date: updates.birth_date,
          role: 'paciente',
        },
      ]);
      if (insertError) throw new Error(mapAuthError(insertError));
    }
    // Referral
    let couponData = null;
    if (referralCode) {
      try {
        const { data: referrer, error: refErr } = await supabase
          .from('profiles')
          .select('id')
          .eq('referral_code', String(referralCode).trim().toUpperCase())
          .maybeSingle();
        if (!refErr && referrer && referrer.id !== userId) {
          await supabase
            .from('referrals')
            .insert([{ referrer_id: referrer.id, referred_name: updates.full_name, reward: '10% de descuento' }]);
          const expires = new Date();
          expires.setDate(expires.getDate() + 60);
          const { data: insertedCoupon } = await supabase
            .from('patient_coupons')
            .insert([
              {
                patient_id: userId,
                code: 'REFERIDO10',
                percent_off: 10,
                expires_at: expires.toISOString().slice(0, 10),
              },
            ])
            .select()
            .maybeSingle();
          couponData = insertedCoupon || null;
        }
      } catch (e) {
        // El referido es best-effort; no bloquea el registro.
      }
    }
    const { data: finalProfile } = await supabase
      .from('profiles')
      .select(
        'id, public_profiles(*) , patient_private_details(*), patient_medical_details(*) , email, full_name, role, phone, birth_date, avatar_path, cover_path, referral_code, suspended, suspended_until, preferences, created_at'
      )
      .eq('id', userId)
      .maybeSingle();
    return { user: finalProfile ? toLocalUser(finalProfile) : null, coupon: couponData };
  }

  async function insertContactMessage({ name, phone, email, text, senderId }) {
    const supabase = await getClient();
    const payload = {
      sender_name: String(name || '').trim(),
      sender_phone: String(phone || '').trim(),
      sender_email: String(email || '').trim() || 'sin-correo@contacto.local',
      body: String(text || '').trim(),
      status: 'nuevo',
    };
    if (senderId) payload.sender_id = senderId;
    const { data, error } = await supabase.from('contact_messages').insert([payload]).select().maybeSingle();
    if (!error) return data;
    // Si la política RLS no permite re-leer el mensaje recién insertado (anon),
    // repetimos el insert sin SELECT para no perder el mensaje.
    const { error: insertError } = await supabase.from('contact_messages').insert([payload]);
    if (insertError) throw new Error(mapAuthError(error));
    return null;
  }

  async function signOut() {
    try {
      const supabase = await getClient();
      await supabase.auth.signOut();
    } catch (e) {}
  }

  async function getCurrentSession() {
    const supabase = await getClient();
    const { data, error } = await supabase.auth.getSession();
    if (error) return null;
    return data?.session || null;
  }

  async function getCurrentUser() {
    const session = await getCurrentSession();
    if (!session?.user) return null;
    let profile = null;
    try {
      profile = await loadProfileById(session.user.id);
    } catch (e) {}
    if (profile) return profile;
    return toLocalUser({
      id: session.user.id,
      email: session.user.email,
      full_name: session.user.user_metadata?.name || '',
      role: 'paciente',
    });
  }

  async function resetPasswordForEmail(email) {
    const cleanEmail = String(email || '')
      .trim()
      .toLowerCase();
    if (!cleanEmail) throw new Error('Ingresa un correo válido.');
    const redirectTo = `${String(global.location?.origin || '').replace(/\/$/, '')}/index.html`;
    const supabase = await getClient();
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: redirectTo || undefined,
    });
    if (error) throw new Error(mapAuthError(error));
    return true;
  }

  async function updatePassword(newPassword) {
    const supabase = await getClient();
    const { error } = await supabase.auth.updateUser({ password: String(newPassword || '') });
    if (error) throw new Error(mapAuthError(error));
    return true;
  }

  async function updateEmail(newEmail) {
    const cleanEmail = String(newEmail || '')
      .trim()
      .toLowerCase();
    const supabase = await getClient();
    const { data, error } = await supabase.auth.updateUser({ email: cleanEmail });
    if (error) throw new Error(mapAuthError(error));
    return data?.user || null;
  }

  async function onAuthStateChange(callback) {
    const supabase = await getClient();
    return supabase.auth.onAuthStateChange((event, session) => {
      if (typeof callback === 'function') callback(event, session);
    });
  }

  async function listMyAppointments(profileId) {
    const supabase = await getClient();
    const uid = profileId || (await getCurrentSession())?.user?.id;
    if (!uid) return [];
    const { data, error } = await supabase
      .from('appointments')
      .select('*, profiles!appointments_patient_id_fkey(id, full_name, email, phone), services(id, name)')
      .eq('patient_id', uid)
      .order('starts_at', { ascending: false });
    if (error) throw new Error(mapAuthError(error));
    return (data || []).map((row) => mapAppointmentRow(row));
  }

  async function listAppointmentsByDate(dateISO) {
    const supabase = await getClient();
    const bounds = dateBoundsUTC(dateISO);
    if (!bounds) return [];
    const { data, error } = await supabase
      .from('appointments')
      .select('id, patient_id, service_id, doctor_id, starts_at, status')
      .gte('starts_at', bounds.start.toISOString())
      .lt('starts_at', bounds.end.toISOString())
      .neq('status', 'cancelada');
    if (error) throw new Error(mapAuthError(error));
    return (data || []).map((row) => mapAppointmentRow(row));
  }

  async function createAppointment({ serviceId, doctorId, date, time, notes, couponCode, priceAtBooking }) {
    const supabase = await getClient();
    const session = await getCurrentSession();
    const uid = session?.user?.id;
    if (!uid) throw new Error('Inicia sesión como paciente para agendar una cita en línea.');
    const startsAt = localDateTimeToIso(date, time);
    if (!startsAt) throw new Error('La fecha u hora de la cita no es válida.');
    const payload = {
      patient_id: uid,
      service_id: serviceId || null,
      doctor_id: doctorId || null,
      starts_at: startsAt,
      status: 'pendiente',
      patient_notes: String(notes || '').trim(),
      coupon_code: couponCode ? String(couponCode).trim().toUpperCase() : null,
    };
    if (priceAtBooking !== null && priceAtBooking !== undefined && !Number.isNaN(Number(priceAtBooking))) {
      payload.price_at_booking = Number(priceAtBooking);
    }
    const { data, error } = await supabase
      .from('appointments')
      .insert([payload])
      .select('*, profiles!appointments_patient_id_fkey(id, full_name, email, phone), services(id, name)')
      .maybeSingle();
    if (error) throw new Error(mapAuthError(error));
    return data ? mapAppointmentRow(data) : null;
  }

  async function rescheduleAppointment(appointmentId, { date, time, notes, serviceId, doctorId }) {
    const supabase = await getClient();
    if (!appointmentId) throw new Error('No se indicó la cita a reprogramar.');
    const startsAt = localDateTimeToIso(date, time);
    if (!startsAt) throw new Error('La fecha u hora de la cita no es válida.');
    // La RLS/trigger solo permiten al paciente cancelar una cita pendiente y crear una nueva;
    // no puede editar starts_at/servicio/doctor directamente. Reprogramar = cancela la
    // anterior + registra una cita nueva (que requiere aprobación del consultorio).
    const existing = await supabase
      .from('appointments')
      .select('id, patient_id, status, coupon_code, price_at_booking')
      .eq('id', appointmentId)
      .maybeSingle();
    if (existing.error) throw new Error(mapAuthError(existing.error));
    const old = existing.data;
    if (!old) throw new Error('La cita a reprogramar ya no existe.');
    if (old.status !== 'pendiente') {
      throw new Error(
        'Solo puedes reprogramar una cita pendiente desde la app. Si ya está confirmada, cancélala y agenda un nuevo horario.'
      );
    }
    const cancelRes = await supabase
      .from('appointments')
      .update({ status: 'cancelada', updated_at: new Date().toISOString() })
      .eq('id', appointmentId)
      .select('id')
      .maybeSingle();
    if (cancelRes.error) throw new Error(mapAuthError(cancelRes.error));
    if (!cancelRes.data) throw new Error('No se pudo liberar la cita anterior para reprogramar.');
    try {
      const created = await createAppointment({
        serviceId,
        doctorId,
        date,
        time,
        notes,
        couponCode: old.coupon_code || null,
        priceAtBooking: old.price_at_booking,
      });
      if (!created) throw new Error('No se pudo registrar la nueva cita.');
      return { ...created, previousAppointmentId: appointmentId };
    } catch (error) {
      throw error;
    }
  }

  async function cancelAppointment(appointmentId) {
    const supabase = await getClient();
    if (!appointmentId) throw new Error('No se indicó la cita a cancelar.');
    const { data, error } = await supabase
      .from('appointments')
      .update({ status: 'cancelada', updated_at: new Date().toISOString() })
      .eq('id', appointmentId)
      .select('*')
      .maybeSingle();
    if (error) throw new Error(mapAuthError(error));
    return data ? mapAppointmentRow(data) : null;
  }

  async function createWaitlistEntry({ name, phone, serviceId, date }) {
    const supabase = await getClient();
    const session = await getCurrentSession();
    const uid = session?.user?.id || null;
    if (!uid) throw new Error('Inicia sesión como paciente para unirte a la lista de espera.');
    const cleanName = String(name || '').trim();
    const cleanPhone = String(phone || '').trim();
    if (!cleanName || !cleanPhone) throw new Error('Completa nombre y teléfono para unirte a la lista de espera.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || '')))
      throw new Error('Selecciona una fecha para la lista de espera.');
    const payload = {
      patient_id: uid,
      patient_name: cleanName,
      phone: cleanPhone,
      service_id: serviceId || null,
      preferred_date: date,
      status: 'pendiente',
    };
    const { data, error } = await supabase.from('appointment_waitlist').insert([payload]).select('*').maybeSingle();
    if (error) throw new Error(mapAuthError(error));
    return data ? mapWaitlistRow(data) : null;
  }

  async function listMyWaitlist(profileId) {
    const supabase = await getClient();
    const uid = profileId || (await getCurrentSession())?.user?.id;
    if (!uid) return [];
    const { data, error } = await supabase
      .from('appointment_waitlist')
      .select('*, services(id, name)')
      .eq('patient_id', uid)
      .order('created_at', { ascending: false });
    if (error) throw new Error(mapAuthError(error));
    return (data || []).map((row) => mapWaitlistRow(row));
  }

  async function listGalleryItems() {
    const supabase = await getClient();
    const { data, error } = await supabase
      .from('gallery_items')
      .select('id, storage_path, alt_text, sort_order')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });
    if (error) throw new Error(mapAuthError(error));
    return (data || []).map((row) => ({
      id: row.id,
      path: row.storage_path,
      url: publicAsset(supabase, 'clinic-gallery', row.storage_path),
      alt: row.alt_text || '',
    }));
  }

  async function addGalleryItem({ storagePath, altText }) {
    const supabase = await getClient();
    if (!storagePath) throw new Error('Falta la ruta de la imagen en Storage.');
    const { data, error } = await supabase
      .from('gallery_items')
      .insert([{ storage_path: storagePath, alt_text: String(altText || '') }])
      .select('id, storage_path, alt_text')
      .maybeSingle();
    if (error) throw new Error(mapAuthError(error));
    return data;
  }

  async function deleteGalleryItem(storagePath) {
    const supabase = await getClient();
    if (!storagePath) return;
    const { error } = await supabase.from('gallery_items').delete().eq('storage_path', storagePath);
    if (error) throw new Error(mapAuthError(error));
  }

  async function listMyNotifications(profileId) {
    const supabase = await getClient();
    const uid = profileId || (await getCurrentSession())?.user?.id;
    if (!uid) return [];
    const { data, error } = await supabase
      .from('notifications')
      .select('id, body, icon, appointment_id, is_read, created_at')
      .eq('user_id', uid)
      .order('created_at', { ascending: false })
      .limit(30);
    if (error) throw new Error(mapAuthError(error));
    return (data || []).map((row) => ({
      id: row.id,
      userId: uid,
      text: row.body || '',
      icon: row.icon || 'fa-bell',
      apptId: row.appointment_id || null,
      read: row.is_read === true,
      ts: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    }));
  }

  async function markNotificationsRead(ids) {
    const supabase = await getClient();
    const list = Array.isArray(ids) ? ids.filter(Boolean) : [];
    if (!list.length) return true;
    const session = await getCurrentSession();
    if (!session?.user?.id) return false;
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .in('id', list)
      .eq('user_id', session.user.id);
    if (error) throw new Error(mapAuthError(error));
    return true;
  }

  function mapReviewRow(row) {
    const r = row || {};
    const author = Array.isArray(r.profiles) ? r.profiles[0] || {} : r.profiles || {};
    return {
      id: r.id,
      userId: r.author_id || null,
      name: r.author_display_name || author.full_name || '',
      avatar: publicAssetFromColumn(r.author_avatar_path) || publicAssetFromColumn(author.avatar_path) || '',
      stars: Number(r.rating) || 0,
      text: r.body || '',
      status: r.status || 'pendiente',
      featured: r.featured === true,
      reply: r.moderator_reply || '',
      moderatorId: r.moderator_id || null,
      appointmentId: r.appointment_id || null,
      ts: r.created_at ? new Date(r.created_at).getTime() : Date.now(),
    };
  }

  function mapCommentRow(row) {
    const cm = row || {};
    const author = Array.isArray(cm.profiles) ? cm.profiles[0] || {} : cm.profiles || {};
    return {
      id: cm.id,
      postId: cm.post_id || null,
      userId: cm.author_id || null,
      name: cm.author_display_name || author.full_name || '',
      avatar: publicAssetFromColumn(cm.author_avatar_path) || publicAssetFromColumn(author.avatar_path) || '',
      text: cm.body || '',
      status: cm.status || 'pendiente',
      ts: cm.created_at ? new Date(cm.created_at).getTime() : Date.now(),
    };
  }

  async function attachAuthorProfiles(supabase, rows) {
    const list = Array.isArray(rows) ? rows : [];
    const ids = [...new Set(list.map((r) => r && r.author_id).filter(Boolean))];
    if (!ids.length) return list;
    try {
      const { data, error } = await supabase.from('profiles').select('id, full_name, avatar_path').in('id', ids);
      if (error || !Array.isArray(data)) return list;
      const byId = new Map(data.map((p) => [p.id, p]));
      return list.map((r) => ({ ...r, profiles: byId.get(r.author_id) || null }));
    } catch (e) {
      return list;
    }
  }

  const REVIEW_STATUS = { pendiente: 'pendiente', aprobada: 'aprobada', rechazada: 'rechazada' };
  function normalizeModerationStatus(status) {
    return REVIEW_STATUS[String(status || '').toLowerCase()] || null;
  }

  async function listReviewsForModeration() {
    const supabase = await getClient();
    const { data, error } = await supabase
      .from('reviews')
      .select(
        'id, author_id, author_display_name, author_avatar_path, appointment_id, rating, body, status, featured, moderator_reply, moderator_id, created_at'
      )
      .order('created_at', { ascending: false });
    if (error) throw new Error(mapAuthError(error));
    const rows = await attachAuthorProfiles(supabase, data || []);
    return rows.map(mapReviewRow);
  }

  async function listCommentsForModeration() {
    const supabase = await getClient();
    const { data, error } = await supabase
      .from('comments')
      .select('id, post_id, author_id, body, status, created_at')
      .order('created_at', { ascending: false });
    if (error) throw new Error(mapAuthError(error));
    const rows = await attachAuthorProfiles(supabase, data || []);
    return rows.map(mapCommentRow);
  }

  async function listMyReviews(profileId) {
    const supabase = await getClient();
    const uid = profileId || (await getCurrentSession())?.user?.id;
    if (!uid) return [];
    const { data, error } = await supabase
      .from('reviews')
      .select(
        'id, author_id, author_display_name, author_avatar_path, appointment_id, rating, body, status, featured, moderator_reply, moderator_id, created_at'
      )
      .eq('author_id', uid)
      .order('created_at', { ascending: false });
    if (error) throw new Error(mapAuthError(error));
    return (data || []).map(mapReviewRow);
  }

  async function createReview({ rating, body, appointmentId }) {
    const supabase = await getClient();
    const session = await getCurrentSession();
    const uid = session?.user?.id;
    if (!uid) throw new Error('Inicia sesión como paciente para enviar una reseña.');
    const stars = Number(rating);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5)
      throw new Error('Selecciona una calificación válida (1 a 5).');
    const text = String(body || '').trim();
    if (text.length < 5) throw new Error('Escribe un comentario breve (mínimo 5 caracteres).');
    let authorName = '';
    let authorAvatar = null;
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, avatar_path')
        .eq('id', uid)
        .maybeSingle();
      if (profile) {
        authorName = profile.full_name || '';
        authorAvatar = profile.avatar_path || null;
      }
    } catch (e) {}
    if (!authorName && session.user.user_metadata?.name) authorName = String(session.user.user_metadata.name);
    if (!authorName && session.user.email) authorName = session.user.email;
    const payload = {
      author_id: uid,
      author_display_name: authorName,
      author_avatar_path: authorAvatar,
      rating: stars,
      body: text,
      // La RLS de inserción del paciente exige siempre estado pendiente.
      status: 'pendiente',
      featured: false,
    };
    if (appointmentId && UUID_RE.test(String(appointmentId))) payload.appointment_id = String(appointmentId);
    const { data, error } = await supabase
      .from('reviews')
      .insert([payload])
      .select(
        'id, author_id, author_display_name, author_avatar_path, appointment_id, rating, body, status, featured, moderator_reply, moderator_id, created_at'
      )
      .maybeSingle();
    if (error) throw new Error(mapAuthError(error));
    if (!data) throw new Error('No se pudo registrar la reseña. Inténtalo de nuevo.');
    return mapReviewRow(data);
  }

  async function updateMyReview(id, { rating, body }) {
    const supabase = await getClient();
    const session = await getCurrentSession();
    const uid = session?.user?.id;
    if (!uid) throw new Error('Inicia sesión para editar tu reseña.');
    if (!id) throw new Error('No se indicó la reseña a editar.');
    const payload = { status: 'pendiente', updated_at: new Date().toISOString() };
    if (rating !== undefined) {
      const stars = Number(rating);
      if (!Number.isInteger(stars) || stars < 1 || stars > 5)
        throw new Error('Selecciona una calificación válida (1 a 5).');
      payload.rating = stars;
    }
    if (body !== undefined) {
      const text = String(body || '').trim();
      if (text.length < 5) throw new Error('Escribe un comentario breve (mínimo 5 caracteres).');
      payload.body = text;
    }
    const { data, error } = await supabase
      .from('reviews')
      .update(payload)
      .eq('id', id)
      .eq('author_id', uid)
      .select(
        'id, author_id, author_display_name, author_avatar_path, appointment_id, rating, body, status, featured, moderator_reply, moderator_id, created_at'
      )
      .maybeSingle();
    if (error) throw new Error(mapAuthError(error));
    if (!data) throw new Error('No se pudo actualizar tu reseña (solo puedes editar reseñas pendientes).');
    return mapReviewRow(data);
  }

  async function deleteMyReview(id) {
    const supabase = await getClient();
    const session = await getCurrentSession();
    const uid = session?.user?.id;
    if (!uid) throw new Error('Inicia sesión para eliminar tu reseña.');
    if (!id) throw new Error('No se indicó la reseña a eliminar.');
    const { data, error } = await supabase
      .from('reviews')
      .delete()
      .eq('id', id)
      .eq('author_id', uid)
      .select('id')
      .maybeSingle();
    if (error) throw new Error(mapAuthError(error));
    if (!data) throw new Error('No se pudo eliminar tu reseña (solo puedes eliminar reseñas pendientes).');
    return true;
  }

  async function setReviewModeration(id, changes = {}) {
    const supabase = await getClient();
    if (!id) throw new Error('No se indicó la reseña a moderar.');
    const payload = { updated_at: new Date().toISOString() };
    if (changes.status !== undefined) {
      const status = normalizeModerationStatus(changes.status);
      if (!status) throw new Error('Estado de reseña no válido.');
      payload.status = status;
    }
    if (changes.featured !== undefined) payload.featured = changes.featured === true;
    if (changes.reply !== undefined) payload.moderator_reply = String(changes.reply || '').trim();
    if (changes.text !== undefined) payload.body = String(changes.text || '').trim();
    const session = await getCurrentSession();
    if (session?.user?.id) payload.moderator_id = session.user.id;
    const { data, error } = await supabase
      .from('reviews')
      .update(payload)
      .eq('id', id)
      .select(
        'id, author_id, author_display_name, author_avatar_path, appointment_id, rating, body, status, featured, moderator_reply, moderator_id, created_at'
      )
      .maybeSingle();
    if (error) throw new Error(mapAuthError(error));
    if (!data) throw new Error('No se pudo actualizar la reseña (revisa permisos o si aún existe).');
    const [withAuthor] = await attachAuthorProfiles(supabase, [data]);
    return mapReviewRow(withAuthor);
  }

  async function deleteReviewForModeration(id) {
    const supabase = await getClient();
    if (!id) throw new Error('No se indicó la reseña a eliminar.');
    const { error } = await supabase.from('reviews').delete().eq('id', id);
    if (error) throw new Error(mapAuthError(error));
    return true;
  }

  async function setCommentModeration(id, status) {
    const supabase = await getClient();
    if (!id) throw new Error('No se indicó el comentario a moderar.');
    const normalized = normalizeModerationStatus(status);
    if (!normalized) throw new Error('Estado de comentario no válido.');
    const { data, error } = await supabase
      .from('comments')
      .update({ status: normalized, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('id, post_id, author_id, body, status, created_at, profiles(full_name, avatar_path)')
      .maybeSingle();
    if (error) throw new Error(mapAuthError(error));
    if (!data) throw new Error('No se pudo actualizar el comentario (revisa permisos o si aún existe).');
    return mapCommentRow(data);
  }

  async function deleteCommentForModeration(id) {
    const supabase = await getClient();
    if (!id) throw new Error('No se indicó el comentario a eliminar.');
    const { error } = await supabase.from('comments').delete().eq('id', id);
    if (error) throw new Error(mapAuthError(error));
    return true;
  }

  global.dataSupabase = Object.freeze({
    loadPublicSiteData,
    getPublicProfile,
    loadPublicProfilesByIds,
    loadProfileById,
    signInWithPassword,
    signUp,
    completeRegistration,
    insertContactMessage,
    signOut,
    getCurrentSession,
    getCurrentUser,
    resetPasswordForEmail,
    updatePassword,
    updateEmail,
    onAuthStateChange,
    listMyAppointments,
    listAppointmentsByDate,
    createAppointment,
    rescheduleAppointment,
    cancelAppointment,
    createWaitlistEntry,
    listMyWaitlist,
    saveSiteSettings,
    uploadPublicImage,
    uploadProfileImage,
    uploadGalleryImage,
    updateProfileMine,
    updatePreferencesMine,
    savePatientProfile,
    updatePublicProfileMine,
    listGalleryItems,
    addGalleryItem,
    deleteGalleryItem,
    listMyNotifications,
    markNotificationsRead,
    listReviewsForModeration,
    listCommentsForModeration,
    listMyReviews,
    createReview,
    updateMyReview,
    deleteMyReview,
    setReviewModeration,
    deleteReviewForModeration,
    setCommentModeration,
    deleteCommentForModeration,
  });
})(window);
