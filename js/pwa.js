'use strict';

/* ---------- PWA (manifest + service worker simulados) ---------- */
(function initPWA() {
  if (DB.settings.modules && DB.settings.modules.pwa === false) return;
  try {
    const manifest = { name: 'Colmenares Dental Studio', short_name: 'Colmenares', start_url: '.', display: 'standalone', background_color: '#ffffff', theme_color: '#0F8B8D', icons: [{ src: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🦷</text></svg>', sizes: '512x512', type: 'image/svg+xml' }] };
    $('#pwa-manifest').href = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/json' }));
    if ('serviceWorker' in navigator) {
      const sw = `self.addEventListener('install',e=>self.skipWaiting());self.addEventListener('fetch',e=>{e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))})`;
      navigator.serviceWorker.register(URL.createObjectURL(new Blob([sw], { type: 'text/javascript' }))).catch(() => {});
    }
  } catch (e) {}
})();
