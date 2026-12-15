'use strict';

const CACHE_NAME = 'colmenares-dental-v15';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/base.css',
  './css/components.css',
  './css/public.css',
  './css/patient.css',
  './css/panels.css',
  './css/print.css',
  './js/config.js',
  './js/data-supabase.js',
  './js/app.js',
  './assets/icons/icon.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // No interceptar peticiones externas.
  const isStatic = /^\/(css|js|assets)\//.test(url.pathname) || /\.(css|js|svg|png|jpe?g|webp|ico|json)$/i.test(url.pathname);
  const isNavigation = req.mode === 'navigate';
  if (!isStatic && !isNavigation) return; // No cachear endpoints dinámicos (API, datos).
  event.respondWith(
    caches.match(req).then(cached => {
      if (cached) return cached;
      return fetch(req)
        .then(response => {
          if (response.ok && isStatic) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
          }
          return response;
        })
        .catch(() => (isNavigation ? caches.match('./index.html') : Response.error()));
    })
  );
});
