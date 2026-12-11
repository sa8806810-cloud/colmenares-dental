# Arquitectura

El proyecto conserva HTML, CSS y JavaScript puros.

- `index.html`: estructura de la interfaz y carga del script principal.
- `css/`: estilos divididos por responsabilidad.
- `js/app.js`: aplicación consolidada para conservar el orden original de inicialización.
- `manifest.json` y `sw.js`: PWA real.
- `index.original.html`: respaldo intocable de la versión original.

Los datos se almacenan en `localStorage`; `cds_db_v1` contiene el esquema de datos y `cds_schema_version` registra la versión. Las cuentas demo se convierten a PBKDF2 al iniciar.
