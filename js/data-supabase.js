/* Adaptador público inicial. No sincroniza el objeto local DB ni gestiona Auth. */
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
      supabase.from('site_settings').select('clinic_name,logo_path,favicon_path,phone,whatsapp,email,address,map_url,footer_about,hours_text,hero,sections,section_texts,counters,theme,social_links,seo,legal_privacy,legal_terms,legal_reviewed,public_data').eq('id', true).maybeSingle(),
      supabase.from('services').select('id,name,description,icon,image_path,price,duration_minutes,bookable,sort_order').eq('is_active', true).order('sort_order', { ascending: true }),
      supabase.from('blog_posts').select('id,title,category,body,image_path,published_at').eq('status', 'publicada').lte('published_at', new Date().toISOString()).order('published_at', { ascending: false }),
    ]);
    for (const result of [settingsResult, servicesResult, blogResult]) {
      if (result.error) throw result.error;
    }

    const row = settingsResult.data;
    const site = row ? {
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
    } : null;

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

  global.dataSupabase = Object.freeze({ loadPublicSiteData, getPublicProfile });
})(window);
