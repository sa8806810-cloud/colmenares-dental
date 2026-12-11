# Instrucciones del proyecto Colmenares Dental Studio

- Mantener HTML, CSS y JavaScript puros. No introducir frameworks.
- Toda la interfaz y la documentación dirigida al usuario deben estar en español de México.
- Usar 2 espacios de sangría y nombres descriptivos en camelCase para JavaScript y kebab-case para clases CSS.
- Escapar siempre el texto proporcionado por usuarios antes de insertarlo en HTML.
- Proteger atributos y URLs: bloquear esquemas `javascript:` y usar enlaces externos seguros.
- Nunca romper la compatibilidad de los datos existentes en `localStorage`; toda migración debe ser reversible o respaldada.
- No usar `window.prompt`, `window.alert` ni `window.confirm` nativos. Usar modales propios accesibles.
- Conservar todas las funciones, secciones, estilos y flujos existentes salvo cambios explícitamente solicitados.
- Crear un respaldo antes de cambios estructurales importantes y comparar con `index.original.html`.
- Verificar carga de página y consola después de cambios importantes.
- No registrar secretos ni datos médicos reales en el repositorio.
