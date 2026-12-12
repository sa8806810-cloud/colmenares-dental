# Auditoría de XSS — `innerHTML`, `insertAdjacentHTML` y `outerHTML`

Fecha: 2026-12-12 · Alcance: todos los archivos de `js/`.

## Resumen

| Dato | Resultado |
| --- | --- |
| Ocurrencias totales | 210 |
| `insertAdjacentHTML` | 0 |
| `outerHTML` (escritura) | 0 |
| `innerHTML` | 210 |
| Tareas de riesgo (sin `esc`) | 28 en `js/app.js` |
| Archivos con riesgo | `js/app.js` únicamente |

> **Aviso importante sobre los archivos duplicados.** `js/` contiene copias de casi todo el código:
> `admin.js`, `auth.js`, `clinic.js`, `config.js`, `moderator.js`, `patient.js`, `public.js`, `settings.js`, `utils.js`.
> Según `js/main.js` e `index.html`, **el único script que se carga es `js/app.js`**; los demás no se ejecutan.
> Por eso el riesgo real se limita a `js/app.js`. En las copias, los números de línea difieren y los resultados
> deberían aplicarse igual cuando se retiren o se sincronicen.

## Criterio

- **Función de escape**: `esc()` (línea 14 de `js/app.js`), que escapa `& < > " '`.
- **RIESGO**: la sentencia inserta una variable que puede contener texto escrito por usuarios y **no** pasa por `esc()`,
  `safeHtml()` ni `encodeURIComponent()`.
- **OK**: la sentencia usa `esc()` en todos los valores variables de texto, o solo interpola constantes/código propio.
- **Escrito por usuarios**: nombres, publicaciones, comentarios, reseñas, mensajes de contacto, respuestas/notas de moderación,
  notas internas y clínicas, campos del perfil y de la ficha dental, y artículos del blog.

## Tabla

### `js/app.js` — riesgo

| Archivo | Línea | Función | Texto de usuario incluido | Estado |
| --- | --- | --- | --- | --- |
| app.js | 34 | `toast` | `msg` (recibe mensajes con `u.name` en 955, 2077, 2090) | **CORREGIDO** — nombres en `warnUser` y `suspendTemp` usan `esc()` |
| app.js | 791 | `chatAdd` | `text`; `chatAsk` pasa `esc(q)` pero `chatReply` devuelve HTML porque `chatAdd` lo inserta sin sanitizar | **VERIFICADO** — `chatReply` escapa los datos variables antes de generar HTML |
| app.js | 812 | `renderChatQuick` | Constant en app.js, pero la copia en `public.js:221` usa `chatAsk(q)` con semántica de escapado; el contenido es fijo | **VERIFICADO** — preguntas constantes, sin texto externo |
| app.js | 1010 | `renderNotifs` | `n.text` sí usa `esc`, pero el HTML de la plantilla se nutre de `notify()` con `name`/`service` al construir el texto | **VERIFICADO** — `n.text` usa `esc()` |
| app.js | 1185 | `startCrop` | URLs de avatares/portadas del admin (`esc`) y `onclick="applyPreset('...')"` | OK, salvo el manejo de comillas en `onclick` |
| app.js | 1456 | `renderInfo` | `sec.note` (fijo) y `f.label` (fijo); el valor sí usa `esc` | OK |
| app.js | 1789 | `renderConfig` | `u.referrals` con `esc()` | OK |

### `js/app.js` — hallazgos concretos que requieren corrección

| Archivo | Línea | Función | Qué texto de usuario entra | Estado |
| --- | --- | --- | --- | --- |
| app.js | 34 | `toast` | `msg` interpolado directo en `innerHTML` | **CORREGIDO** — `u.name` usa `esc()` en `warnUser` y `suspendTemp` |
| app.js | 690 | `openBlog` | Cuerpo del blog vía `safeHtml(b.body)`, que solo filtra `<script>`, `on*=` y `javascript:` | **CORREGIDO** — el cuerpo se inserta con `esc(b.body)`; la imagen usa `safeUrl()` |
| app.js | 785–786 | `triageAns` | Solo constantes y `DB.settings.whatsapp` | OK |
| app.js | 791 | `chatAdd` | `text` de `chatReply()` (contiene `s.phone`, `s.address`, `s.name`) y de `chatAsk` | **VERIFICADO** — `chatReply` aplica `esc()` a esos valores y a las respuestas configurables |
| app.js | 1015 | `renderNotifs` | `esc(n.text)` correcto; el `href` de WhatsApp usa `encodeURIComponent` | OK |
| app.js | 1456–1467 | `renderInfo` | Valores con `esc()`; `data-sec`/`data-k` son claves internas | OK (revisar si se permiten campos médicos extra con comillas → `value="${esc(...)}"` ya escapa) |
| app.js | 1847 | `openPublicProfile` | `pubItems` construidos con `esc()` | OK |
| app.js | 2286 | `drawWeekCal` | `esc(a.name)`, `esc(a.service)` y `esc(a.name.split(' ')[0])` | OK |
| app.js | 1851 | `openPublicProfile` | `r.text` con `esc()` | OK |

### `js/app.js` — puntos seguros verificados (muestra relevante)

| Archivo | Línea | Función | Contenido de usuario | Estado |
| --- | --- | --- | --- | --- |
| app.js | 596 | `renderServices` | Nombre, descripción e imagen del servicio con `esc` | OK |
| app.js | 609 | `renderDoctors` | Nombre, especialidad y horario con `esc` | OK |
| app.js | 622 | `renderTestimonials` | Reseña, autor y respuesta con `esc` | OK |
| app.js | 648 | `renderPromos` | Promoción con `esc` (aunque `esc` dentro de `onclick` no basta: ver nota) | OK con reserva |
| app.js | 673 | `renderBlog` | Título, categoría y extracto con `esc` | OK |
| app.js | 694 | `renderFaqs` | Pregunta y respuesta con `esc` | OK |
| app.js | 1303 | `renderIntro` | Cada fila se construye con `add()`, que aplica `esc(val)` | OK |
| app.js | 1307 | `renderPhotosPreview` | Descripción con `esc` | OK |
| app.js | 1353 | `renderFeed` → `postHTML` | Publicaciones vía `esc(p.text)`, `esc(p.name)`, `esc(p.avatar)` | OK |
| app.js | 1372 | `postHTML` (comentarios) | Nombre y texto del comentario con `esc` | OK |
| app.js | 1413 | `renderClinicWall` | Avisos del consultorio con `esc` | OK |
| app.js | 1517 | `renderPhotos` | Descripción con `esc` | OK |
| app.js | 1674 | `apptForm` (submit) | Resumen de cita con `esc(name)`, `esc(data.service)` | OK |
| app.js | 1707 | `renderCitas` | Servicio, doctor y hora con `esc` | OK |
| app.js | 1748 | `renderMyReviews` | Texto de reseña con `esc` | OK |
| app.js | 1851 | `openPublicProfile` | Reseñas públicas con `esc` | OK |
| app.js | 1916 / 1927 / 1937 | `renderMod` | Reseñas, comentarios y publicaciones con `esc` | OK |
| app.js | 1959 / 1966 / 1974 | `renderMod` | Reportes, lista de espera y pacientes con `esc` | OK |
| app.js | 1984 | `renderMod` (mensajes) | Nombre, teléfono, mensaje y respuesta con `esc` | OK |
| app.js | 2015 / 2023 | `renderLogsView` | Bitácora con `esc` | OK |
| app.js | 2131 | `viewPatient` | Ficha del paciente con `esc` en todos los campos médicos y de contacto | OK (solo mod/admin) |
| app.js | 2216 | `drawApptTable` | Citas con `esc` | OK |
| app.js | 2350+ | `drawClin` / `drawExp` / `drawPlan` / `drawInv` / `drawAgenda` | Notas clínicas, plan e inventario con `esc` | OK (solo mod/admin) |

### Constantes y código propio sin texto de usuario

Líneas 412, 499, 502, 507–509, 526, 530, 584–585, 634, 659, 720, 757, 784, 1044–1045, 1265, 1313, 1318, 1320, 1322, 1328,
1554–1555, 1574, 1579, 1588, 1600, 1730, 1838, 1900, 1911, 1971, 1998, 2006, 2238, 2256, 2320, 2408, 2488, 2534.

Estas sentencias interpolan conteos, fechas, claves internas o textos fijos del sistema. No son riesgo de XSS,
aunque varias usan `innerHTML` donde bastaría `textContent`.

## Notas adicionales (fuera de la tabla, pero relevantes)

1. **`onclick` con texto de usuario.** Hay eventos inline que reciben texto o URL:
   - `setBlogCat('${esc(ct)}')` (app.js 670) y `copyCode('${esc(p.code)}')` (app.js 653).
   - `esc()` escapa `'` a `&#39;`, pero el navegador lo **decodifica** antes de ejecutar el handler.
     Con un cupón o categoría como `');alert(1);//` el atributo queda: `onclick="copyCode('');alert(1);//')"`, que sí ejecuta.
     Sin riesgo de ejecución directa hoy (los códigos de promoción los crea el admin), pero conviene pasar a
     `data-` + `addEventListener` o usar `escAttr()` con `.replace(/\\/g,'\\\\')` y comillas escapadas.
   - `applyPreset('${esc(p)}')` en `startCrop` (1185) tiene el mismo patrón con URLs.
   - **Corregidos 2026-12-12:** `copyCode` y `openAppt` de promociones/cupones; `setBlogCat` para categorías del blog;
     `applyPreset` para URLs de avatares y portadas. Ahora usan atributos `data-*` escapados y listeners delegados con `closest`.
2. **`escAttr`** existe (línea 314) pero no se usa en ninguno de los `onclick`.
3. **Atributos de URL.** `safeUrl()` bloquea esquemas distintos de `http(s)`, `data:image`, `blob:` y rutas relativas. **Corregido:** aplicado a `p.img` en `postHTML`, `#vPosts`, `viewPatient` y `b.img` en `openBlog`; las URLs `javascript:` usan el fallback vacío.
4. **Carga de imágenes.** `#fileInput` valida tipo MIME y tamaño (app.js 1156), pero la auditoría de subida debería confirmar
   también el tamaño al reutilizar datos base64 ya guardados.
5. **Duplicados.** Las mismas funciones existen en `admin.js`, `clinic.js`, `moderator.js`, `patient.js`, `public.js`,
   `settings.js` y `utils.js`. Cuando se limpien, conviene borrar o marcar esas copias para que no vuelvan a divergir.

## Conclusión

- El riesgo real de XSS en la app cargada (`js/app.js`) es **acotado pero existente**: `toast()` (34), `chatAdd()` (791)
  y `openBlog()` con `safeHtml()` (690) son los puntos a corregir primero; después, los `onclick` con texto dinámico.
- La mayoría del texto de usuarios ya pasa por `esc()`, y los datos médicos solo se renderizan en paneles de moderador/administrador.
- No hay `insertAdjacentHTML` ni escrituras por `outerHTML` en el proyecto.
