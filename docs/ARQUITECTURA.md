# Arquitectura

El proyecto conserva HTML, CSS y JavaScript puros.

- `index.html`: estructura de la interfaz y carga del script principal.
- `css/`: estilos divididos por responsabilidad.
- `js/app.js`: aplicación consolidada para conservar el orden original de inicialización.
- `manifest.json` y `sw.js`: PWA real.

Los datos locales se almacenan en `localStorage`. La instalación inicial guía la creación de la cuenta administradora.
