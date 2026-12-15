# Checklist para publicar el consultorio

Antes de hacer público el sitio, completar y verificar estos datos desde el panel de administración:

- [ ] Nombre comercial, logotipo, favicon y datos de contacto.
- [ ] Dirección, teléfono, WhatsApp, correo, mapa y horarios reales.
- [ ] Nombres, fotografías autorizadas, especialidades, credenciales y horarios del equipo.
- [ ] Título, descripción, botones e imagen del hero; descripción e imagen de “Nosotros”.
- [ ] Tarjetas destacadas y textos de secciones.
- [ ] Servicios, descripciones, duración y precios aprobados por el consultorio.
- [ ] Contadores únicamente con cifras verificadas; deja valores vacíos si no hay datos.
- [ ] Fotos propias de la galería y casos con autorización de cada paciente.
- [ ] Testimonios y reseñas auténticos, con autorización para publicarlos.
- [ ] Promociones, convenios, cupones y fechas vigentes.
- [ ] Artículos del blog y preguntas frecuentes revisados por el equipo.
- [ ] Redes sociales, configuración SEO e imagen para compartir.
- [ ] Nombre, nombre corto y descripción de la PWA en `manifest.json`.
- [ ] Revisa los textos legales con asesoría adecuada y activa “Textos legales revisados” solo después de aprobarlos.
- [ ] Verifica avisos de privacidad, permisos de fotografías y consentimiento para tratar datos de salud.
- [ ] Ejecuta el checklist manual en `docs/dev/PRUEBAS.md` y confirma el proceso de respaldos y restauración.

## Seguridad al publicar

- [ ] Sirve el sitio por HTTPS y aplica las cabeceras de `_headers` o `vercel.json` (ver `docs/SEGURIDAD.md`).
- [ ] No publiques `index.original.html`, `tests/`, `tools/` ni archivos `.tmp-*` (ya excluidos en `.netlifyignore`).
- [ ] Revisa que el modo demo esté desactivado (`DEMO_MODE = false`) antes de cargar datos reales.
- [ ] Decide si usarás Supabase Auth + RLS para datos de pacientes; no uses `localStorage` con datos reales en producción.
- [ ] Verifica el 2FA del administrador: si lo activas en un despliegue real, necesitas un canal para enviar el código.
- [ ] Limita el acceso al panel de administración y guarda copias de seguridad cifradas.
