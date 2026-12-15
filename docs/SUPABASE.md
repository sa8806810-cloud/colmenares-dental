# Diseño de migración a Supabase

**Alcance actual:** diseño SQL (`schema.sql`, `policies.sql`, `fix-views.sql`) y adaptador público inicial (`js/data-supabase.js` + `js/config.js` + carga de lectura pública en `js/app.js` cuando `DATA_BACKEND = 'supabase'`). Con `DATA_BACKEND = 'local'` (valor por defecto), la app sigue usando el almacenamiento local. El SQL debe aplicarse y probarse en un proyecto Supabase aislado antes de usar datos reales.

## Entidades actuales y destino

`js/app.js` guarda casi todo el dominio en un solo objeto `DB` bajo `cds_db_v1` y también gestiona la sesión. Los archivos duplicados que antes existían en `js/` (`storage.js`, `utils.js`, `public.js`, etc.) se eliminaron; `index.html` solo carga `js/config.js`, `js/data-supabase.js` y `js/app.js`.

| Entidad local (`DB`) | Tablas propuestas | Relación y notas |
| --- | --- | --- |
| `users` | `auth.users`, `profiles`, `public_profiles`, `patient_private_details`, `patient_medical_details` | `profiles.id = auth.users.id`; `profiles.role` solo admite paciente, moderador o administrador. El perfil social separa datos de identidad y campos clínicos. |
| `services` | `services` | Precio nullable; nunca se inventa una tarifa. `appointments.service_id` y planes apuntan al servicio. |
| `doctors` | `doctors`, `doctor_hours` | Horario por doctor en filas por día. |
| `appointments` | `appointments`, `appointment_waitlist` | Cita relaciona paciente, servicio y doctor; lista de espera puede tener paciente registrado o contacto capturado. |
| `reviews` y testimonios | `reviews` | Testimonios no son entidad separada hoy: son reseñas aprobadas. Estados pendiente/aprobada/rechazada. |
| `posts`, `comments`, likes | `posts`, `comments`, `post_likes` | FK de comentarios y likes a publicación; autor ligado a `profiles`. |
| `reports` | `reports` | `target_type` + `target_id` conserva el destino polimórfico existente. |
| `photos` | `user_photos` | Dueño, álbum, descripción y privacidad; objetos en Storage. |
| `gallery`, `beforeAfter` | `gallery_items`, `before_after_cases` | Rutas de objetos separadas de los metadatos y títulos. |
| `coupons`, cupones personales y referidos | `coupons`, `patient_coupons`, `referrals` | Cupón global separado de la copia asignada a paciente. |
| `promos`, `convenios` | `promotions`, `promotion_partners` | Vigencia e indicador activo tipados. |
| `blog`, `faqs` | `blog_posts`, `faqs` | Blog con estado y fecha de publicación; FAQ con orden y palabras clave. |
| `payments` | `payments` | Paciente, cita opcional, monto, método y fecha. |
| `records` | `clinical_records`, `clinical_staff_notes`, `odontogram_teeth`, `tooth_history`, `treatment_plans`, `treatment_plan_items`, `clinical_prescriptions`, `clinical_attachments` | El objeto local `records[userId]` se normaliza por paciente y por pieza/partida; archivos clínicos no van en filas Base64. |
| `inventory` | `inventory_items` | Existencias numéricas y mínimo para alertas. |
| `messages` | `contact_messages` | Remitente, mensaje y estado de atención. |
| `logs` | `audit_logs` | Inserción y lectura de personal; sin actualización ni borrado desde cliente. |
| `notifications` | `notifications` | Dueño y cita opcional; paciente solo puede cambiar `is_read`. |
| `bannedWords` | `moderation_terms` | Términos activos de moderación. |
| `settings` | `site_settings`, `admin_settings`, `clinic_hours` | Configuración pública separada de límites, seguridad y módulos internos. |
| `chatbotRules` | `chatbot_rules` | Reglas activas de respuesta. |

Todas las tablas de dominio usan UUID como clave nueva y `legacy_id` cuando deben conservar el ID string del almacén local. La migración futura debe crear primero un mapa `legacy_id → UUID`; nunca asumir que `u_pac` o `a1` son UUID.

## Autenticación y roles

- Supabase Auth será la única fuente de identidad, correo y contraseña. El cliente usa `signInWithPassword`, `signUp`, `signOut` y recuperación/actualización de contraseña de Auth; no almacena hash PBKDF2 propio.
- Un trigger de `auth.users` crea `profiles` con `role = 'paciente'`. El metadata enviado desde el navegador no puede escoger un rol.
- El primer administrador se crea manualmente en Authentication del Dashboard. El trigger crea su perfil como paciente; luego el operador identifica su UUID en Table Editor y cambia `profiles.role` a `administrador`. No se expondrá una función o formulario público para elevarse.
- La app actual compara el rol `admin`; el adaptador futuro mapeará `administrador ↔ admin` en el límite de datos, sin renombrar componentes durante la primera etapa.
- `private.has_any_role()` sirve a las políticas sin conceder lectura pública de perfiles. `public.get_public_profile(uuid)` (definida en `supabase/fix-views.sql`) proyecta solo los campos permitidos por las preferencias de privacidad sin exponer vistas `SECURITY DEFINER` ni consultas anónimas sobre `profiles`. Las notas internas clínicas van en `clinical_staff_notes`, accesible solo a moderador/administrador.

## Claves locales observadas

- `cds_db_v1`: base monolítica con todas las entidades de la tabla anterior.
- `cds_schema_version`: versión del formato local; en Postgres se reemplaza por migraciones SQL versionadas, no por una fila editable desde cliente.
- `cds_session`: sesión actual que migra a la sesión gestionada por Supabase Auth; ya existe copia en `sessionStorage` cuando el usuario no marca “Recordarme”.
- `cds_theme`, `cds_a11y_font`, `cds_a11y_contrast`, `cds_a11y_animation`, `cds_a11y_open`, `cds_cookies`: preferencias locales de dispositivo; no son datos del consultorio y pueden quedarse en `localStorage`.
- `cds_db_v1_corrupto_*`, `cds_db_v1_pre_importa_*`: respaldos temporales del JSON local. Se requieren exportación/migración local y confirmación explícita antes de eliminarlos.

## Capa de datos propuesta

Agregar en Fase 2 `js/data-supabase.js` con operaciones asíncronas por dominio. El selector `DATA_BACKEND = 'local' | 'supabase'` elige entre el adaptador local actual y el de Supabase. El modo `local` debe seguir usando las claves y el flujo actual sin cambios.

No conviene simular `saveDB()` subiendo el objeto entero a una tabla: rompería RLS por fila, causaría sobrescrituras concurrentes y podría enviar datos clínicos con contenido público. La interfaz común debe ser por repositorio, por ejemplo:

- `auth.signIn / signUp / signOut / resetPassword / getSession`
- `site.getPublicSettings / services.listPublic / doctors.listPublic / blog.listPublic / reviews.listApproved`
- `appointments.listMine / create / cancel / reschedule`
- `profiles.getMine / updateMine`
- `clinical.getMine / staffGetPatient / updateRecord / uploadAttachment`
- operaciones CRUD administrativas con resultados `{ data, error }`.

La capa local implementará los mismos métodos con sus lecturas/mutaciones síncronas existentes; la capa Supabase devolverá promesas. Las pantallas renderizarán después de `await` y mostrarán estado de carga/error. No debe guardarse un objeto `DB` global en memoria como autoridad de escritura.

## Orden de conversión y funciones actuales afectadas

1. **Configuración pública, servicios y blog**: bootstrap que hoy carga `DB` al evaluar `app.js`; `applySettings`, `renderServices`, `renderDoctors`, `renderPromos`, `renderBlog`, `renderFaqs`, `renderGallery`, `renderTestimonials`, `renderCotizador`, `openLegal` y carga de secciones. Convertir a `loadPublicSiteData()` asíncrona y renderizadores puros que reciban datos. Mantener la escritura en admin con `saveCustom*`, `saveGenSettings`, `saveHoursSettings` y formularios de contenido.
2. **Auth y perfiles**: listener de `#loginForm`, `#registerForm`, recuperación y cambio de contraseña; `completeLogin`, `logout`, `setSession`, `clearSession`, `updateNav`, `renderPatient`, `renderConfig`, `openPublicProfile`, `createUser`, `resetUserPass`. Retirar `DEMO_PASSWORDS`, `verifyUserPassword`, `derivePassword`, `setUserPassword` y `migratePasswordStorage` solo en el módulo auth cuando Supabase esté probado. La actual `#setupView` de creación del primer admin se reemplaza por estado informativo hasta que el rol se asigne en Dashboard.
3. **Citas**: `openAppt`, `renderSlots`, `notifyWaitlistForSlot`, handlers de guardar cita, `renderCitas`, `cancelAppt`, `rescheduleAppt`, `setApptStatus`, `deleteAppt`, recordatorios y confirmaciones. La disponibilidad/cupo debe validarse en servidor o en una transacción/RPC para evitar dos reservas simultáneas.
4. **Social y moderación**: `visiblePosts`, `renderFeed`, `renderClinicWall`, `addComment`, `toggleLike`, `editPost`, `deletePost`, `openReport`, `renderMyReviews`, `editReview`, `deleteReview`, `modReview`, `modComment`, `modPost`, `resolveReport`, fotos y perfiles públicos.
5. **Clínica y operación**: `getRecord`, `renderClinical`, `openTooth`, `setToothState`, `saveRecNotes`, `saveSignature`, `printRecipe`, `drawPlan`, `addPlanRow`, `removePlanRow`, `addPayment`, `printReceipt`, `drawInv`, `adjustStock`, `addInv`, y reportes. Los archivos de `pickFile()` hoy convertidos a Data URL se migran a uploads de Storage con rutas y URLs firmadas.
6. **Administración y bitácora**: convertir `saveCustomColors`, `saveCustomFonts`, `saveCustomHero`, `saveCustomSections`, `saveCustomModules`, `saveCustomContact`, `saveCustomStyle`, `saveCustomBanner`, `saveCustomProfile`, `saveGenSettings`, `saveSecuritySettings` y `saveHoursSettings`. Para el catálogo, `editService/deleteService`, `editDoctor/deleteDoctor`, `editBlog/deleteBlog`, `editFaq/deleteFaq`, `editBotRule/deleteBotRule`, `editPromo/deletePromo`, `editCoupon/deleteCoupon`, `addGallery/deleteGallery`. Para usuarios y operación, `createUser`, `changeRole`, `resetUserPass`, `toggleSuspendAdmin`, `editUserProfile`, `cleanProfile`, `deleteUser`, `msgRead`, `msgReply`, `msgArchive`, `removeWaitlist`, `addInv`, `adjustStock` y `deleteInv`. `log()` y `notify()` pasan a inserciones específicas; `audit_logs` no acepta update/delete.

En cada lote también se convierten los listeners de formulario/click que invocan esas funciones y los puntos que dependen de la mutación: `renderNotifs`, `renderAdmin`, `renderMod`, `renderContent` y las vistas de pacientes. No hacer `await` a `saveDB()` conservando escrituras globales; cada mutación debe llamar al método del repositorio que le corresponde.

## Buckets de Storage

`policies.sql` define:

- `profile-photos` público, imágenes JPEG/PNG/WebP, máximo 5 MiB.
- `profile-covers` público, imágenes JPEG/PNG/WebP, máximo 10 MiB.
- `clinic-gallery` público, imágenes JPEG/PNG/WebP, máximo 10 MiB; escritura solo admin.
- `clinical-files` privado, imágenes o PDF, máximo 25 MiB. Las rutas comienzan por UUID del paciente; lectura del dueño o de moderador/administrador. El frontend genera URLs firmadas de vida corta (por ejemplo 60 segundos) solo tras autorización.

Las políticas comprueban propietario/ruta, pero para archivos reales de salud Fase 2 debe añadir validación de tamaño y MIME en UI y servidor, nombres aleatorios, antivirus/escaneo si el alojamiento lo ofrece, y expiración corta. Nunca colocar expedientes en un bucket público ni usar URL pública para `clinical-files`.

## Variables y claves

Variables públicas para el cliente:

- `SUPABASE_URL`: URL del proyecto.
- `SUPABASE_ANON_KEY`: clave pública anon/publishable, protegida por Auth + RLS, no es un secreto.
- `DATA_BACKEND`: `local` durante migración y prueba; `supabase` al activar cada módulo probado.

El sitio actual es HTML estático y no carga `.env` automáticamente. En Fase 2 estas variables se inyectarán en el bundle/configuración pública de despliegue; nunca se subirán valores del proyecto del cliente al repositorio. La `service_role` key **nunca** va en HTML, JavaScript, variables de build expuestas, logs o Git. Si una operación necesita privilegios de servicio, debe ejecutarse en una función backend/Edge Function con secreto guardado solo en el entorno servidor.

## Riesgos y esfuerzo inicial

Estimación orientativa en días-persona para una persona que ya conoce el proyecto; incluye integración y pruebas de módulo, no auditoría regulatoria ni migración de contraseñas:

| Módulo | Esfuerzo | Riesgos principales |
| --- | ---: | --- |
| Esquema, Auth/RLS y entorno aislado | 3–5 | Errores de permisos; trigger de Auth; promoción inicial del admin. |
| Configuración pública, servicios y blog | 2–4 | Lecturas públicas exponen campos indebidos; HTML del blog requiere sanitización. |
| Perfiles y Auth | 3–5 | Contraseñas locales no se pueden transferir como credenciales Supabase; verificar correo y restablecer contraseñas. |
| Citas y lista de espera | 4–6 | Condiciones de carrera, zona horaria, capacidad y reprogramaciones concurrentes. |
| Publicaciones, comentarios, reseñas y reportes | 4–6 | Moderación, privacidad de contenido, suplantación y reglas RLS cruzadas. |
| Fotos públicas y perfiles | 2–4 | Consentimiento, borrado de Storage al borrar metadatos y caché de imágenes. |
| Pagos, cupones e inventario | 3–5 | Precisión de importes, uso simultáneo de cupón y consistencia del stock. |
| Expediente, odontograma y archivos clínicos | 5–8 | Datos personales sensibles, URLs firmadas, acceso de personal, retención y respaldo. |
| Panel admin, mensajes, reportes y bitácora | 3–5 | Operaciones elevadas, auditoría inmutable y exposición accidental de datos. |
| Migración local, regresión y publicación gradual | 4–7 | IDs, registros huérfanos, duplicados, rollback y pérdida de cambios hechos offline. |

**Total preliminar: 33–55 días-persona.** Se afina tras aprobar el esquema, definir política de contraseñas y confirmar requisitos de privacidad/retención aplicables al consultorio.

## Límites de este diseño

El SQL aún no se aplicó a un proyecto Supabase, por lo que debe revisarse en un proyecto desechable y probarse con sesiones anon, paciente, moderador y administrador antes de datos reales. En particular, el backend actual conserva `localStorage` y no sincroniza usuarios entre dispositivos; Supabase cambia ese modelo. Ningún token de Storage o política RLS sustituye los controles operativos, copias de seguridad y obligaciones de privacidad del consultorio.
