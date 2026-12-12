/* Adaptador público inicial. No sincroniza el objeto local DB ni gestiona Auth. */
(function attachSupabaseData(global) {
  let client = null;
  let sdkLoading = null;

  function loadSdk() {
    if (sdkLoading) return sdkLoading;
    sdkLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
      script.onload = resolve;
      script.onerror = () => reject(new Error('No se pudo descargar el cliente de Supabase.'));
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
    if (/^https:\/\//i.test(value)) return value;
    if (/^(?:javascript:|data:|blob:|\/\/)/i.test(value)) return '';
    return supabase.storage.from(bucket).getPublicUrl(value).data.publicUrl;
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
        price: service.price == null ? 0 : Number(service.price),
        duration: service.duration_minutes || 0,
        bookable: service.bookable,
      })),
      blog: (blogResult.data || []).map((post) => ({
        id: post.id,
        title: post.title,
        cat: post.category,
        body: post.body,
        img: publicAsset(supabase, 'clinic-gallery', post.image_path),
        date: post.published_at ? post.published_at.slice(0, 10) : '',
        scheduled: post.published_at ? post.published_at.slice(0, 10) : '',
      })),
    };
  }

  async function getPublicProfile(profileId) {
    const supabase = await getClient();
    const { data, error } = await supabase
      .from('public_profiles_view')
      .select('id,nombre,avatar_path,cover_path,biografia_publica')
      .eq('id', profileId)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      id: data.id,
      name: data.nombre || '',
      avatar: publicAsset(supabase, 'profile-photos', data.avatar_path),
      cover: publicAsset(supabase, 'profile-covers', data.cover_path),
      bio: data.biografia_publica || '',
    };
  }

  global.dataSupabase = Object.freeze({ loadPublicSiteData, getPublicProfile });
})(window);
