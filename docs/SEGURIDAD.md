# Seguridad del sitio

Este documento resume las medidas aplicadas para reducir fugas de información y vectores de ataque, y aclara qué **no** puede garantizar una aplicación estática.

## Cabeceras HTTP

El archivo `_headers` (netlify / Cloudflare Pages / similares) y `vercel.json` (si se usa Vercel) definen:

- `Content-Security-Policy`: restringe orígenes de scripts, estilos, imágenes, fuentes y conexiones; `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`.
- `X-Frame-Options: DENY` (evita clickjacking).
- `X-Content-Type-Options: nosniff`.
- `Referrer-Policy: strict-origin-when-cross-origin`.
- `Permissions-Policy`: desactiva geolocalización, micrófono, cámara y pagos.
- `Strict-Transport-Security` (HSTS) cuando el sitio se sirve por HTTPS.

Si el alojamiento no soporta `_headers`, configure estas cabeceras en el servidor (Apache: `Header set`; Nginx: `add_header`; IIS: `web.config`). Si sirve solo en local (`npx serve`, Python `http.server`), las cabeceras HTTP no se aplican; sigue vigente el `<meta http-equiv="Content-Security-Policy">` del HTML y `Referrer-Policy`.

## Lo que se puede y no se puede “bloquear”

- **F12 / herramientas de desarrollo no se pueden bloquear de forma confiable.** El navegador pertenece al usuario: puede abrir DevTools desde el menú, con atajos, o desconectando JavaScript. Los scripts que “bloquean F12” son eludibles, rompen herramientas legítimas y la accesibilidad. Este proyecto **no** incluye ese bloqueo.
- Lo que sí importa es que **el código y los datos de un usuario no permitan comprometer a otros ni a la operación**:
  - No hay datos de pacientes reales en el repositorio ni en los archivos fuente.
  - En modo local los datos vienen del `localStorage` del propio dispositivo (son del usuario que abre el sitio).
  - Las vistas de panel verifican rol (`requireRole`) y bloquean acceso directo a `#modView`/`#adminView`.
  - Datos clínicos y de pago se muestran solo a administrador/moderador o al propio paciente; el perfil público filtra campos por preferencia de privacidad.

## Controles aplicados en el código

- **XSS**: se escapa el texto de usuario con `esc()` antes de insertarlo en HTML; URLs pasan por `safeUrl()` (solo `http(s)`, `data:image/*;base64`, `blob:` y rutas relativas); los `onclick` con datos usan atributos `data-*`/listeners delegados; `toast()` usa `textContent`; el chat inserta mensajes propios con `textContent`.
- **Contraseñas**: se guardan como PBKDF2-SHA256 con sal única (100 000 iteraciones). Nunca se exportan hashes/sal en respaldos JSON ni en “Descargar mis datos”.
- **Sesión**: expira por inactividad y por duración máxima (`sessionHours`, por defecto 12 h); se cierra en todas las pestañas al cerrarse en una (`storage`); el bloqueo por intentos fallidos ya existía.
- **2FA admin**: código generado con `crypto.getRandomValues` (no `Math.random`), expiración de 5 minutos y máximo 3 intentos. _En local no hay canal externo de envío: el código se muestra en pantalla; en un despliegue real debe enviarse fuera de banda y no mostrarse._
- **Recuperación de contraseña**: no revela qué correos están registrados (respuesta uniforme) y en modo producción no muestra códigos en pantalla.
- **Respaldo/importación**: el JSON exportado omite hashes/sal; al importar se valida la forma del objeto y la coherencia de roles, y se limita el tamaño (25 MB).
- **Service worker**: solo cachea recursos estáticos del mismo origen y navegación, no endpoints dinámicos ni orígenes externos.
- **Ventanas emergentes**: las ventanas de impresión se abren sin `opener` y con el contenido escapado.
- **Supabase**: `publicAsset` rechaza URL de hosts no confiables (solo el host del proyecto y Unsplash/Pexels); el perfil público valida UUID antes de llamar a la RPC. Las políticas RLS de `supabase/` restringen cada tabla; debe aplicarlas el operador en su proyecto.

## Pendiente para un despliegue con backend

- Las operaciones de **Auth, citas, clínica y administración están en `localStorage`**; para datos reales de pacientes use Supabase Auth + RLS (ver `docs/SUPABASE.md`) o un backend equivalente.
- El script de esta página usa `'unsafe-inline'` por los `onclick` y estilos inline existentes; para eliminar esa excepción habría que refactorizar a listeners y CSP con nonce/hash.
- Configure HTTPS, copias de seguridad cifradas, política de retención de datos y un proceso de revisión legal (ver `docs/CHECKLIST-CLIENTE.md`).

