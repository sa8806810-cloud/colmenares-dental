'use strict';

/* ---------- ADMINISTRADOR ---------- */
let chartInsts = {};
function renderAdmin(section) {
  if (!guardRole(['admin'])) return;
  const titles = { dashboard: 'Resumen', custom: 'Personalización', users: 'Usuarios', appointments: 'Citas', patients: 'Pacientes', clinical: 'Clínica', content: 'Contenido', backup: 'Respaldo', settings: 'Configuración', logs: 'Bitácora' };
  $('#adminTitle').textContent = titles[section] || 'Panel';
  $('#adminUserChip').textContent = currentUser.name + ' · Administrador';
  const c = $('#adminContent');
  if (section === 'dashboard') {
    renderSkeleton(c);
    setTimeout(() => {
      if ($('#adminView').style.display === 'none' || $('#adminTitle').textContent !== 'Resumen') return;
      const today = dISO(0), week = dISO(-7);
      const monthKey = today.slice(0, 7);
      const income = DB.payments.filter(p => p.date.startsWith(monthKey)).reduce((a, p) => a + p.amount, 0);
      const balances = DB.users.filter(u => u.role === 'paciente').reduce((a, u) => { const r = DB.records[u.id]; if (!r) return a; return a + r.plan.reduce((x, p) => x + (p.price - p.discount - p.paid), 0); }, 0);
      c.innerHTML = `<div class="stat-grid">
        ${statCard('fa-users', '#0F8B8D', DB.users.filter(u => u.role === 'paciente').length, 'Total pacientes')}
        ${statCard('fa-calendar-day', '#f5b301', DB.appointments.filter(a => a.date === today && a.status !== 'cancelada').length, 'Citas del día')}
        ${statCard('fa-calendar-week', '#7c5cd6', DB.appointments.filter(a => a.date >= week && a.status !== 'cancelada').length, 'Citas de la semana')}
        ${statCard('fa-comments', '#e8a13a', DB.reviews.filter(r => r.status === 'pendiente').length + DB.comments.filter(x => x.status === 'pendiente').length, 'Comentarios pendientes')}
        ${statCard('fa-flag', '#e5484d', DB.reports.filter(r => r.status === 'pendiente').length, 'Reportes pendientes')}
        ${statCard('fa-money-bill-wave', '#1f9d66', money(income), 'Ingresos del mes')}
        ${statCard('fa-wallet', '#f96d3f', money(balances), 'Saldos pendientes')}
        ${statCard('fa-boxes-stacked', '#b91c1c', DB.inventory.filter(i => i.stock <= i.min).length, 'Alertas de inventario')}
      </div>
      <div class="grid-2">
        <div class="mini-card"><h4>Citas por mes</h4><canvas id="ch1" height="170"></canvas></div>
        <div class="mini-card"><h4>Servicios más solicitados</h4><canvas id="ch2" height="170"></canvas></div>
        <div class="mini-card"><h4>Nuevos pacientes</h4><canvas id="ch3" height="170"></canvas></div>
        <div class="mini-card"><h4>Ingresos</h4><canvas id="ch4" height="170"></canvas></div>
      </div>`;
      drawAdminCharts();
    }, 120);
  }
  else if (section === 'custom') { renderCustom(c); }
  else if (section === 'users') { renderUsers(c); }
  else if (section === 'appointments') { renderApptSection(c); }
  else if (section === 'patients') {
    c.innerHTML = `<div class="filter-bar"><input class="input" id="patSearch" placeholder="Buscar paciente..." style="flex:1; min-width:220px;"><button class="btn btn-ghost btn-sm" onclick="exportPatientsCSV()"><i class="fa-solid fa-file-csv"></i> Exportar CSV</button></div><div id="patList"></div>`;
    const draw = q => {
      const list = DB.users.filter(u => u.role === 'paciente' && (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)));
      $('#patList').innerHTML = list.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Paciente</th><th>Contacto</th><th>Citas</th><th>Pagos</th><th>Acciones</th></tr></thead><tbody>
      ${list.map(u => `<tr><td><img class="avatar-sm" src="${esc(avatarFor(u))}" alt=""> ${esc(u.name)}</td><td>${esc(u.phone)}<br><small style="color:var(--muted);">${esc(u.email)}</small></td><td>${DB.appointments.filter(a => a.userId === u.id).length}</td><td>${money(DB.payments.filter(p => p.userId === u.id).reduce((a, p) => a + p.amount, 0))}</td>
      <td><div class="tbl-actions"><button class="mini-btn" title="Ver ficha" onclick="viewPatient('${u.id}')"><i class="fa-solid fa-eye"></i></button><button class="mini-btn" title="Limpiar perfil" onclick="cleanProfile('${u.id}')"><i class="fa-solid fa-eraser"></i></button><button class="mini-btn danger" title="Eliminar" onclick="deleteUser('${u.id}')"><i class="fa-solid fa-trash"></i></button></div></td></tr>`).join('')}
      </tbody></table></div>` : '<div class="empty"><i class="fa-solid fa-users"></i>Sin resultados.</div>';
    };
    draw(''); $('#patSearch').addEventListener('input', e => draw(e.target.value.toLowerCase()));
  }
  else if (section === 'clinical') { renderClinical(c); }
  else if (section === 'content') { renderContent(c); }
  else if (section === 'backup') {
    const mods = [['citas', 'Citas'], ['pacientes', 'Pacientes'], ['comentarios', 'Comentarios y reseñas'], ['publicaciones', 'Publicaciones'], ['pagos', 'Pagos'], ['inventario', 'Inventario']];
    c.innerHTML = `<div class="grid-2" style="align-items:start;">
      <div class="mini-card"><h4><i class="fa-solid fa-file-export"></i> Exportar reportes (CSV / JSON)</h4>
        <button class="btn btn-primary btn-block" style="margin-bottom:14px;" onclick="exportJSON()"><i class="fa-solid fa-database"></i> Respaldo completo del sitio (JSON)</button>
        ${mods.map(([k, l]) => `<div class="summary-row" style="align-items:center;"><span><b>${l}</b></span><span style="display:flex; gap:6px;"><button class="btn btn-ghost btn-sm" style="padding:5px 12px; font-size:.76rem;" onclick="exportCSV('${k}')"><i class="fa-solid fa-file-csv"></i> CSV</button><button class="btn btn-ghost btn-sm" style="padding:5px 12px; font-size:.76rem;" onclick="exportJSONSection('${k}')"><i class="fa-solid fa-file-code"></i> JSON</button></span></div>`).join('')}
      </div>
      <div class="mini-card"><h4><i class="fa-solid fa-file-import"></i> Importar / Restaurar</h4>
        <button class="btn btn-ghost btn-block" style="margin-bottom:10px;" onclick="$('#importInput').click()"><i class="fa-solid fa-upload"></i> Importar respaldo JSON</button>
        <button class="btn btn-block" style="background:#fde2e2; color:#b91c1c;" onclick="factoryReset()"><i class="fa-solid fa-triangle-exclamation"></i> Restaurar valores de fábrica</button>
        <p style="font-size:.82rem; color:var(--muted); margin-top:12px;">La restauración de fábrica borra todos los datos guardados en <code>localStorage</code> y vuelve a los valores de demostración.</p>
      </div></div>`;
  }
  else if (section === 'settings') { renderSettings(c); }
  else if (section === 'logs') { renderLogsView(c, true); }
}
function drawAdminCharts() {
  if (typeof Chart === 'undefined') return;
  Object.values(chartInsts).forEach(x => x.destroy()); chartInsts = {};
  const months = [], keys = [];
  for (let i = 5; i >= 0; i--) { const d = new Date(); d.setMonth(d.getMonth() - i); keys.push(d.toISOString().slice(0, 7)); months.push(d.toLocaleDateString('es-MX', { month: 'short' })); }
  const mk = (id, type, labels, data, color) => { const cv = $(id); if (!cv) return; chartInsts[id] = new Chart(cv, { type, data: { labels, datasets: [{ label: '', data, backgroundColor: color, borderColor: color, borderRadius: 8, tension: .4, fill: type === 'line' }] }, options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } } }); };
  mk('#ch1', 'line', months, keys.map(k => DB.appointments.filter(a => a.date.startsWith(k)).length), '#0F8B8D');
  const svcCount = {}; DB.appointments.forEach(a => svcCount[a.service] = (svcCount[a.service] || 0) + 1);
  mk('#ch2', 'bar', Object.keys(svcCount), Object.values(svcCount), '#FF8A65');
  mk('#ch3', 'bar', months, keys.map(k => DB.users.filter(u => u.role === 'paciente' && new Date(u.createdAt).toISOString().startsWith(k)).length), '#7c5cd6');
  mk('#ch4', 'line', months, keys.map(k => DB.payments.filter(p => p.date.startsWith(k)).reduce((a, p) => a + p.amount, 0)), '#1f9d66');
}
/* --- Personalización --- */
const SECTION_ORDER_DEFAULT = ['servicios', 'porque', 'nosotros', 'galeria', 'testimonios', 'promos', 'blog', 'cotizador', 'faq', 'contacto'];
function getSecOrder() {
  const cur = DB.settings.sectionsOrder ? [...DB.settings.sectionsOrder] : [...SECTION_ORDER_DEFAULT];
  SECTION_ORDER_DEFAULT.forEach(k => { if (!cur.includes(k)) cur.push(k); });
  return cur;
}
function secLabel(k) { return ({ servicios: 'Servicios', porque: 'Por qué elegirnos', nosotros: 'Nosotros', galeria: 'Galería', testimonios: 'Testimonios', promos: 'Promociones y convenios', blog: 'Blog', cotizador: 'Cotizador y triage', faq: 'Preguntas frecuentes', contacto: 'Contacto y ubicación' })[k] || k; }
function moveSectionRow(k, dir) {
  const order = getSecOrder();
  const i = order.indexOf(k), j = i + dir; if (i < 0 || j < 0 || j >= order.length) return;
  [order[i], order[j]] = [order[j], order[i]];
  DB.settings.sectionsOrder = order; saveDB(); applySettings(); renderAdmin('custom');
}
function bindSectionDrag() {
  let dragKey = null;
  $$('#secOrderList [data-sec]').forEach(row => {
    row.addEventListener('dragstart', () => { dragKey = row.dataset.sec; row.style.opacity = '.45'; });
    row.addEventListener('dragend', () => { row.style.opacity = ''; });
    row.addEventListener('dragover', e => e.preventDefault());
    row.addEventListener('drop', e => {
      e.preventDefault(); const target = row.dataset.sec;
      if (!dragKey || dragKey === target) return;
      const order = getSecOrder();
      const from = order.indexOf(dragKey), to = order.indexOf(target);
      if (from < 0 || to < 0) return;
      order.splice(from, 1); order.splice(to, 0, dragKey);
      DB.settings.sectionsOrder = order; saveDB(); applySettings(); renderAdmin('custom');
      toast('Orden de secciones actualizado.', 'success');
    });
  });
}
function renderCustom(c) {
  ensureDBDefaults();
  const s = DB.settings;
  const presets = [['Teal', '#0F8B8D', '#0B6E70', '#FF8A65'], ['Azul', '#2563eb', '#1d4ed8', '#f59e0b'], ['Verde', '#16a34a', '#15803d', '#f59e0b'], ['Morado', '#7c3aed', '#6d28d9', '#f472b6'], ['Rosa', '#db2777', '#be185d', '#f59e0b']];
  const fonts = ['Poppins', 'Montserrat', 'Inter', 'Roboto', 'Open Sans', 'Lato', 'Playfair Display', 'Nunito', 'Raleway', 'Oswald', 'Merriweather', 'Work Sans'];
  const order = getSecOrder();
  c.innerHTML = `
  <fieldset class="cfg"><legend>Colores y tema</legend>
    ${[['primary', 'Color principal'], ['secondary', 'Color secundario'], ['accent', 'Color de acento'], ['bg', 'Fondo'], ['text', 'Texto']].map(([k, l]) => `<div class="color-row"><input type="color" id="cc_${k}" value="${esc(s.colors[k])}"><label for="cc_${k}">${l}</label><code style="font-size:.8rem; color:var(--muted);">${esc(s.colors[k])}</code></div>`).join('')}
    <div class="theme-presets">${presets.map(([n, p, sec, a]) => `<button class="theme-preset" onclick="applyPresetTheme('${p}','${sec}','${a}')"><span class="tp-dot" style="background:${p};"></span>${n}</button>`).join('')}</div>
    <div style="margin-top:14px; display:flex; gap:10px; flex-wrap:wrap;">
      <button class="btn btn-primary btn-sm" onclick="saveCustomColors()"><i class="fa-solid fa-floppy-disk"></i> Aplicar colores</button>
      <button class="btn btn-ghost btn-sm" onclick="resetTheme()">Restablecer colores</button>
    </div>
  </fieldset>
  <fieldset class="cfg"><legend>Tipografías</legend>
    <div class="form-row">
      <div class="field"><label>Fuente de títulos</label><select class="select" id="cf_title">${fonts.map(f => `<option ${s.fonts.title === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
      <div class="field"><label>Fuente de texto</label><select class="select" id="cf_body">${fonts.map(f => `<option ${s.fonts.body === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
    </div>
    <div class="field"><label>Tamaño base (px)</label><input class="input" type="number" id="cf_size" value="${s.fonts.size}" min="13" max="22"></div>
    <button class="btn btn-primary btn-sm" onclick="saveCustomFonts()"><i class="fa-solid fa-floppy-disk"></i> Aplicar tipografías</button>
  </fieldset>
  <fieldset class="cfg"><legend>Identidad (nombre, logo, favicon) y Hero</legend>
    <div class="field"><label>Nombre del consultorio</label><input class="input" id="cf_name" value="${esc(s.name)}"></div>
    <div class="form-row">
      <div class="field"><label>Logo (URL o subir imagen)</label><div class="input-group"><input class="input" id="cf_logo" value="${esc(s.logo || '')}" placeholder="Vacío = ícono de diente"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('cf_logo')"><i class="fa-solid fa-upload"></i></button></div></div>
      <div class="field"><label>Favicon (URL o subir imagen)</label><div class="input-group"><input class="input" id="cf_favicon" value="${esc(s.favicon || '')}" placeholder="Vacío = ícono dental"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('cf_favicon')"><i class="fa-solid fa-upload"></i></button></div></div>
    </div>
    <div class="field"><label>Hero — título</label><input class="input" id="cf_heroTitle" value="${esc(s.hero.title)}"></div>
    <div class="field"><label>Hero — subtítulo</label><textarea class="textarea" id="cf_heroSub" rows="2">${esc(s.hero.subtitle)}</textarea></div>
    <div class="form-row">
      <div class="field"><label>Texto botón 1</label><input class="input" id="cf_btn1" value="${esc(s.hero.btn1)}"></div>
      <div class="field"><label>Texto botón 2</label><input class="input" id="cf_btn2" value="${esc(s.hero.btn2)}"></div>
    </div>
    <div class="field"><label>Imagen del hero (URL o subir)</label><div class="input-group"><input class="input" id="cf_heroImg" value="${esc(s.hero.img)}"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('cf_heroImg')"><i class="fa-solid fa-upload"></i></button></div></div>
    <div class="field"><label>Texto "Nosotros"</label><textarea class="textarea" id="cf_about" rows="3">${esc(s.about)}</textarea></div>
    <div class="field"><label>Imagen "Nosotros" (URL o subir)</label><div class="input-group"><input class="input" id="cf_aboutImg" value="${esc(s.aboutImg)}"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('cf_aboutImg')"><i class="fa-solid fa-upload"></i></button></div></div>
    <p style="font-weight:700; font-size:.9rem; margin:14px 0 8px;"><i class="fa-solid fa-layer-group" style="color:var(--primary);"></i> Tarjetas flotantes del hero</p>
    ${(s.heroCards || [{ title: 'Atención sin dolor', sub: 'Técnicas modernas y suaves' }, { title: 'Horario flexible', sub: 'Lun a Sáb · 9 a.m. a 7 p.m.' }, { title: 'Primera valoración', sub: 'Sin costo este mes' }]).map((hc, i) => `<div class="form-row"><div class="field"><label>Tarjeta ${i + 1} — título</label><input class="input" id="hc_${i}_title" value="${esc(hc.title)}"></div><div class="field"><label>Tarjeta ${i + 1} — subtítulo</label><input class="input" id="hc_${i}_sub" value="${esc(hc.sub)}"></div></div>`).join('')}
    <p style="font-weight:700; font-size:.9rem; margin:14px 0 8px;"><i class="fa-solid fa-hashtag" style="color:var(--primary);"></i> Contadores de "Nosotros"</p>
    ${s.counters.map((ct, i) => `<div class="form-row"><div class="field"><label>Contador ${i + 1} — número</label><input class="input" type="number" id="cnt_${i}_val" value="${+ct.val || 0}"></div><div class="field"><label>Etiqueta</label><input class="input" id="cnt_${i}_lbl" value="${esc(ct.label)}"></div></div>`).join('')}
    <p style="font-weight:700; font-size:.9rem; margin:14px 0 8px;"><i class="fa-solid fa-heart" style="color:var(--primary);"></i> Tarjetas "Por qué elegirnos"</p>
    ${s.whyItems.map((w, i) => `<div class="form-row"><div class="field"><label>Punto ${i + 1} — título / ícono</label><div class="input-group"><input class="input" id="why_${i}_title" value="${esc(w.title)}"><input class="input" id="why_${i}_icon" value="${esc(w.icon)}" style="max-width:150px;"></div></div><div class="field"><label>Descripción</label><input class="input" id="why_${i}_desc" value="${esc(w.desc)}"></div></div>`).join('')}
    <button class="btn btn-primary btn-sm" onclick="saveCustomHero()"><i class="fa-solid fa-floppy-disk"></i> Aplicar cambios</button>
  </fieldset>
  <fieldset class="cfg"><legend>Secciones: orden, visibilidad y títulos</legend>
    <p style="font-size:.84rem; color:var(--muted);">Arrastra las secciones o usa las flechas para cambiar su orden. Activa o desactiva el interruptor y edita sus encabezados.</p>
    <div id="secOrderList">${order.map((k, i, arr) => `<div class="switch-row" draggable="true" data-sec="${k}" style="cursor:grab; flex-wrap:wrap;">
      <span style="display:flex; align-items:center; gap:9px;"><i class="fa-solid fa-grip-vertical" style="color:var(--muted);"></i> <b style="font-weight:600;">${secLabel(k)}</b></span>
      <span style="display:flex; align-items:center; gap:7px;">
        <button class="mini-btn" title="Subir" ${i === 0 ? 'disabled' : ''} onclick="moveSectionRow('${k}',-1)"><i class="fa-solid fa-arrow-up"></i></button>
        <button class="mini-btn" title="Bajar" ${i === arr.length - 1 ? 'disabled' : ''} onclick="moveSectionRow('${k}',1)"><i class="fa-solid fa-arrow-down"></i></button>
        <label class="switch"><input type="checkbox" id="cs_${k}" ${s.sections[k] !== false ? 'checked' : ''}><span class="sl"></span></label>
      </span>
      ${s.sectionTexts[k] ? `<div style="flex-basis:100%; display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:8px;"><input class="input" style="padding:7px 10px; font-size:.82rem;" id="stx_${k}_t" value="${esc(s.sectionTexts[k].title || '')}" placeholder="Título de sección"><input class="input" style="padding:7px 10px; font-size:.82rem;" id="stx_${k}_s" value="${esc(s.sectionTexts[k].sub || '')}" placeholder="Subtítulo (opcional)"></div>` : ''}
    </div>`).join('')}</div>
    <button class="btn btn-primary btn-sm" style="margin-top:12px;" onclick="saveCustomSections()"><i class="fa-solid fa-floppy-disk"></i> Guardar secciones</button>
  </fieldset>
  <fieldset class="cfg"><legend>Módulos</legend>
    ${Object.keys(s.modules).map(k => `<div class="switch-row"><span>${k[0].toUpperCase() + k.slice(1)}</span><label class="switch"><input type="checkbox" id="cm_${k}" ${s.modules[k] ? 'checked' : ''}><span class="sl"></span></label></div>`).join('')}
    <button class="btn btn-primary btn-sm" style="margin-top:12px;" onclick="saveCustomModules()"><i class="fa-solid fa-floppy-disk"></i> Aplicar módulos</button>
  </fieldset>
  <fieldset class="cfg"><legend>Contacto, redes sociales y pie de página</legend>
    <div class="form-row">
      <div class="field"><label>Dirección</label><input class="input" id="ct_address" value="${esc(s.address)}"></div>
      <div class="field"><label>Teléfono (visible)</label><input class="input" id="ct_phone" value="${esc(s.phone)}"></div>
    </div>
    <div class="form-row">
      <div class="field"><label>WhatsApp (solo números)</label><input class="input" id="ct_wa" value="${esc(s.whatsapp)}"></div>
      <div class="field"><label>Correo</label><input class="input" id="ct_email" value="${esc(s.email)}"></div>
    </div>
    <div class="field"><label>URL del mapa (iframe)</label><input class="input" id="ct_map" value="${esc(s.mapUrl)}"></div>
    <div class="field"><label>Horario (texto)</label><textarea class="textarea" id="ct_hours" rows="3">${esc(s.hoursText)}</textarea></div>
    <div class="field"><label>Descripción del pie de página</label><textarea class="textarea" id="ct_footer" rows="2">${esc(s.footerAbout || '')}</textarea></div>
    <div class="form-row">
      <div class="field"><label>Facebook</label><input class="input" id="ct_fb" value="${esc(s.social.facebook || '')}"></div>
      <div class="field"><label>Instagram</label><input class="input" id="ct_ig" value="${esc(s.social.instagram || '')}"></div>
    </div>
    <div class="form-row">
      <div class="field"><label>TikTok</label><input class="input" id="ct_tt" value="${esc(s.social.tiktok || '')}"></div>
      <div class="field"><label>YouTube</label><input class="input" id="ct_yt" value="${esc(s.social.youtube || '')}"></div>
    </div>
    <button class="btn btn-primary btn-sm" onclick="saveCustomContact()"><i class="fa-solid fa-floppy-disk"></i> Aplicar contacto</button>
  </fieldset>
  <fieldset class="cfg"><legend>Estilo visual, SEO y CSS adicional</legend>
    <div class="form-row">
      <div class="field"><label>Radio de bordes (px)</label><input class="input" type="number" id="st_radius" value="${s.radius}" min="0" max="32"></div>
      <div class="field"><label>Ancho del contenedor (px)</label><input class="input" type="number" id="st_container" value="${s.container}" min="960" max="1500"></div>
    </div>
    <div class="switch-row"><span>Sombras suaves</span><label class="switch"><input type="checkbox" id="st_shadows" ${s.shadows !== false ? 'checked' : ''}><span class="sl"></span></label></div>
    <div class="switch-row"><span>Animaciones al hacer scroll</span><label class="switch"><input type="checkbox" id="st_anim" ${s.animations !== false ? 'checked' : ''}><span class="sl"></span></label></div>
    <div class="switch-row"><span>Modo oscuro por defecto</span><label class="switch"><input type="checkbox" id="st_dark" ${s.darkDefault ? 'checked' : ''}><span class="sl"></span></label></div>
    <div class="field" style="margin-top:12px;"><label>Título SEO</label><input class="input" id="seo_title" value="${esc(s.seo.title)}"></div>
    <div class="field"><label>Descripción SEO</label><textarea class="textarea" id="seo_desc" rows="2">${esc(s.seo.desc)}</textarea></div>
    <div class="field"><label>Palabras clave</label><input class="input" id="seo_kw" value="${esc(s.seo.keywords)}"></div>
    <div class="field"><label>Imagen Open Graph (URL o subir)</label><div class="input-group"><input class="input" id="seo_og" value="${esc(s.seo.og || '')}"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('seo_og')"><i class="fa-solid fa-upload"></i></button></div></div>
    <div class="field"><label>CSS personalizado</label><textarea class="textarea" id="st_css" rows="3" placeholder="/* Tu CSS aquí */">${esc(s.customCss)}</textarea></div>
    <button class="btn btn-primary btn-sm" onclick="saveCustomStyle()"><i class="fa-solid fa-floppy-disk"></i> Aplicar estilo y SEO</button>
  </fieldset>
  <fieldset class="cfg"><legend>Banner superior y textos legales</legend>
    <div class="switch-row"><span>Banner activo</span><label class="switch"><input type="checkbox" id="bn_active" ${s.banner.active ? 'checked' : ''}><span class="sl"></span></label></div>
    <div class="form-row" style="margin-top:10px;">
      <div class="field"><label>Texto del banner</label><input class="input" id="bn_text" value="${esc(s.banner.text)}"></div>
      <div class="field"><label>Color del banner</label><input type="color" id="bn_color" value="${esc(s.banner.color || '#0F8B8D')}" style="width:100%; height:44px; border:1px solid var(--border); border-radius:10px;"></div>
    </div>
    <div class="form-row">
      <div class="field"><label>Inicio (fecha)</label><input class="input" type="date" id="bn_start" value="${esc(s.banner.start)}"></div>
      <div class="field"><label>Fin (fecha)</label><input class="input" type="date" id="bn_end" value="${esc(s.banner.end)}"></div>
    </div>
    <div class="field"><label>Aviso de privacidad</label><textarea class="textarea" id="lg_privacy" rows="4">${esc(s.legal.privacy)}</textarea></div>
    <div class="field"><label>Términos y condiciones</label><textarea class="textarea" id="lg_terms" rows="4">${esc(s.legal.terms)}</textarea></div>
    <button class="btn btn-primary btn-sm" onclick="saveCustomBanner()"><i class="fa-solid fa-floppy-disk"></i> Aplicar</button>
  </fieldset>
  <fieldset class="cfg"><legend>Perfiles de pacientes, insignias y ficha dental</legend>
    ${[['wall', 'Muro de pacientes'], ['posts', 'Publicaciones'], ['photos', 'Fotos'], ['comments', 'Comentarios'], ['publicProfiles', 'Perfiles públicos']].map(([k, l]) => `<div class="switch-row"><span>${l}</span><label class="switch"><input type="checkbox" id="cp_${k}" ${s.profile[k] !== false ? 'checked' : ''}><span class="sl"></span></label></div>`).join('')}
    <div class="form-row" style="margin-top:12px;">
      <div class="field"><label>Límite objetivo de imagen comprimida (KB)</label><input class="input" type="number" id="cp_maxkb" value="${s.profile.maxImgKB || 500}" min="100" max="2000"></div>
      <div class="field"><label>Recompensa de referido</label><input class="input" id="cp_reward" value="${esc(s.referral.reward)}"></div>
    </div>
    <div class="field"><label>Portadas predeterminadas (una URL por línea)</label><textarea class="textarea" id="cp_covers" rows="2">${esc((s.profile.presetCovers || []).join('\n'))}</textarea></div>
    <div class="field"><label>Avatares predeterminados (una URL por línea)</label><textarea class="textarea" id="cp_avatars" rows="2">${esc((s.profile.presetAvatars || []).join('\n'))}</textarea></div>
    <div class="field"><label>Campos extra de la ficha dental privada (separados por coma)</label><input class="input" id="cp_medfields" value="${esc((s.profile.extraMedicalFields || []).join(', '))}" placeholder="Ej. Tipo de sangre, Bruxismo, Seguro médico"></div>
    <div class="field"><label>Insignias personalizadas (una por línea: <code>Etiqueta | fa-icono | citasMínimas</code>)</label><textarea class="textarea" id="cp_badges" rows="2" placeholder="Embajador VIP | fa-gem | 5">${esc((s.profile.customBadges || []).map(b => `${b.label} | ${b.icon} | ${b.minAppts || 0}`).join('\n'))}</textarea></div>
    <button class="btn btn-primary btn-sm" onclick="saveCustomProfile()"><i class="fa-solid fa-floppy-disk"></i> Aplicar configuración de perfiles</button>
  </fieldset>`;
  bindSectionDrag();
  // Vista previa en vivo al ajustar selectores de color
  ['primary', 'secondary', 'accent', 'bg', 'text'].forEach(k => {
    const inp = $('#cc_' + k); if (!inp) return;
    inp.addEventListener('input', () => {
      const codeEl = inp.parentElement.querySelector('code');
      if (codeEl) codeEl.textContent = inp.value;
      DB.settings.colors[k] = inp.value;
      syncThemeColors();
    });
  });
}
function saveCustomColors() { const s = DB.settings; ['primary', 'secondary', 'accent', 'bg', 'text'].forEach(k => s.colors[k] = $('#cc_' + k).value); saveDB(); applySettings(); toast('Colores aplicados en vivo.', 'success'); }
function applyPresetTheme(p, sec, a) { DB.settings.colors.primary = p; DB.settings.colors.secondary = sec; DB.settings.colors.accent = a; saveDB(); applySettings(); renderAdmin('custom'); toast('Tema aplicado.', 'success'); }
function resetTheme() { DB.settings.colors = { primary: '#0F8B8D', secondary: '#0B6E70', accent: '#FF8A65', bg: '#ffffff', text: '#16323a' }; saveDB(); applySettings(); renderAdmin('custom'); }
function saveCustomFonts() { const s = DB.settings; s.fonts.title = $('#cf_title').value; s.fonts.body = $('#cf_body').value; s.fonts.size = +$('#cf_size').value || 16; fontSize = s.fonts.size; saveDB(); applySettings(); toast('Tipografías aplicadas.', 'success'); }
function saveCustomHero() {
  const s = DB.settings;
  s.name = $('#cf_name').value.trim() || s.name;
  s.logo = $('#cf_logo').value.trim(); s.favicon = $('#cf_favicon').value.trim();
  s.hero.title = $('#cf_heroTitle').value; s.hero.subtitle = $('#cf_heroSub').value;
  s.hero.btn1 = $('#cf_btn1').value; s.hero.btn2 = $('#cf_btn2').value; s.hero.img = $('#cf_heroImg').value.trim();
  s.about = $('#cf_about').value; s.aboutImg = $('#cf_aboutImg').value.trim();
  s.heroCards = [0, 1, 2].map(i => ({ title: $(`#hc_${i}_title`)?.value || '', sub: $(`#hc_${i}_sub`)?.value || '' }));
  s.counters = [0, 1, 2, 3].map(i => ({ val: +$(`#cnt_${i}_val`)?.value || 0, label: $(`#cnt_${i}_lbl`)?.value || '' }));
  s.whyItems = [0, 1, 2, 3].map(i => ({ icon: $(`#why_${i}_icon`)?.value.trim() || 'fa-star', title: $(`#why_${i}_title`)?.value || '', desc: $(`#why_${i}_desc`)?.value || '' }));
  saveDB(); applySettings(); toast('Identidad, hero y contadores actualizados.', 'success');
}
function saveCustomSections() {
  getSecOrder().forEach(k => {
    const cb = $('#cs_' + k); if (cb) DB.settings.sections[k] = cb.checked;
    const t = $(`#stx_${k}_t`), sub = $(`#stx_${k}_s`);
    if (t) DB.settings.sectionTexts[k] = { title: t.value.trim(), sub: sub ? sub.value.trim() : '' };
  });
  saveDB(); applySettings(); toast('Secciones actualizadas.', 'success');
}
function saveCustomModules() { Object.keys(DB.settings.modules).forEach(k => DB.settings.modules[k] = $('#cm_' + k).checked); saveDB(); applySettings(); toast('Módulos actualizados.', 'success'); }
function saveCustomContact() {
  const s = DB.settings;
  s.address = $('#ct_address').value; s.phone = $('#ct_phone').value; s.whatsapp = $('#ct_wa').value.replace(/\D/g, '');
  s.email = $('#ct_email').value; s.mapUrl = $('#ct_map').value; s.hoursText = $('#ct_hours').value;
  s.footerAbout = $('#ct_footer').value;
  s.social.facebook = $('#ct_fb').value; s.social.instagram = $('#ct_ig').value;
  s.social.tiktok = $('#ct_tt').value; s.social.youtube = $('#ct_yt').value;
  saveDB(); applySettings(); toast('Contacto, redes y pie de página actualizados.', 'success');
}
function saveCustomStyle() {
  const s = DB.settings;
  s.radius = Math.max(0, +$('#st_radius').value || 0); s.container = +$('#st_container').value || 1200;
  s.shadows = $('#st_shadows').checked; s.animations = $('#st_anim').checked; s.darkDefault = $('#st_dark').checked;
  s.seo.title = $('#seo_title').value; s.seo.desc = $('#seo_desc').value; s.seo.keywords = $('#seo_kw').value; s.seo.og = $('#seo_og').value.trim();
  s.customCss = $('#st_css').value;
  saveDB(); applySettings(); toast('Estilo y SEO aplicados.', 'success');
}
function saveCustomBanner() {
  const s = DB.settings;
  s.banner.active = $('#bn_active').checked; s.banner.text = $('#bn_text').value; s.banner.color = $('#bn_color').value;
  s.banner.start = $('#bn_start').value; s.banner.end = $('#bn_end').value;
  s.legal.privacy = $('#lg_privacy').value; s.legal.terms = $('#lg_terms').value;
  saveDB(); applySettings(); toast('Banner y textos legales actualizados.', 'success');
}
function saveCustomProfile() {
  const s = DB.settings;
  ['wall', 'posts', 'photos', 'comments', 'publicProfiles'].forEach(k => s.profile[k] = $('#cp_' + k).checked);
  s.profile.maxImgKB = Math.max(100, +$('#cp_maxkb').value || 500);
  s.profile.presetCovers = $('#cp_covers').value.split('\n').map(x => x.trim()).filter(Boolean);
  s.profile.presetAvatars = $('#cp_avatars').value.split('\n').map(x => x.trim()).filter(Boolean);
  s.profile.extraMedicalFields = $('#cp_medfields').value.split(',').map(x => x.trim()).filter(Boolean);
  s.profile.customBadges = $('#cp_badges').value.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const [label, icon = 'fa-award', min = '0'] = l.split('|').map(x => x.trim());
    return { label, icon, minAppts: +min || 0 };
  }).filter(b => b.label);
  s.referral.reward = $('#cp_reward').value;
  saveDB(); applySettings(); toast('Configuración de perfiles aplicada.', 'success');
}
/* --- Usuarios --- */
function renderUsers(c) {
  c.innerHTML = `<div class="mini-card" style="margin-bottom:20px;"><h4><i class="fa-solid fa-user-plus"></i> Crear usuario</h4>
    <div class="form-row">
      <div class="field"><label>Nombre</label><input class="input" id="nu_name"></div>
      <div class="field"><label>Correo</label><input class="input" id="nu_email"></div>
    </div>
    <div class="form-row">
      <div class="field"><label>Contraseña</label><input class="input" id="nu_pass"></div>
      <div class="field"><label>Rol</label><select class="select" id="nu_role"><option value="paciente">Paciente</option><option value="moderador">Moderador</option><option value="admin">Administrador</option></select></div>
    </div>
    <button class="btn btn-primary btn-sm" onclick="createUser()"><i class="fa-solid fa-plus"></i> Crear usuario</button></div>
  <div class="filter-bar"><input class="input" id="userSearch" placeholder="Buscar usuario..." style="flex:1; min-width:220px;">
    <select class="select" id="userRoleFilter"><option value="">Todos los roles</option><option value="paciente">Paciente</option><option value="moderador">Moderador</option><option value="admin">Administrador</option></select></div>
  <div id="userList"></div>`;
  const draw = () => {
    const q = ($('#userSearch').value || '').toLowerCase(), rf = $('#userRoleFilter').value;
    const list = DB.users.filter(u => (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)) && (!rf || u.role === rf));
    $('#userList').innerHTML = list.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Usuario</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
    ${list.map(u => `<tr><td><img class="avatar-sm" src="${esc(avatarFor(u))}" alt=""> <b>${esc(u.name)}</b><br><small style="color:var(--muted);">${esc(u.email)}</small></td>
    <td><select class="select" style="width:auto; padding:6px 10px;" onchange="changeRole('${u.id}', this.value)">${['paciente', 'moderador', 'admin'].map(r => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${r}</option>`).join('')}</select></td>
    <td>${u.suspended ? '<span class="status-badge st-cancelada">Suspendido</span>' : '<span class="status-badge st-aprobada">Activo</span>'}</td>
    <td><div class="tbl-actions">
      <button class="mini-btn" title="Restablecer contraseña" onclick="resetUserPass('${u.id}')"><i class="fa-solid fa-key"></i></button>
      <button class="mini-btn" title="${u.suspended ? 'Reactivar' : 'Suspender'}" onclick="toggleSuspendAdmin('${u.id}')"><i class="fa-solid fa-ban"></i></button>
      <button class="mini-btn" title="Editar perfil" onclick="editUserProfile('${u.id}')"><i class="fa-solid fa-pen"></i></button>
      <button class="mini-btn danger" title="Eliminar" onclick="deleteUser('${u.id}')"><i class="fa-solid fa-trash"></i></button>
    </div></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty"><i class="fa-solid fa-users"></i>Sin resultados.</div>';
  };
  draw(); $('#userSearch').addEventListener('input', draw); $('#userRoleFilter').addEventListener('change', draw);
}
function createUser() {
  const name = $('#nu_name').value.trim(), email = $('#nu_email').value.trim().toLowerCase(), pass = $('#nu_pass').value, role = $('#nu_role').value;
  if (!name || !emailOk(email) || pass.length < 6) { toast('Completa nombre, correo válido y contraseña (mín. 6).', 'error'); return; }
  if (DB.users.some(u => u.email.toLowerCase() === email)) { toast('Ese correo ya existe.', 'error'); return; }
  DB.users.push(mkUser({ name, email, pass, role, referralCode: name.split(' ')[0].toUpperCase().replace(/[^A-Z]/g, '') + Math.floor(100 + Math.random() * 900) }));
  saveDB(); log('Usuario creado: ' + name + ' (' + role + ')'); renderAdmin('users'); toast('Usuario creado.', 'success');
}
function changeRole(id, role) { const u = DB.users.find(x => x.id === id); u.role = role; saveDB(); log(`Rol cambiado: ${u.name} → ${role}`); toast('Rol actualizado.', 'success'); }
function resetUserPass(id) {
  const u = DB.users.find(x => x.id === id); if (!u) return;
  openEditorModal(`Restablecer contraseña — ${u.name}`, `<div class="field"><label for="ed_upass">Nueva contraseña (mín. 6 caracteres)</label><input class="input" id="ed_upass" value="Temporal123!"></div>`, () => {
    const np = $('#ed_upass').value.trim(); if (np.length < 6) { toast('Mínimo 6 caracteres.', 'warn'); return false; }
    u.pass = np; u.failed = 0; u.lockedUntil = 0; saveDB(); log(`Contraseña restablecida: ${u.name}`); toast('Contraseña restablecida.', 'success');
  });
}
function toggleSuspendAdmin(id) { const u = DB.users.find(x => x.id === id); u.suspended = !u.suspended; u.suspendedUntil = 0; saveDB(); log(`${u.suspended ? 'Suspendido' : 'Reactivado'}: ${u.name}`); renderAdmin('users'); }
function editUserProfile(id) {
  const u = DB.users.find(x => x.id === id); if (!u) return;
  openEditorModal(`Editar usuario — ${u.name}`, `
    <div class="form-row"><div class="field"><label>Nombre</label><input class="input" id="ed_uname" value="${esc(u.name)}"></div><div class="field"><label>Teléfono</label><input class="input" id="ed_uphone" value="${esc(u.phone || '')}"></div></div>
    <div class="field"><label>Biografía</label><textarea class="textarea" id="ed_ubio" rows="2">${esc(u.bio || u.profile.bio || '')}</textarea></div>
    <div class="field"><label>Ciudad</label><input class="input" id="ed_ucity" value="${esc(u.profile.city || '')}"></div>`, () => {
    u.name = $('#ed_uname').value.trim() || u.name; u.phone = $('#ed_uphone').value.trim();
    u.bio = $('#ed_ubio').value.trim(); u.profile.bio = u.bio; u.profile.city = $('#ed_ucity').value.trim();
    saveDB(); log(`Usuario editado: ${u.name}`); renderAdmin('users'); toast('Perfil actualizado.', 'success');
  });
}
function cleanProfile(id) { const u = DB.users.find(x => x.id === id); confirmAction('Limpiar perfil', 'Se borrarán publicaciones, fotos y reseñas de ' + u.name + '.', () => { DB.posts = DB.posts.filter(p => p.userId !== id); DB.photos = DB.photos.filter(p => p.userId !== id); DB.reviews = DB.reviews.filter(r => r.userId !== id); saveDB(); toast('Perfil limpio.', 'success'); }); }
function deleteUser(id) { const u = DB.users.find(x => x.id === id); if (u.id === currentUser.id) { toast('No puedes eliminar tu propia cuenta.', 'error'); return; } confirmAction('Eliminar usuario', 'Se eliminará ' + u.name + ' y sus datos.', () => { DB.users = DB.users.filter(x => x.id !== id); saveDB(); log('Usuario eliminado: ' + u.name); renderAdmin('users'); }); }
/* --- Helper para reordenar listas --- */
function moveArr(arrKey, idx, dir, renderFn) {
  const arr = DB[arrKey]; if (!arr) return;
  const j = idx + dir; if (idx < 0 || j < 0 || j >= arr.length) return;
  [arr[idx], arr[j]] = [arr[j], arr[idx]];
  saveDB(); if (renderFn) renderFn(); renderAdmin('content');
}
function openEditorModal(title, html, onSave) {
  $('#editorTitle').textContent = title;
  $('#editorBody').innerHTML = html + `<div style="display:flex; gap:10px; justify-content:flex-end; margin-top:16px;"><button class="btn btn-ghost btn-sm" onclick="closeModal('editorModal')">Cancelar</button><button class="btn btn-primary btn-sm" id="editorSaveBtn"><i class="fa-solid fa-floppy-disk"></i> Guardar cambios</button></div>`;
  $('#editorSaveBtn').addEventListener('click', () => { if (onSave() !== false) closeModal('editorModal'); });
  openModal('editorModal');
}
/* --- Contenido (servicios, doctores, blog, faq, chatbot, promos, cupones, antes/después, galería) --- */
function renderContent(c) {
  ensureDBDefaults();
  c.innerHTML = `
  <fieldset class="cfg"><legend>Servicios (${DB.services.length})</legend>
    <div class="table-wrap" style="box-shadow:none;"><table class="tbl" style="min-width:0;"><thead><tr><th>Servicio</th><th>Precio</th><th>Duración</th><th>Acciones</th></tr></thead><tbody>
    ${DB.services.map((s, i, arr) => `<tr><td><i class="fa-solid ${esc(s.icon || 'fa-tooth')}" style="color:var(--primary); width:18px;"></i> <b>${esc(s.name)}</b><br><small style="color:var(--muted);">${esc(s.desc.slice(0, 62))}…</small></td><td>${money(s.price)}</td><td>${s.duration} min</td>
    <td><div class="tbl-actions">
      <button class="mini-btn" title="Subir" ${i === 0 ? 'disabled' : ''} onclick="moveArr('services',${i},-1,renderServices)"><i class="fa-solid fa-arrow-up"></i></button>
      <button class="mini-btn" title="Bajar" ${i === arr.length - 1 ? 'disabled' : ''} onclick="moveArr('services',${i},1,renderServices)"><i class="fa-solid fa-arrow-down"></i></button>
      <button class="mini-btn" title="Editar completo" onclick="editService('${s.id}')"><i class="fa-solid fa-pen"></i></button>
      <button class="mini-btn danger" title="Eliminar" onclick="deleteService('${s.id}')"><i class="fa-solid fa-trash"></i></button>
    </div></td></tr>`).join('')}
    </tbody></table></div>
    <button class="btn btn-primary btn-sm" style="margin-top:14px;" onclick="editService(null)"><i class="fa-solid fa-plus"></i> Nuevo servicio</button>
  </fieldset>
  <fieldset class="cfg"><legend>Equipo de doctores (${DB.doctors.length})</legend>
    <div class="table-wrap" style="box-shadow:none;"><table class="tbl" style="min-width:0;"><thead><tr><th>Doctor</th><th>Especialidad</th><th>Horario</th><th>Acciones</th></tr></thead><tbody>
    ${DB.doctors.map((d, i, arr) => `<tr><td><img class="avatar-sm" src="${esc(d.img)}" alt=""> <b>${esc(d.name)}</b></td><td>${esc(d.spec)}</td><td>${esc(d.hours)}</td>
    <td><div class="tbl-actions">
      <button class="mini-btn" ${i === 0 ? 'disabled' : ''} onclick="moveArr('doctors',${i},-1,renderDoctors)"><i class="fa-solid fa-arrow-up"></i></button>
      <button class="mini-btn" ${i === arr.length - 1 ? 'disabled' : ''} onclick="moveArr('doctors',${i},1,renderDoctors)"><i class="fa-solid fa-arrow-down"></i></button>
      <button class="mini-btn" title="Editar" onclick="editDoctor('${d.id}')"><i class="fa-solid fa-pen"></i></button>
      <button class="mini-btn danger" onclick="deleteDoctor('${d.id}')"><i class="fa-solid fa-trash"></i></button>
    </div></td></tr>`).join('')}
    </tbody></table></div>
    <button class="btn btn-primary btn-sm" style="margin-top:14px;" onclick="editDoctor(null)"><i class="fa-solid fa-plus"></i> Nuevo doctor(a)</button>
  </fieldset>
  <fieldset class="cfg"><legend>Casos Antes y Después (${DB.beforeAfter.length})</legend>
    <div class="table-wrap" style="box-shadow:none;"><table class="tbl" style="min-width:0;"><thead><tr><th>Caso</th><th>Antes</th><th>Después</th><th>Acciones</th></tr></thead><tbody>
    ${DB.beforeAfter.map((b, i, arr) => `<tr><td><b>${esc(b.title)}</b></td><td><img src="${esc(b.before)}" style="width:72px;height:46px;object-fit:cover;border-radius:8px;"></td><td><img src="${esc(b.after)}" style="width:72px;height:46px;object-fit:cover;border-radius:8px;"></td>
    <td><div class="tbl-actions">
      <button class="mini-btn" ${i === 0 ? 'disabled' : ''} onclick="moveArr('beforeAfter',${i},-1,renderGallery)"><i class="fa-solid fa-arrow-up"></i></button>
      <button class="mini-btn" ${i === arr.length - 1 ? 'disabled' : ''} onclick="moveArr('beforeAfter',${i},1,renderGallery)"><i class="fa-solid fa-arrow-down"></i></button>
      <button class="mini-btn" onclick="editBA('${b.id}')"><i class="fa-solid fa-pen"></i></button>
      <button class="mini-btn danger" onclick="deleteBA('${b.id}')"><i class="fa-solid fa-trash"></i></button>
    </div></td></tr>`).join('')}
    </tbody></table></div>
    <button class="btn btn-primary btn-sm" style="margin-top:14px;" onclick="editBA(null)"><i class="fa-solid fa-plus"></i> Agregar caso antes/después</button>
  </fieldset>
  <fieldset class="cfg"><legend>Galería de fotos (${DB.gallery.length})</legend>
    <div style="display:flex; gap:10px; flex-wrap:wrap;">${DB.gallery.map((g, i, arr) => `<span style="position:relative; display:inline-block;"><img src="${esc(g)}" alt="Galería ${i + 1}" style="width:128px; height:88px; object-fit:cover; border-radius:10px;"><span style="position:absolute; top:4px; right:4px; display:flex; gap:3px;">${i > 0 ? `<button class="mini-btn" style="width:24px;height:24px;" onclick="moveArr('gallery',${i},-1,renderGallery)"><i class="fa-solid fa-arrow-left"></i></button>` : ''}${i < arr.length - 1 ? `<button class="mini-btn" style="width:24px;height:24px;" onclick="moveArr('gallery',${i},1,renderGallery)"><i class="fa-solid fa-arrow-right"></i></button>` : ''}<button class="mini-btn danger" style="width:24px;height:24px;" onclick="deleteGallery(${i})"><i class="fa-solid fa-trash"></i></button></span></span>`).join('')}</div>
    <div class="input-group" style="margin-top:14px;"><input class="input" id="gl_url" placeholder="URL de imagen"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('gl_url')"><i class="fa-solid fa-upload"></i> Subir</button><button class="btn btn-primary btn-sm" onclick="addGallery()">Agregar</button></div>
  </fieldset>
  <fieldset class="cfg"><legend>Blog de consejos (${DB.blog.length})</legend>
    <div class="table-wrap" style="box-shadow:none;"><table class="tbl" style="min-width:0;"><thead><tr><th>Artículo</th><th>Categoría</th><th>Publicación</th><th>Acciones</th></tr></thead><tbody>
    ${DB.blog.map(b => `<tr><td><b>${esc(b.title)}</b></td><td><span class="chip">${esc(b.cat)}</span></td><td>${fmtDateShort(b.scheduled || b.date)}${(b.scheduled || b.date) > dISO(0) ? ' <span class="status-badge st-pendiente">Programado</span>' : ''}</td><td><div class="tbl-actions"><button class="mini-btn" title="Editar" onclick="editBlog('${b.id}')"><i class="fa-solid fa-pen"></i></button><button class="mini-btn danger" onclick="deleteBlog('${b.id}')"><i class="fa-solid fa-trash"></i></button></div></td></tr>`).join('')}
    </tbody></table></div>
    <button class="btn btn-primary btn-sm" style="margin-top:14px;" onclick="editBlog(null)"><i class="fa-solid fa-plus"></i> Nuevo artículo</button>
  </fieldset>
  <fieldset class="cfg"><legend>Preguntas frecuentes (${DB.faqs.length})</legend>
    <div class="table-wrap" style="box-shadow:none;"><table class="tbl" style="min-width:0;"><thead><tr><th>Pregunta</th><th>Palabras clave</th><th>Acciones</th></tr></thead><tbody>
    ${DB.faqs.map((f, i, arr) => `<tr><td><b>${esc(f.q)}</b></td><td><small style="color:var(--muted);">${esc(f.kw || '')}</small></td>
    <td><div class="tbl-actions">
      <button class="mini-btn" ${i === 0 ? 'disabled' : ''} onclick="moveArr('faqs',${i},-1,renderFaqs)"><i class="fa-solid fa-arrow-up"></i></button>
      <button class="mini-btn" ${i === arr.length - 1 ? 'disabled' : ''} onclick="moveArr('faqs',${i},1,renderFaqs)"><i class="fa-solid fa-arrow-down"></i></button>
      <button class="mini-btn" onclick="editFaq('${f.id}')"><i class="fa-solid fa-pen"></i></button>
      <button class="mini-btn danger" onclick="deleteFaq('${f.id}')"><i class="fa-solid fa-trash"></i></button>
    </div></td></tr>`).join('')}
    </tbody></table></div>
    <button class="btn btn-primary btn-sm" style="margin-top:14px;" onclick="editFaq(null)"><i class="fa-solid fa-plus"></i> Nueva FAQ</button>
  </fieldset>
  <fieldset class="cfg"><legend>Respuestas personalizadas del Chatbot (${DB.chatbotRules.length})</legend>
    <div class="table-wrap" style="box-shadow:none;"><table class="tbl" style="min-width:0;"><thead><tr><th>Palabras clave</th><th>Respuesta</th><th>Botón cita</th><th>Acciones</th></tr></thead><tbody>
    ${DB.chatbotRules.map(r => `<tr><td><code>${esc(r.keywords)}</code></td><td>${esc(r.reply.slice(0, 80))}${r.reply.length > 80 ? '…' : ''}</td><td>${r.bookBtn ? 'Sí' : 'No'}</td>
    <td><div class="tbl-actions"><button class="mini-btn" onclick="editBotRule('${r.id}')"><i class="fa-solid fa-pen"></i></button><button class="mini-btn danger" onclick="deleteBotRule('${r.id}')"><i class="fa-solid fa-trash"></i></button></div></td></tr>`).join('') || '<tr><td colspan="4">Sin reglas personalizadas.</td></tr>'}
    </tbody></table></div>
    <button class="btn btn-primary btn-sm" style="margin-top:14px;" onclick="editBotRule(null)"><i class="fa-solid fa-plus"></i> Nueva regla del chatbot</button>
  </fieldset>
  <fieldset class="cfg"><legend>Promociones, cupones y convenios</legend>
    <h4 style="margin-bottom:8px;">Promociones (${DB.promos.length})</h4>
    <div class="table-wrap" style="box-shadow:none; margin-bottom:12px;"><table class="tbl" style="min-width:0;"><thead><tr><th>Título</th><th>Oferta</th><th>Código</th><th>Vigencia</th><th></th></tr></thead><tbody>
    ${DB.promos.map(p => `<tr><td><b>${esc(p.title)}</b></td><td>${esc(p.off)}</td><td><code>${esc(p.code)}</code></td><td>${fmtDateShort(p.expires)}</td><td><button class="mini-btn" onclick="editPromo('${p.id}')"><i class="fa-solid fa-pen"></i></button> <button class="mini-btn danger" onclick="deletePromo('${p.id}')"><i class="fa-solid fa-trash"></i></button></td></tr>`).join('') || '<tr><td colspan="5">Sin promociones.</td></tr>'}
    </tbody></table></div>
    <button class="btn btn-primary btn-sm" onclick="editPromo(null)"><i class="fa-solid fa-plus"></i> Nueva promoción</button>
    <h4 style="margin:20px 0 8px;">Cupones de descuento (${DB.coupons.length})</h4>
    <div class="table-wrap" style="box-shadow:none; margin-bottom:12px;"><table class="tbl" style="min-width:0;"><thead><tr><th>Código</th><th>Descuento</th><th>Usos / Límite</th><th>Vencimiento</th><th></th></tr></thead><tbody>
    ${DB.coupons.map((cp, i) => `<tr><td><code><b>${esc(cp.code)}</b></code></td><td>${cp.pct}%</td><td>${cp.used || 0} / ${cp.maxUses || '∞'}</td><td>${fmtDateShort(cp.expires)}</td><td><button class="mini-btn" onclick="editCoupon(${i})"><i class="fa-solid fa-pen"></i></button> <button class="mini-btn danger" onclick="deleteCoupon(${i})"><i class="fa-solid fa-trash"></i></button></td></tr>`).join('') || '<tr><td colspan="5">Sin cupones.</td></tr>'}
    </tbody></table></div>
    <button class="btn btn-primary btn-sm" onclick="editCoupon(null)"><i class="fa-solid fa-plus"></i> Nuevo cupón</button>
    <h4 style="margin:20px 0 8px;">Convenios con empresas y escuelas</h4>
    <div class="input-group"><input class="input" id="cv_name" placeholder="Nombre de empresa o escuela"><button class="btn btn-primary btn-sm" onclick="addConvenio()">Agregar convenio</button></div>
    <div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap;">${DB.convenios.map((cv, i) => `<span class="chip">${esc(cv)} <button style="background:none;border:none;color:inherit;cursor:pointer;" onclick="deleteConvenio(${i})"><i class="fa-solid fa-xmark"></i></button></span>`).join('')}</div>
  </fieldset>`;
}
function editService(id) {
  const s = id ? DB.services.find(x => x.id === id) : { name: '', desc: '', icon: 'fa-tooth', img: '', price: 600, duration: 45, postCare: '' };
  openEditorModal(id ? 'Editar servicio' : 'Nuevo servicio', `
    <div class="form-row"><div class="field"><label>Nombre *</label><input class="input" id="ed_name" value="${esc(s.name)}"></div><div class="field"><label>Precio ($)</label><input class="input" type="number" id="ed_price" value="${s.price}"></div></div>
    <div class="form-row"><div class="field"><label>Duración (min)</label><input class="input" type="number" id="ed_dur" value="${s.duration}"></div><div class="field"><label>Ícono Font Awesome</label><input class="input" id="ed_icon" value="${esc(s.icon || 'fa-tooth')}"></div></div>
    <div class="field"><label>Imagen opcional (URL o subir)</label><div class="input-group"><input class="input" id="ed_img" value="${esc(s.img || '')}"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('ed_img')"><i class="fa-solid fa-upload"></i></button></div></div>
    <div class="field"><label>Descripción</label><textarea class="textarea" id="ed_desc" rows="2">${esc(s.desc)}</textarea></div>
    <div class="field"><label>Instrucciones postratamiento</label><textarea class="textarea" id="ed_care" rows="2">${esc(s.postCare || '')}</textarea></div>`, () => {
    const name = $('#ed_name').value.trim(); if (!name) { toast('Ingresa el nombre del servicio.', 'warn'); return false; }
    const data = { name, price: +$('#ed_price').value || 0, duration: +$('#ed_dur').value || 45, icon: $('#ed_icon').value.trim() || 'fa-tooth', img: $('#ed_img').value.trim(), desc: $('#ed_desc').value.trim(), postCare: $('#ed_care').value.trim() };
    if (id) Object.assign(s, data); else DB.services.push({ id: uid(), ...data });
    saveDB(); renderServices(); renderCotizador(); renderAdmin('content'); toast('Servicio guardado.', 'success');
  });
}
function deleteService(id) { confirmAction('Eliminar servicio', '¿Eliminar este servicio?', () => { DB.services = DB.services.filter(s => s.id !== id); saveDB(); renderServices(); renderCotizador(); renderAdmin('content'); }); }
function editDoctor(id) {
  const d = id ? DB.doctors.find(x => x.id === id) : { name: '', spec: '', img: '', hours: 'Lun a Vie 09:00–19:00 · Sáb 09:00–14:00', schedule: { wd: ['09:00', '19:00'], sat: ['09:00', '14:00'] } };
  const sc = d.schedule || { wd: ['09:00', '19:00'], sat: ['09:00', '14:00'] };
  openEditorModal(id ? 'Editar doctor(a)' : 'Nuevo doctor(a)', `
    <div class="form-row"><div class="field"><label>Nombre *</label><input class="input" id="ed_name" value="${esc(d.name)}"></div><div class="field"><label>Especialidad</label><input class="input" id="ed_spec" value="${esc(d.spec)}"></div></div>
    <div class="field"><label>Foto (URL o subir)</label><div class="input-group"><input class="input" id="ed_img" value="${esc(d.img)}"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('ed_img')"><i class="fa-solid fa-upload"></i></button></div></div>
    <div class="form-row"><div class="field"><label>Lun a Vie — entrada</label><input class="input" type="time" id="ed_wdo" value="${esc(sc.wd ? sc.wd[0] : '')}"></div><div class="field"><label>Lun a Vie — salida</label><input class="input" type="time" id="ed_wdc" value="${esc(sc.wd ? sc.wd[1] : '')}"></div></div>
    <div class="form-row"><div class="field"><label>Sábados — entrada (vacío = descansa)</label><input class="input" type="time" id="ed_sato" value="${esc(sc.sat ? sc.sat[0] : '')}"></div><div class="field"><label>Sábados — salida</label><input class="input" type="time" id="ed_satc" value="${esc(sc.sat ? sc.sat[1] : '')}"></div></div>
    <div class="field"><label>Texto visible de horario (opcional)</label><input class="input" id="ed_hours" value="${esc(d.hours)}"></div>`, () => {
    const name = $('#ed_name').value.trim(); if (!name) { toast('Ingresa el nombre.', 'warn'); return false; }
    const wd = ($('#ed_wdo').value && $('#ed_wdc').value) ? [$('#ed_wdo').value, $('#ed_wdc').value] : null;
    const sat = ($('#ed_sato').value && $('#ed_satc').value) ? [$('#ed_sato').value, $('#ed_satc').value] : null;
    const autoHours = [wd ? `Lun a Vie ${wd[0]}–${wd[1]}` : '', sat ? `Sáb ${sat[0]}–${sat[1]}` : ''].filter(Boolean).join(' · ') || 'Previa cita';
    const data = { name, spec: $('#ed_spec').value.trim(), img: $('#ed_img').value.trim() || 'https://i.pravatar.cc/600?img=8', hours: $('#ed_hours').value.trim() || autoHours, schedule: { wd, sat } };
    if (id) Object.assign(d, data); else DB.doctors.push({ id: uid(), ...data });
    saveDB(); renderDoctors(); renderAdmin('content'); toast('Doctor y horario guardados.', 'success');
  });
}
function deleteDoctor(id) { confirmAction('Eliminar doctor', '¿Eliminar este doctor?', () => { DB.doctors = DB.doctors.filter(d => d.id !== id); saveDB(); renderDoctors(); renderAdmin('content'); }); }
function editBA(id) {
  const b = id ? DB.beforeAfter.find(x => x.id === id) : { title: '', before: '', after: '' };
  openEditorModal(id ? 'Editar caso antes/después' : 'Nuevo caso antes/después', `
    <div class="field"><label>Título del caso *</label><input class="input" id="ed_title" value="${esc(b.title)}" placeholder="Ej. Blanqueamiento láser"></div>
    <div class="field"><label>Foto ANTES (URL o subir) *</label><div class="input-group"><input class="input" id="ed_before" value="${esc(b.before)}"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('ed_before')"><i class="fa-solid fa-upload"></i></button></div></div>
    <div class="field"><label>Foto DESPUÉS (URL o subir) *</label><div class="input-group"><input class="input" id="ed_after" value="${esc(b.after)}"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('ed_after')"><i class="fa-solid fa-upload"></i></button></div></div>`, () => {
    const title = $('#ed_title').value.trim(), before = $('#ed_before').value.trim(), after = $('#ed_after').value.trim();
    if (!title || !before || !after) { toast('Completa título y ambas imágenes.', 'warn'); return false; }
    if (id) Object.assign(b, { title, before, after }); else DB.beforeAfter.push({ id: uid(), title, before, after });
    saveDB(); renderGallery(); renderAdmin('content'); toast('Caso guardado.', 'success');
  });
}
function deleteBA(id) { confirmAction('Eliminar caso', '¿Eliminar este par antes/después?', () => { DB.beforeAfter = DB.beforeAfter.filter(x => x.id !== id); activeBA = 0; saveDB(); renderGallery(); renderAdmin('content'); }); }
function editBlog(id) {
  const b = id ? DB.blog.find(x => x.id === id) : { title: '', cat: 'Higiene', img: '', scheduled: dISO(0), date: dISO(0), body: '' };
  openEditorModal(id ? 'Editar artículo' : 'Nuevo artículo', `
    <div class="form-row"><div class="field"><label>Título *</label><input class="input" id="ed_title" value="${esc(b.title)}"></div><div class="field"><label>Categoría</label><input class="input" id="ed_cat" value="${esc(b.cat)}"></div></div>
    <div class="form-row"><div class="field"><label>Imagen (URL o subir)</label><div class="input-group"><input class="input" id="ed_img" value="${esc(b.img || '')}"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('ed_img')"><i class="fa-solid fa-upload"></i></button></div></div><div class="field"><label>Fecha de publicación programada</label><input class="input" type="date" id="ed_date" value="${esc(b.scheduled || b.date || dISO(0))}"></div></div>
    <div class="field"><label>Contenido (HTML básico permitido)</label><textarea class="textarea" id="ed_body" rows="6">${esc(b.body)}</textarea></div>`, () => {
    const title = $('#ed_title').value.trim(); if (!title) { toast('Ingresa el título.', 'warn'); return false; }
    const dt = $('#ed_date').value || dISO(0);
    const data = { title, cat: $('#ed_cat').value.trim() || 'General', img: $('#ed_img').value.trim(), date: dt, scheduled: dt, body: $('#ed_body').value.trim() };
    if (id) Object.assign(b, data); else DB.blog.unshift({ id: uid(), ...data });
    saveDB(); renderBlog(); renderAdmin('content'); toast('Artículo guardado.', 'success');
  });
}
function deleteBlog(id) { confirmAction('Eliminar artículo', '¿Eliminar este artículo?', () => { DB.blog = DB.blog.filter(b => b.id !== id); saveDB(); renderBlog(); renderAdmin('content'); }); }
function editFaq(id) {
  const f = id ? DB.faqs.find(x => x.id === id) : { q: '', a: '', kw: '' };
  openEditorModal(id ? 'Editar pregunta frecuente' : 'Nueva pregunta frecuente', `
    <div class="field"><label>Pregunta *</label><input class="input" id="ed_q" value="${esc(f.q)}"></div>
    <div class="field"><label>Respuesta *</label><textarea class="textarea" id="ed_a" rows="3">${esc(f.a)}</textarea></div>
    <div class="field"><label>Palabras clave para el chatbot</label><input class="input" id="ed_kw" value="${esc(f.kw || '')}" placeholder="Separadas por espacio"></div>`, () => {
    const q = $('#ed_q').value.trim(), a = $('#ed_a').value.trim(); if (!q || !a) { toast('Completa pregunta y respuesta.', 'warn'); return false; }
    if (id) Object.assign(f, { q, a, kw: $('#ed_kw').value.trim() }); else DB.faqs.push({ id: uid(), q, a, kw: $('#ed_kw').value.trim() });
    saveDB(); renderFaqs(); renderAdmin('content'); toast('FAQ guardada.', 'success');
  });
}
function deleteFaq(id) { confirmAction('Eliminar FAQ', '¿Eliminar esta pregunta?', () => { DB.faqs = DB.faqs.filter(f => f.id !== id); saveDB(); renderFaqs(); renderAdmin('content'); }); }
function editBotRule(id) {
  const r = id ? DB.chatbotRules.find(x => x.id === id) : { keywords: '', reply: '', bookBtn: false };
  openEditorModal(id ? 'Editar regla del chatbot' : 'Nueva regla del chatbot', `
    <div class="field"><label>Palabras clave (separadas por espacio o coma) *</label><input class="input" id="ed_kw" value="${esc(r.keywords)}" placeholder="Ej. factura cfdi recibo"></div>
    <div class="field"><label>Respuesta del asistente *</label><textarea class="textarea" id="ed_reply" rows="3">${esc(r.reply)}</textarea></div>
    <label class="check"><input type="checkbox" id="ed_book" ${r.bookBtn ? 'checked' : ''}> Incluir botón “Agendar cita ahora”</label>`, () => {
    const keywords = $('#ed_kw').value.trim(), reply = $('#ed_reply').value.trim();
    if (!keywords || !reply) { toast('Completa palabras clave y respuesta.', 'warn'); return false; }
    const data = { keywords, reply, bookBtn: $('#ed_book').checked };
    if (id) Object.assign(r, data); else DB.chatbotRules.push({ id: uid(), ...data });
    saveDB(); renderAdmin('content'); toast('Regla del chatbot guardada.', 'success');
  });
}
function deleteBotRule(id) { DB.chatbotRules = DB.chatbotRules.filter(x => x.id !== id); saveDB(); renderAdmin('content'); }
function editPromo(id) {
  const p = id ? DB.promos.find(x => x.id === id) : { title: '', off: '', desc: '', code: '', expires: dISO(30) };
  openEditorModal(id ? 'Editar promoción' : 'Nueva promoción', `
    <div class="form-row"><div class="field"><label>Título *</label><input class="input" id="ed_title" value="${esc(p.title)}"></div><div class="field"><label>Etiqueta oferta (ej. 20% OFF)</label><input class="input" id="ed_off" value="${esc(p.off)}"></div></div>
    <div class="form-row"><div class="field"><label>Código</label><input class="input" id="ed_code" value="${esc(p.code)}"></div><div class="field"><label>Vigente hasta</label><input class="input" type="date" id="ed_exp" value="${esc(p.expires || dISO(30))}"></div></div>
    <div class="field"><label>Descripción</label><textarea class="textarea" id="ed_desc" rows="2">${esc(p.desc)}</textarea></div>`, () => {
    const title = $('#ed_title').value.trim(); if (!title) { toast('Ingresa el título.', 'warn'); return false; }
    const data = { title, off: $('#ed_off').value.trim(), code: $('#ed_code').value.trim().toUpperCase(), expires: $('#ed_exp').value || dISO(30), desc: $('#ed_desc').value.trim() };
    if (id) Object.assign(p, data); else DB.promos.push({ id: uid(), ...data });
    saveDB(); renderPromos(); renderAdmin('content'); toast('Promoción guardada.', 'success');
  });
}
function deletePromo(id) { DB.promos = DB.promos.filter(x => x.id !== id); saveDB(); renderPromos(); renderAdmin('content'); }
function editCoupon(idx) {
  const cp = typeof idx === 'number' ? DB.coupons[idx] : { code: '', pct: 10, expires: dISO(60), maxUses: 50, used: 0 };
  openEditorModal(typeof idx === 'number' ? 'Editar cupón' : 'Nuevo cupón', `
    <div class="form-row"><div class="field"><label>Código *</label><input class="input" id="ed_code" value="${esc(cp.code)}"></div><div class="field"><label>Descuento (%)</label><input class="input" type="number" id="ed_pct" value="${cp.pct}" min="1" max="100"></div></div>
    <div class="form-row"><div class="field"><label>Fecha de vencimiento</label><input class="input" type="date" id="ed_exp" value="${esc(cp.expires || dISO(60))}"></div><div class="field"><label>Límite de usos (0 = ilimitado)</label><input class="input" type="number" id="ed_max" value="${cp.maxUses || 0}" min="0"></div></div>`, () => {
    const code = $('#ed_code').value.trim().toUpperCase(); if (!code) { toast('Ingresa el código.', 'warn'); return false; }
    const data = { code, pct: Math.min(100, Math.max(1, +$('#ed_pct').value || 10)), expires: $('#ed_exp').value || dISO(60), maxUses: +$('#ed_max').value || 0, used: cp.used || 0 };
    if (typeof idx === 'number') DB.coupons[idx] = data; else DB.coupons.push(data);
    saveDB(); renderAdmin('content'); toast('Cupón guardado.', 'success');
  });
}
function deleteCoupon(idx) { DB.coupons.splice(idx, 1); saveDB(); renderAdmin('content'); }
function addConvenio() { const n = $('#cv_name').value.trim(); if (!n) return; DB.convenios.push(n); saveDB(); renderPromos(); renderAdmin('content'); }
function deleteConvenio(i) { DB.convenios.splice(i, 1); saveDB(); renderPromos(); renderAdmin('content'); }
function addGallery() { const u = $('#gl_url').value.trim(); if (!u) return; DB.gallery.push(u); saveDB(); renderGallery(); renderAdmin('content'); }
function deleteGallery(i) { DB.gallery.splice(i, 1); saveDB(); renderGallery(); renderAdmin('content'); }
/* --- Respaldo --- */
function exportJSON() { download('respaldo-colmenares.json', JSON.stringify(DB, null, 2)); log('Respaldo exportado'); toast('Respaldo descargado.', 'success'); }
function toCSV(rows) { return rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n'); }
function exportCSV(kind) {
  let rows = [], name = kind + '.csv';
  if (kind === 'citas') rows = [['Paciente', 'Teléfono', 'Servicio', 'Doctor', 'Fecha', 'Hora', 'Estado'], ...DB.appointments.map(a => [a.name, a.phone, a.service, a.doctor, a.date, a.time, a.status])];
  if (kind === 'pacientes') rows = [['Nombre', 'Correo', 'Teléfono', 'Nacimiento', 'Ciudad', 'Desde'], ...DB.users.filter(u => u.role === 'paciente').map(u => [u.name, u.email, u.phone, u.birth, u.profile.city, new Date(u.createdAt).toLocaleDateString('es-MX')])];
  if (kind === 'pagos') rows = [['Paciente', 'Concepto', 'Monto', 'Método', 'Fecha'], ...DB.payments.map(p => [p.patient, p.concept, p.amount, p.method, p.date])];
  if (kind === 'inventario') rows = [['Material', 'Stock', 'Mínimo', 'Unidad'], ...DB.inventory.map(i => [i.name, i.stock, i.min, i.unit])];
  if (kind === 'comentarios') rows = [['Tipo', 'Usuario', 'Contenido', 'Calificación', 'Estado', 'Fecha'], ...DB.reviews.map(r => ['Reseña', r.name, r.text, r.stars, r.status, new Date(r.ts).toLocaleDateString('es-MX')]), ...DB.comments.map(c => ['Comentario', c.name, c.text, '', c.status, new Date(c.ts).toLocaleDateString('es-MX')])];
  if (kind === 'publicaciones') rows = [['Autor', 'Tipo', 'Contenido', 'Privacidad', 'Estado', 'Fecha'], ...DB.posts.map(p => [p.name, p.clinic ? 'Consultorio' : 'Paciente', p.text, p.privacy, p.status, new Date(p.ts).toLocaleDateString('es-MX')])];
  if (kind === 'bitacora') rows = [['Fecha', 'Usuario', 'Acción'], ...DB.logs.map(l => [new Date(l.ts).toLocaleString('es-MX'), l.user, l.action])];
  download(name, '\uFEFF' + toCSV(rows), 'text/csv;charset=utf-8'); toast('CSV exportado.', 'success');
}
function exportJSONSection(kind) {
  const map = {
    citas: DB.appointments,
    pacientes: DB.users.filter(u => u.role === 'paciente').map(({ pass, ...safe }) => safe),
    comentarios: { resenas: DB.reviews, comentarios: DB.comments },
    publicaciones: DB.posts,
    pagos: DB.payments,
    inventario: DB.inventory
  };
  download(kind + '-colmenares.json', JSON.stringify(map[kind] || DB, null, 2)); toast('JSON exportado.', 'success');
}
function exportPatientsCSV() { exportCSV('pacientes'); }
$('#importInput').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => { try { const data = JSON.parse(r.result); if (!data.settings || !data.users) throw 0; DB = data; saveDB(); location.reload(); } catch (err) { toast('Archivo de respaldo no válido.', 'error'); } };
  r.readAsText(f);
});
function factoryReset() { confirmAction('Restaurar fábrica', 'Se borrarán TODOS los datos y se restaurarán los valores de demostración.', () => { localStorage.removeItem(DB_KEY); localStorage.removeItem('cds_session'); sessionStorage.removeItem('cds_session'); location.reload(); }); }
/* --- Configuración general --- */
function renderSettings(c) {
  const s = DB.settings;
  const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  c.innerHTML = `<div class="grid-2" style="align-items:start;">
    <fieldset class="cfg"><legend>General</legend>
      <div class="field"><label>Nombre del sitio</label><input class="input" id="gs_name" value="${esc(s.name)}"></div>
      <div class="field"><label>Zona horaria</label><select class="select" id="gs_tz">${['America/Mexico_City', 'America/Monterrey', 'America/Cancun', 'America/Chihuahua', 'America/Tijuana'].map(z => `<option ${s.timezone === z ? 'selected' : ''}>${z}</option>`).join('')}</select></div>
      <div class="switch-row"><span>Registro de nuevos usuarios</span><label class="switch"><input type="checkbox" id="gs_reg" ${s.registrationOpen ? 'checked' : ''}><span class="sl"></span></label></div>
      <div class="switch-row"><span>Moderación obligatoria de comentarios</span><label class="switch"><input type="checkbox" id="gs_mod" ${s.moderationRequired ? 'checked' : ''}><span class="sl"></span></label></div>
      <div class="switch-row"><span>Modo mantenimiento</span><label class="switch"><input type="checkbox" id="gs_maint" ${s.maintenance ? 'checked' : ''}><span class="sl"></span></label></div>
      <button class="btn btn-primary btn-sm" onclick="saveGenSettings()"><i class="fa-solid fa-floppy-disk"></i> Guardar</button>
    </fieldset>
    <fieldset class="cfg"><legend>Seguridad</legend>
      <div class="form-row">
        <div class="field"><label>Intentos antes de bloqueo</label><input class="input" type="number" id="gs_attempts" value="${s.security.maxAttempts}"></div>
        <div class="field"><label>Bloqueo (minutos)</label><input class="input" type="number" id="gs_lock" value="${s.security.lockMinutes}"></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Inactividad (minutos)</label><input class="input" type="number" id="gs_inact" value="${s.security.inactivity}"></div>
        <div class="field"><label>Verificación en dos pasos (admin)</label><select class="select" id="gs_2fa"><option value="1" ${s.security.twoFactor ? 'selected' : ''}>Activada</option><option value="0" ${!s.security.twoFactor ? 'selected' : ''}>Desactivada</option></select></div>
      </div>
      <button class="btn btn-primary btn-sm" onclick="saveSecuritySettings()"><i class="fa-solid fa-floppy-disk"></i> Guardar seguridad</button>
    </fieldset>
    <fieldset class="cfg"><legend>Horarios laborales</legend>
      ${days.map((d, i) => `<div class="form-row" style="align-items:end;"><div class="field"><label>${d} — apertura</label><input class="input" type="time" id="wh_${i}_o" value="${s.workHours[i] ? s.workHours[i][0] : ''}"></div><div class="field"><label>${d} — cierre</label><input class="input" type="time" id="wh_${i}_c" value="${s.workHours[i] ? s.workHours[i][1] : ''}"></div></div>`).join('')}
      <div class="form-row">
        <div class="field"><label>Duración de bloques (min)</label><input class="input" type="number" id="gs_block" value="${s.blockMinutes}" min="15" max="180"></div>
        <div class="field"><label>Máximo de citas por hora (por doctor)</label><input class="input" type="number" id="gs_maxPerHour" value="${s.maxPerHour || 1}" min="1" max="10"></div>
      </div>
      <div class="field"><label>Días no laborables / vacaciones (AAAA-MM-DD, separados por coma)</label><input class="input" id="gs_holidays" value="${esc(s.holidays.join(', '))}" placeholder="2026-12-25, 2027-01-01"></div>
      <div class="field"><label>Servicios disponibles para agendar en línea</label>
        <div style="display:flex; flex-direction:column; gap:6px; max-height:190px; overflow:auto; border:1px solid var(--border); border-radius:10px; padding:10px;">
          ${DB.services.map(sv => `<label class="check"><input type="checkbox" data-bookable="${sv.id}" ${sv.bookable !== false ? 'checked' : ''}> <span>${esc(sv.name)} (${money(sv.price)})</span></label>`).join('')}
        </div>
      </div>
      <button class="btn btn-primary btn-sm" onclick="saveHoursSettings()"><i class="fa-solid fa-floppy-disk"></i> Guardar horarios y servicios</button>
    </fieldset>
    <fieldset class="cfg"><legend>Cambiar mi contraseña</legend>
      <div class="field"><label>Nueva contraseña</label><input class="input" type="password" id="gs_newpass"></div>
      <button class="btn btn-primary btn-sm" onclick="changeAdminPass()"><i class="fa-solid fa-key"></i> Cambiar contraseña</button>
    </fieldset></div>`;
}
function saveGenSettings() { const s = DB.settings; s.name = $('#gs_name').value.trim() || s.name; s.timezone = $('#gs_tz')?.value || 'America/Mexico_City'; s.registrationOpen = $('#gs_reg').checked; s.moderationRequired = $('#gs_mod').checked; s.maintenance = $('#gs_maint').checked; saveDB(); applySettings(); showView(currentUser?.role === 'admin' ? 'admin' : 'public'); toast('Configuración guardada.', 'success'); }
function saveSecuritySettings() { const s = DB.settings.security; s.maxAttempts = +$('#gs_attempts').value || 5; s.lockMinutes = +$('#gs_lock').value || 5; s.inactivity = +$('#gs_inact').value || 30; s.twoFactor = $('#gs_2fa').value === '1'; saveDB(); toast('Seguridad actualizada.', 'success'); }
function saveHoursSettings() {
  const s = DB.settings;
  for (let i = 0; i < 7; i++) { const o = $('#wh_' + i + '_o').value, cl = $('#wh_' + i + '_c').value; s.workHours[i] = (o && cl) ? [o, cl] : null; }
  s.blockMinutes = Math.max(15, +$('#gs_block').value || 60);
  s.maxPerHour = Math.max(1, +$('#gs_maxPerHour')?.value || 1);
  s.holidays = $('#gs_holidays').value.split(',').map(x => x.trim()).filter(Boolean);
  $$('[data-bookable]').forEach(cb => { const sv = DB.services.find(x => x.id === cb.dataset.bookable); if (sv) sv.bookable = cb.checked; });
  saveDB(); renderServices(); toast('Horarios, capacidad y servicios actualizados.', 'success');
}
function changeAdminPass() { const np = $('#gs_newpass').value; if (pwStrength(np) < 3) { toast('La contraseña debe ser más fuerte.', 'error'); return; } currentUser.pass = np; saveDB(); toast('Contraseña actualizada.', 'success'); }
