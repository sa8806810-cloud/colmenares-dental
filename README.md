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
