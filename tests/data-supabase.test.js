import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const rootDir = path.resolve(import.meta.dirname, '..');

function loadDataSupabase(overrides = {}) {
  const code = fs.readFileSync(path.join(rootDir, 'js', 'data-supabase.js'), 'utf8');
  const windowObj = {
    DATA_BACKEND: 'supabase',
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_ANON_KEY: 'anon-key',
    ...overrides,
  };
  const context = {
    window: windowObj,
    document: {
      head: { appendChild: () => {} },
      createElement: () => ({}),
    },
    Date,
    Number,
    String,
    Array,
    Promise,
    Error,
    Object,
  };
  vm.runInNewContext(code, context, { filename: 'data-supabase.js' });
  return windowObj.dataSupabase;
}

function makeFakeSupabase(tableData, rpcHandlers = {}) {
  return {
    storage: {
      from(bucket) {
        return {
          getPublicUrl(assetPath) {
            return { data: { publicUrl: `https://example.supabase.co/storage/v1/object/public/${bucket}/${assetPath}` } };
          },
        };
      },
    },
    rpc(name, params) {
      if (rpcHandlers[name]) return Promise.resolve({ data: rpcHandlers[name](params), error: null });
      return Promise.resolve({ data: [], error: null });
    },
    from(table) {
      const filters = [];
      const chain = {
        select() { return chain; },
        eq(col, val) { filters.push([col, val]); return chain; },
        lte() { return chain; },
        order() { return Promise.resolve({ data: tableData[table] || [], error: null }); },
        maybeSingle() {
          const rows = tableData[table] || [];
          const match = rows.find((row) => filters.every(([col, val]) => row[col] === val)) || null;
          return Promise.resolve({ data: match, error: null });
        },
      };
      return chain;
    },
  };
}

test('rechaza llamadas si DATA_BACKEND no es supabase o faltan credenciales', async () => {
  const localAdapter = loadDataSupabase({ DATA_BACKEND: 'local' });
  await assert.rejects(() => localAdapter.loadPublicSiteData(), /no es Supabase/);

  const missingCreds = loadDataSupabase({ SUPABASE_URL: '', SUPABASE_ANON_KEY: '' });
  await assert.rejects(() => missingCreds.loadPublicSiteData(), /Configura SUPABASE_URL/);
});

test('loadPublicSiteData sanitiza URLs, conserva precio null y mapea publicaciones', async () => {
  const fakeClient = makeFakeSupabase({
    site_settings: [
      {
        id: true,
        clinic_name: 'Clínica Prueba',
        logo_path: 'clinic/logo.png',
        favicon_path: 'javascript:alert(1)',
        phone: '3531112233',
        whatsapp: '523531112233',
        email: 'hola@clinica.mx',
        address: 'Calle 1',
        map_url: 'https://www.google.com/maps/embed?pb=1',
        footer_about: 'Sobre nosotros',
        hours_text: 'Lun-Vie 9-18',
        hero: {
          title: 'Sonrisas sanas',
          subtitle: 'Atención integral',
          image_path: 'http://inseguro.example/img.jpg',
          button_primary: 'Agendar',
          button_secondary: 'Llamar',
        },
        sections: { servicios: true },
        section_texts: {},
        counters: [{ val: 10, label: 'Años' }],
        theme: { radius: 12 },
        social_links: {},
        seo: {},
        legal_privacy: 'Privacidad',
        legal_terms: 'Términos',
        legal_reviewed: true,
        public_data: { about: 'Historia', aboutImg: '//evil.example/a.png' },
      },
    ],
    services: [
      {
        id: 'svc-1',
        name: 'Limpieza',
        description: 'Profilaxis',
        icon: 'fa-tooth',
        image_path: 'services/clean.webp',
        price: null,
        duration_minutes: 45,
        bookable: true,
        sort_order: 1,
      },
      {
        id: 'svc-2',
        name: 'Resina',
        description: 'Estética',
        icon: 'fa-shield-heart',
        image_path: 'https://images.unsplash.com/photo-1',
        price: '900.00',
        duration_minutes: 40,
        bookable: true,
        sort_order: 2,
      },
    ],
    blog_posts: [
      {
        id: 'blog-1',
        title: 'Cepillado',
        category: 'Prevención',
        body: 'Contenido',
        image_path: 'vbscript:msgbox(1)',
        published_at: '2026-12-15T12:00:00.000Z',
      },
    ],
  });

  const adapter = loadDataSupabase({
    supabase: { createClient: () => fakeClient },
  });

  const result = await adapter.loadPublicSiteData();
  assert.equal(result.site.name, 'Clínica Prueba');
  assert.equal(
    result.site.logo,
    'https://example.supabase.co/storage/v1/object/public/clinic-gallery/clinic/logo.png'
  );
  assert.equal(result.site.favicon, '');
  assert.equal(result.site.hero.img, '');
  assert.equal(result.site.aboutImg, '');
  assert.equal(result.site.legal.reviewed, true);

  assert.equal(result.services.length, 2);
  assert.equal(result.services[0].price, null);
  assert.equal(result.services[1].price, 900);
  assert.equal(result.services[1].img, 'https://images.unsplash.com/photo-1');

  assert.equal(result.blog.length, 1);
  assert.equal(result.blog[0].img, '');
  assert.match(result.blog[0].date, /^\d{4}-\d{2}-\d{2}$/);
});

test('getPublicProfile valida UUID antes de consultar y proyecta datos públicos', async () => {
  let called = false;
  const profileId = '11111111-2222-3333-4444-555555555555';
  const fakeClient = makeFakeSupabase(
    {},
    {
      get_public_profile(params) {
        if (params.p_profile_id !== profileId) return [];
        return [
          {
            id: profileId,
            nombre: 'Ana Torres',
            avatar_path: `${profileId}/avatar.jpg`,
            cover_path: 'data:text/html,xss',
            biografia_publica: 'Paciente frecuente',
          },
        ];
      },
    }
  );
  const adapter = loadDataSupabase({
    supabase: {
      createClient: () => {
        called = true;
        return fakeClient;
      },
    },
  });

  const invalid = await adapter.getPublicProfile('u_pac');
  assert.equal(invalid, null);
  assert.equal(called, false);

  const valid = await adapter.getPublicProfile(profileId);
  assert.equal(called, true);
  assert.equal(valid.name, 'Ana Torres');
  assert.equal(
    valid.avatar,
    `https://example.supabase.co/storage/v1/object/public/profile-photos/${profileId}/avatar.jpg`
  );
  assert.equal(valid.cover, '');
  assert.equal(valid.bio, 'Paciente frecuente');
});

test('todos los recursos declarados en sw.js e index.html existen en disco', () => {
  const swCode = fs.readFileSync(path.join(rootDir, 'sw.js'), 'utf8');
  const match = swCode.match(/const STATIC_ASSETS = \[([\s\S]*?)\];/);
  assert.ok(match, 'Debe existir STATIC_ASSETS en sw.js');
  const assets = [...match[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  for (const asset of assets) {
    if (asset === './') continue;
    const target = path.join(rootDir, asset.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(target), `Falta recurso en sw.js: ${asset}`);
  }

  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const refs = [...html.matchAll(/(?:href|src)="(\.\/[^"?]+)/g)].map((m) => m[1]);
  for (const ref of new Set(refs)) {
    const target = path.join(rootDir, ref.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(target), `Falta recurso en index.html: ${ref}`);
  }
});
