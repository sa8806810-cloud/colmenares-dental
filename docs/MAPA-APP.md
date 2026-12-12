# Mapa de `js/app.js` — líneas 1 a 300

Resumen del arranque de `js/app.js` (archivo único con toda la lógica del sitio).
No incluye lo que está después de la línea 300.

## 1. Cabecera y utilidades (líneas 1–48)

Comentario de cabecera con las cuentas demo (admin, moderador, paciente).

| Elemento                  | Línea | Qué hace                                                                                           |
| ------------------------- | ----- | -------------------------------------------------------------------------------------------------- |
| `$`, `$$`                 | 12–13 | Atajos de `querySelector` / `querySelectorAll`                                                     |
| `esc`                     | 14    | Escapa `& < > " '` para insertar texto de usuario en HTML                                          |
| `uid`                     | 15    | Genera identificadores únicos locales                                                              |
| `money`                   | 16    | Formato de pesos con `es-MX`                                                                       |
| `dISO`                    | 17–24 | Fecha `AAAA-MM-DD` con desplazamiento en días                                                      |
| `fmtDate`, `fmtDateShort` | 25–26 | Fechas legibles en español                                                                         |
| `timeAgo`                 | 27    | "hace X min / h / días"                                                                            |
| `initials`, `avatarFor`   | 28–29 | Iniciales y avatar SVG de respaldo                                                                 |
| `starsHTML`               | 30    | Estrellas de calificación                                                                          |
| `toast`                   | 31–36 | Notificaciones flotantes (inserta `msg` con `innerHTML`)                                           |
| `download`                | 37–39 | Descarga de blobs (respaldos, CSV)                                                                 |
| `openModal`, `closeModal` | 40–41 | Control de modales y `overflow` del body                                                           |
| `confirmAction`           | 42–45 | Modal propio de confirmación (sustituye a `window.confirm`)                                        |
| Listeners globales        | 46–48 | Cierre de modales por `data-close`, clic en overlay y tecla `Escape` (el modal 2FA queda excluido) |

## 2. Base de datos en `localStorage` (líneas 50–60)

- `DB_KEY = 'cds_db_v1'`, `SCHEMA_KEY = 'cds_schema_version'`, `SCHEMA_VERSION = 2`.
- `DEMO_PASSWORDS`: mapa correo → contraseña **en texto plano** para las cuentas demo
  (`admin@colmenares.com`, `moderador@colmenares.com`, `paciente@demo.com`, `roberto@mail.com`, `fer@mail.com`).
  Es la base de la migración a hash PBKDF2 de la Fase 7.

## 3. Imágenes predeterminadas (líneas 61–70)

`DEFAULT_COVERS` (4 portadas de Unsplash) y `DEFAULT_AVATARS` (6 avatares de pravatar).

## 4. Fábricas de usuario (líneas 71–83)

`mkProfile`, `mkMedical`, `mkEmergency`, `mkPrivacy` y `mkUser`, que arma el objeto de usuario
con `profile`, `medical`, `emergency`, `privacy`, `prefs`, cupones, suspensión, intentos fallidos y bloqueo.

## 5. `seedDB()` — datos de demostración (líneas 84–207)

Crea la base inicial completa:

- **Usuarios**: `u_admin`, `u_mod`, `u_pac`, `u_pac2`, `u_pac3` (con `pass: ''`, porque las contraseñas
  demo vienen de `DEMO_PASSWORDS`).
- **Catálogos**: 9 servicios (`s1`–`s9`, con precio, duración y cuidados posteriores),
  3 doctores (`d1`–`d3`), 3 artículos de blog, 6 FAQ, 3 promociones, convenios, 3 cupones globales,
  6 insumos de inventario y 4 imágenes de galería.
- **Contenido social**: 4 reseñas, 2 publicaciones (una del consultorio), 1 comentario, 2 fotos de paciente.
- **Operación**: 4 citas, 2 pagos, lista de espera, reportes, mensajes de contacto, bitácora, notificaciones vacías.
- **`settings`**: identidad del consultorio (dirección Allende 150, WhatsApp 3531120025), horarios,
  colores, tipografías, hero, textos de secciones, módulos activos, seguridad
  (`maxAttempts`, `lockMinutes`, `inactivity`, `twoFactor`), SEO, banner, redes sociales,
  `legal.privacy` / `legal.terms` (aviso de privacidad con derechos ARCO y términos),
  configuración del perfil y recompensa de referidos.

## 6. Carga, validación y migración (líneas 208–245)

- `let DB` (208).
- `backupCorruptStorage` (209–214): guarda una copia del JSON dañado antes de recuperarse.
- `validateDatabaseShape` (215–218): exige `users`, `appointments` y `settings`.
- `migrateDatabase` (219–228): migración a versión 2 (bitácora y `settings`).
- Bloque `try/catch` (229–243): lee `localStorage`, valida, migra o siembra; si falla, respalda y resiembra.
- Persistencia de la versión de esquema (244–245).

## 7. `ensureDBDefaults()` (líneas 246–313)

Completa datos faltantes sin romper los existentes: `beforeAfter`, `chatbotRules`,
logo/favicon/footer, zona horaria, contadores, "por qué elegirnos", textos de secciones,
configuración de perfil (portadas, avatares, insignias, campos médicos extra),
`maxPerHour`, horarios por doctor y `bookable` en servicios. Se ejecuta en la línea 313.

## Observaciones para la Fase 7 (seguridad y privacidad)

- Ya existe `esc` para escapar texto, pero `toast()` y otros puntos usan `innerHTML` con contenido variable.
- Las contraseñas demo siguen en claro en `DEMO_PASSWORDS`; los usuarios se siembran con `pass: ''`.
- Los textos legales ya mencionan derechos ARCO, pero **no** incluyen el aviso de que son ejemplos
  que debe revisar un profesional legal.
- La ficha médica (`medical`) y el expediente (`records`) viven en el mismo objeto de usuario que se
  exporta en respaldos; hay que revisar cada punto de renderizado y exportación.

