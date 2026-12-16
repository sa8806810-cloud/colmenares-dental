/* Adaptador Supabase: contenido público, Auth (login/registro) y mensajes de contacto. */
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
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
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
    const [settingsResult, servicesResult, blogResult] = await Promise.all([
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
    ]);
    for (const result of [settingsResult, servicesResult, blogResult]) {
      if (result.error) throw result.error;
    }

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
        }
      : null;

    return {
      site,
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
    if (code === 'weak_password' || msg.includes('weak password') || msg.includes('password')) {
      return 'La contraseña no cumple los requisitos de seguridad.';
    }
    if (code === 'over_email_send_rate_limit' || msg.includes('rate limit') || msg.includes('too many requests')) {
      return 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.';
    }
    if (msg.includes('failed to fetch') || msg.includes('network')) {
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
      avatar: publicAssetFromColumn(p.avatar_path),
      cover: publicAssetFromColumn(p.cover_path),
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
  });
})(window);
