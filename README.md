# Colmenares Dental Studio

Sitio público y panel administrativo local para Colmenares Dental Studio.

## Ejecutar en Windows

Requisitos: Node.js 18 o superior, o Python 3.

```powershell
Set-Location C:\Proyectos\colmenares-dental
npm install
npm run start
```

Abrir `http://localhost:5500`.

Alternativa con Python:

```powershell
python -m http.server 5500
```

## Desarrollo

```powershell
npm run dev
npm run lint
npm run format
npm test
```

## Modo demo

El proyecto se entrega con `DEMO_MODE = false` en `js/config.js`. Para habilitar datos de prueba, cambia el valor a `true`; borra los datos locales del navegador para que se creen las cuentas demo.

- Administrador: `admin@colmenares.com` / `Admin123!`
- Moderador: `moderador@colmenares.com` / `Mod123!`
- Paciente: `paciente@demo.com` / `Demo123!`

Las contraseñas se protegen localmente con PBKDF2 y una sal por usuario. Esta protección es una simulación local y no reemplaza autenticación de servidor.

## Datos locales

Los datos se guardan en `localStorage` con las claves principales `cds_db_v1`, `cds_schema_version`, `cds_session`, `cds_theme` y `cds_cookies`.

Para limpiar durante desarrollo, abre DevTools > Application:

1. Service Workers > Unregister.
2. Storage > Clear site data.
3. Recarga con caché vacía.

## PWA

`manifest.json` y `sw.js` están en la raíz. El service worker usa caché versionada y elimina cachés anteriores al activarse.

## Desplegar en Netlify

El repositorio está listo para desplegar como sitio estático:

- `netlify.toml`: directorio de publicación (`.`) y comando de verificación `npm run verify:ci` (no requiere dependencias externas).
- `_headers`: cabeceras de seguridad (CSP, X-Frame-Options, Referrer-Policy, HSTS, Permissions-Policy) que Netlify aplica automáticamente.
- `.netlifyignore`: excluye `docs/dev/`, `tests/`, `tools/`, `supabase/`, `package.json`, `.vscode/`, temporales, etc., para no publicar archivos de desarrollo.
- `404.html`, `robots.txt` y `sitemap.xml` (reemplaza la URL en `sitemap.xml` por el dominio real).

Pasos:

1. Crea un sitio en Netlify y conecta el repositorio (o arrastra la carpeta al panel de *Deploys* si publicas sin Git).
2. Deja el comando de build vacío o usa el del `netlify.toml` (`npm run verify:ci`). No hay paso de compilación: el sitio es estático.
3. Publica y confirma que `https://tu-dominio/` carga el sitio. Revisa en DevTools > Network que las respuestas incluyan las cabeceras de `_headers`.
4. Opcional: activa HTTPS y añade el dominio personalizado.

> **Importante para producción:** esta versión guarda los datos en `localStorage` (es una instalación local de demostración/prueba). Si vas a publicar en internet y a captar datos reales de pacientes, usa Supabase Auth + RLS (`docs/SUPABASE.md`) antes de cargar datos identificables. Ver `docs/SEGURIDAD.md`.
