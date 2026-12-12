# Mapa de la aplicación

La aplicación usa HTML, CSS y JavaScript sin framework. `index.html` carga `js/config.js` antes de `js/app.js`; la bandera `window.DEMO_MODE` controla el origen de los datos iniciales.

## Flujo de inicio

- `js/config.js`: configuración de modo de operación.
- `seedDB()`: conserva los datos de muestra cuando el modo de prueba está habilitado.
- `seedProductionDB()`: crea una base limpia con ajustes, servicios sin precio y horarios sin configurar.
- `ensureDBDefaults()`: agrega valores faltantes según el modo activo.
- La pantalla `#setupView` aparece cuando no existe ninguna cuenta administradora; el envío de `#initialAdminForm` crea el primer administrador.
- `setUserPassword()` y `derivePassword()` guardan la contraseña como hash PBKDF2 con sal.

## Áreas principales de `js/app.js`

- Funciones de utilería y sanitización: `esc()`, `safeUrl()`, `uid()`, formatos de fecha y moneda.
- Persistencia: carga, migración, validación, respaldo y `saveDB()` usando `localStorage`.
- Sesión y acceso: `completeLogin()`, `logout()`, `showView()` y validación de roles.
- Sitio público: `applySettings()`, `renderServices()`, `renderDoctors()`, `renderTestimonials()`, `renderBlog()`, `renderFaqs()` y `renderGallery()`.
- Panel de administración: ajustes generales, contenido, servicios, equipo, horarios, textos legales y restauración.
- PWA: registro del service worker en `sw.js` y sus recursos de caché.

## Estructura

- `css/`: estilos públicos, componentes, perfil, paneles e impresión.
- `assets/`: recursos estáticos e iconos.
- `docs/CHECKLIST-CLIENTE.md`: datos que el consultorio debe completar antes de publicar.
- `docs/dev/`: documentos de desarrollo excluidos del paquete de entrega.

La base local es una solución de instalación y operación local; para atender datos reales de pacientes en producción, revisa el alojamiento, control de acceso, respaldos y cumplimiento de privacidad del consultorio.
