'use strict';

/* ---------- Paneles: navegación ---------- */
function guardRole(roles) { if (!currentUser || !roles.includes(currentUser.role)) { toast('No tienes permiso para acceder a este panel.', 'error'); showView('public'); return false; } return true; }
$$('#modSidebar .side-link[data-mod]').forEach(b => b.addEventListener('click', () => { $$('#modSidebar .side-link').forEach(x => x.classList.remove('on')); b.classList.add('on'); renderMod(b.dataset.mod); $('#modSidebar').classList.remove('open'); }));
$$('#adminSidebar .side-link[data-admin]').forEach(b => b.addEventListener('click', () => { $$('#adminSidebar .side-link').forEach(x => x.classList.remove('on')); b.classList.add('on'); renderAdmin(b.dataset.admin); $('#adminSidebar').classList.remove('open'); }));
$('#modExit').addEventListener('click', () => showView('public'));
$('#adminExit').addEventListener('click', () => showView('public'));
$('#adminModLink').addEventListener('click', () => { if (!guardRole(['admin'])) return; showView('mod'); renderMod('dashboard'); });
$('#modBackAdmin').addEventListener('click', () => { if (!guardRole(['admin'])) return; showView('admin'); renderAdmin('dashboard'); });
$('#modLogout').addEventListener('click', () => logout());
$('#adminLogout').addEventListener('click', () => logout());
$('#modSideToggle').addEventListener('click', () => $('#modSidebar').classList.toggle('open'));
$('#adminSideToggle').addEventListener('click', () => $('#adminSidebar').classList.toggle('open'));
function panelCounts() {
  const pr = DB.reviews.filter(r => r.status === 'pendiente').length + DB.comments.filter(c => c.status === 'pendiente').length;
  const rp = DB.reports.filter(r => r.status === 'pendiente').length;
  const ms = DB.messages.filter(m => !m.read && !m.archived).length;
  const set = (id, n) => { const el = $(id); el.textContent = n; el.style.display = n ? '' : 'none'; };
  set('#modCntReviews', pr); set('#modCntReports', rp); set('#modCntMsg', ms);
}
function statCard(icon, color, val, label) { return `<div class="stat-card"><span class="st-ic" style="background:${color}22; color:${color};"><i class="fa-solid ${icon}"></i></span><div><b>${val}</b><span>${label}</span></div></div>`; }
function apptStatusBadge(s) { return `<span class="status-badge st-${s}">${s}</span>`; }
function reviewStatusBadge(s) { return `<span class="status-badge st-${s}">${s}</span>`; }

/* ---------- MODERADOR ---------- */
let currentModSection = 'dashboard', msgFilter = 'activos';
function renderMod(section) {
  if (!guardRole(['moderador', 'admin'])) return;
  currentModSection = section;
  $$('#modSidebar .side-link[data-mod]').forEach(x => x.classList.toggle('on', x.dataset.mod === section));
  const titles = { dashboard: 'Resumen', reviews: 'Reseñas y comentarios', posts: 'Publicaciones', media: 'Fotos y perfiles', reports: 'Reportes', appointments: 'Citas', waitlist: 'Lista de espera', patients: 'Pacientes', clinical: 'Funciones clínicas', messages: 'Mensajes', wall: 'Muro del consultorio', words: 'Palabras prohibidas', logs: 'Bitácora' };
  $('#modTitle').textContent = titles[section] || 'Panel';
  const asAdmin = currentUser.role === 'admin';
  $('#modUserChip').textContent = currentUser.name + ' · ' + (asAdmin ? 'Administrador' : 'Moderador');
  $('#modBackAdmin').style.display = asAdmin ? '' : 'none';
  $('#modSidebar .logo small').textContent = asAdmin ? 'Moderación (admin)' : 'Panel Moderador';
  panelCounts();
  const c = $('#modContent');
  if (section === 'dashboard') {
    const today = dISO(0);
    c.innerHTML = `<div class="stat-grid">
      ${statCard('fa-star', '#f5b301', DB.reviews.filter(r => r.status === 'pendiente').length, 'Reseñas pendientes')}
      ${statCard('fa-flag', '#e5484d', DB.reports.filter(r => r.status === 'pendiente').length, 'Reportes pendientes')}
      ${statCard('fa-calendar-check', '#0F8B8D', DB.appointments.filter(a => a.date === today && a.status !== 'cancelada').length, 'Citas de hoy')}
      ${statCard('fa-envelope', '#7c5cd6', DB.messages.filter(m => !m.read).length, 'Mensajes sin leer')}
    </div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th>Actividad reciente</th><th>Usuario</th><th>Fecha</th></tr></thead><tbody>
    ${DB.logs.slice(0, 8).map(l => `<tr><td>${esc(l.action)}</td><td>${esc(l.user)}</td><td>${new Date(l.ts).toLocaleString('es-MX')}</td></tr>`).join('') || '<tr><td colspan="3">Sin actividad.</td></tr>'}
    </tbody></table></div>`;
  }
  else if (section === 'reviews') {
    c.innerHTML = `<div class="filter-bar"><div class="pill-tabs" id="revFilter">
      ${['pendiente', 'aprobada', 'rechazada', 'todas'].map((f, i) => `<button class="${i === 0 ? 'on' : ''}" data-f="${f}">${f[0].toUpperCase() + f.slice(1)}</button>`).join('')}
    </div></div><div id="revList"></div><h3 style="margin:28px 0 14px;">Comentarios en publicaciones</h3><div id="comList"></div>`;
    const draw = f => {
      const list = DB.reviews.filter(r => f === 'todas' || r.status === f);
      $('#revList').innerHTML = list.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Paciente</th><th>Calificación</th><th>Comentario</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
      ${list.map(r => `<tr><td><img class="avatar-sm" src="${esc(r.avatar || avatarFor({ name: r.name }))}" alt=""> ${esc(r.name)}<br><small style="color:var(--muted);">${timeAgo(r.ts)}</small></td><td>${starsHTML(r.stars)}</td><td style="max-width:320px;">${esc(r.text)}${r.reply ? `<div style="background:var(--primary-soft); border-radius:8px; padding:8px 10px; margin-top:6px; font-size:.82rem;"><b>Respuesta del consultorio:</b> ${esc(r.reply)}</div>` : ''}</td><td>${reviewStatusBadge(r.status)}</td>
      <td><div class="tbl-actions">
        <button class="mini-btn ok" title="Aprobar" onclick="modReview('${r.id}','aprobada')"><i class="fa-solid fa-check"></i></button>
        <button class="mini-btn" title="Rechazar" onclick="modReview('${r.id}','rechazada')"><i class="fa-solid fa-xmark"></i></button>
        <button class="mini-btn" title="${r.featured ? 'Quitar destacado' : 'Destacar'}" style="${r.featured ? 'color:#f5b301; border-color:#f5b301;' : ''}" onclick="modFeature('${r.id}')"><i class="fa-solid fa-star"></i></button>
        <button class="mini-btn" title="Responder" onclick="modReply('${r.id}')"><i class="fa-solid fa-reply"></i></button>
        <button class="mini-btn" title="Editar" onclick="modEditReview('${r.id}')"><i class="fa-solid fa-pen"></i></button>
        <button class="mini-btn danger" title="Eliminar" onclick="modDeleteReview('${r.id}')"><i class="fa-solid fa-trash"></i></button>
      </div></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty"><i class="fa-solid fa-star"></i>Sin reseñas en este filtro.</div>';
      const cl = DB.comments.filter(cm => f === 'todas' || cm.status === f);
      $('#comList').innerHTML = cl.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Usuario</th><th>Comentario</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
      ${cl.map(cm => `<tr><td>${esc(cm.name)}</td><td style="max-width:340px;">${esc(cm.text)}</td><td>${reviewStatusBadge(cm.status)}</td><td><div class="tbl-actions">
        <button class="mini-btn ok" onclick="modComment('${cm.id}','aprobada')"><i class="fa-solid fa-check"></i></button>
        <button class="mini-btn" onclick="modComment('${cm.id}','rechazada')"><i class="fa-solid fa-xmark"></i></button>
        <button class="mini-btn danger" onclick="modDeleteComment('${cm.id}')"><i class="fa-solid fa-trash"></i></button></div></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty"><i class="fa-regular fa-comment"></i>Sin comentarios en este filtro.</div>';
    };
    draw('pendiente');
    $$('#revFilter button').forEach(b => b.addEventListener('click', () => { $$('#revFilter button').forEach(x => x.classList.remove('on')); b.classList.add('on'); draw(b.dataset.f); }));
  }
  else if (section === 'posts') {
    c.innerHTML = `<div class="table-wrap"><table class="tbl"><thead><tr><th>Autor</th><th>Publicación</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
    ${DB.posts.map(p => `<tr><td>${esc(p.name)}${p.clinic ? ' <span class="chip" style="font-size:.6rem;">Consultorio</span>' : ''}<br><small style="color:var(--muted);">${timeAgo(p.ts)}</small></td><td style="max-width:340px;">${esc(p.text)}</td><td>${reviewStatusBadge(p.status)}</td>
    <td><div class="tbl-actions"><button class="mini-btn ok" onclick="modPost('${p.id}','aprobada')"><i class="fa-solid fa-check"></i></button><button class="mini-btn" onclick="modPost('${p.id}','rechazada')"><i class="fa-solid fa-xmark"></i></button><button class="mini-btn danger" onclick="modDeletePost('${p.id}')"><i class="fa-solid fa-trash"></i></button></div></td></tr>`).join('') || '<tr><td colspan="4">Sin publicaciones.</td></tr>'}
    </tbody></table></div>`;
  }
  else if (section === 'media') {
    const patients = DB.users.filter(u => u.role === 'paciente');
    const customAvatars = patients.filter(u => u.avatar);
    const customCovers = patients.filter(u => u.cover);
    const photos = DB.photos.slice();
    c.innerHTML = `<h3 style="margin-bottom:14px;">Fotos de perfil y portadas (${customAvatars.length + customCovers.length})</h3>
      <div class="media-mod-grid" style="margin-bottom:28px;">
        ${customAvatars.map(u => `<div class="media-mod-card"><img src="${esc(u.avatar)}" alt="Avatar de ${esc(u.name)}" onclick="openLightbox(this.src,this.alt)"><div class="mm-body"><div><b>${esc(u.name)}</b> <span class="chip" style="font-size:.6rem;">Avatar</span></div><div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:auto;"><button class="mini-btn danger" title="Quitar foto de perfil" onclick="clearUserMedia('${u.id}','avatar')"><i class="fa-solid fa-trash"></i></button><button class="mini-btn" title="Advertir" onclick="warnUser('${u.id}')"><i class="fa-solid fa-triangle-exclamation"></i></button><button class="mini-btn danger" title="Suspender temporalmente" onclick="suspendTemp('${u.id}')"><i class="fa-solid fa-ban"></i></button></div></div></div>`).join('')}
        ${customCovers.map(u => `<div class="media-mod-card"><img src="${esc(u.cover)}" alt="Portada de ${esc(u.name)}" onclick="openLightbox(this.src,this.alt)"><div class="mm-body"><div><b>${esc(u.name)}</b> <span class="chip" style="font-size:.6rem;">Portada</span></div><div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:auto;"><button class="mini-btn danger" title="Restablecer portada" onclick="clearUserMedia('${u.id}','cover')"><i class="fa-solid fa-trash"></i></button><button class="mini-btn" title="Advertir" onclick="warnUser('${u.id}')"><i class="fa-solid fa-triangle-exclamation"></i></button></div></div></div>`).join('')}
      </div>
      <h3 style="margin-bottom:14px;">Fotos en álbumes de pacientes (${photos.length})</h3>
      ${photos.length ? `<div class="media-mod-grid">${photos.map(ph => {
        const owner = DB.users.find(u => u.id === ph.userId);
        return `<div class="media-mod-card"><img src="${esc(ph.img)}" alt="${esc(ph.desc || 'Foto')}" onclick="openPhotoById('${ph.id}')"><div class="mm-body"><div><b>${esc(owner ? owner.name : 'Consultorio')}</b><br><small style="color:var(--muted);">Álbum: ${esc(ph.album)} · ${ph.privacy === 'publica' ? '🌐 Pública' : '🔒 Privada'}</small><div>${esc(ph.desc || '')}</div></div><div style="display:flex; gap:6px; margin-top:auto;"><button class="mini-btn danger" title="Eliminar foto" onclick="modDeletePhoto('${ph.id}')"><i class="fa-solid fa-trash"></i></button>${owner ? `<button class="mini-btn" title="Advertir" onclick="warnUser('${owner.id}')"><i class="fa-solid fa-triangle-exclamation"></i></button>` : ''}</div></div></div>`;
      }).join('')}</div>` : '<div class="empty"><i class="fa-solid fa-images"></i>Sin fotos subidas por pacientes.</div>'}`;
  }
  else if (section === 'reports') {
    c.innerHTML = DB.reports.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Reportado por</th><th>Tipo</th><th>Motivo</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
    ${DB.reports.map(r => `<tr><td>${esc(r.fromName)}<br><small style="color:var(--muted);">${timeAgo(r.ts)}</small></td><td>${esc(r.targetType)}</td><td>${esc(r.reason)}</td><td>${reviewStatusBadge(r.status)}</td>
    <td><div class="tbl-actions"><button class="mini-btn danger" title="Eliminar contenido" onclick="resolveReport('${r.id}',true)"><i class="fa-solid fa-trash"></i></button><button class="mini-btn ok" title="Descartar" onclick="resolveReport('${r.id}',false)"><i class="fa-solid fa-check"></i></button></div></td></tr>`).join('')}
    </tbody></table></div>` : '<div class="empty"><i class="fa-solid fa-flag"></i>No hay reportes.</div>';
  }
  else if (section === 'appointments') { renderApptSection(c); }
  else if (section === 'waitlist') {
    c.innerHTML = DB.waitlist.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Nombre</th><th>Teléfono</th><th>Servicio</th><th>Fecha deseada</th><th>Acciones</th></tr></thead><tbody>
    ${DB.waitlist.map(w => `<tr><td>${esc(w.name)}</td><td>${esc(w.phone)}</td><td>${esc(w.service)}</td><td>${fmtDate(w.date)}</td><td><div class="tbl-actions"><a class="mini-btn" title="Avisar por WhatsApp" href="https://wa.me/${esc(w.phone.replace(/\D/g, ''))}?text=${encodeURIComponent('Hola ' + w.name + ', se liberó un horario para tu cita de ' + w.service + '. ¿Te interesa?')}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i></a><button class="mini-btn danger" onclick="removeWaitlist('${w.id}')"><i class="fa-solid fa-trash"></i></button></div></td></tr>`).join('')}
    </tbody></table></div>` : '<div class="empty"><i class="fa-solid fa-hourglass-half"></i>La lista de espera está vacía.</div>';
  }
  else if (section === 'patients') {
    c.innerHTML = `<div class="filter-bar"><input class="input" id="patSearch" placeholder="Buscar paciente..." style="flex:1; min-width:220px;"></div><div id="patList"></div>`;
    const draw = q => {
      const list = DB.users.filter(u => u.role === 'paciente' && (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)));
      $('#patList').innerHTML = list.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Paciente</th><th>Contacto</th><th>Citas</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
      ${list.map(u => `<tr><td><img class="avatar-sm" src="${esc(avatarFor(u))}" alt=""> ${esc(u.name)}${u.suspended ? ' <span class="status-badge st-cancelada">Suspendido</span>' : ''}</td><td>${esc(u.phone)}<br><small style="color:var(--muted);">${esc(u.email)}</small></td><td>${DB.appointments.filter(a => a.userId === u.id).length}</td><td>${u.suspended ? 'Suspendido' : 'Activo'}</td>
      <td><div class="tbl-actions"><button class="mini-btn" title="Ver perfil y ficha" onclick="viewPatient('${u.id}')"><i class="fa-solid fa-eye"></i></button><button class="mini-btn" title="Advertir paciente (${u.warnings || 0})" onclick="warnUser('${u.id}')"><i class="fa-solid fa-triangle-exclamation"></i></button>${u.suspended ? `<button class="mini-btn ok" title="Reactivar" onclick="toggleSuspend('${u.id}')"><i class="fa-solid fa-check"></i></button>` : `<button class="mini-btn danger" title="Suspender temporalmente" onclick="suspendTemp('${u.id}')"><i class="fa-solid fa-ban"></i></button>`}</div></td></tr>`).join('')}
      </tbody></table></div>` : '<div class="empty"><i class="fa-solid fa-users"></i>Sin resultados.</div>';
    };
    draw(''); $('#patSearch').addEventListener('input', e => draw(e.target.value.toLowerCase()));
  }
  else if (section === 'clinical') { renderClinical(c); }
  else if (section === 'messages') {
    const filtered = DB.messages.filter(m => msgFilter === 'archivados' ? m.archived : msgFilter === 'noleidos' ? (!m.read && !m.archived) : !m.archived);
    c.innerHTML = `<div class="filter-bar"><div class="pill-tabs">
      ${[['activos', 'Activos'], ['noleidos', 'No leídos'], ['archivados', 'Archivados']].map(([k, l]) => `<button class="${msgFilter === k ? 'on' : ''}" onclick="msgFilter='${k}'; renderMod('messages')">${l}</button>`).join('')}
    </div></div>` + (filtered.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Remitente</th><th>Mensaje</th><th>Fecha</th><th>Acciones</th></tr></thead><tbody>
    ${filtered.map(m => `<tr style="${m.read ? '' : 'background:var(--primary-soft);'}"><td><b>${esc(m.name)}</b><br><small style="color:var(--muted);">${esc(m.phone)}</small></td><td style="max-width:340px;">${esc(m.text)}${m.reply ? `<div style="margin-top:6px; padding:6px 10px; border-radius:8px; background:var(--surface-2); font-size:.8rem;"><b>Respuesta:</b> ${esc(m.reply)}</div>` : ''}</td><td>${timeAgo(m.ts)}</td>
    <td><div class="tbl-actions">
      <button class="mini-btn" title="${m.read ? 'Marcar no leído' : 'Marcar leído'}" onclick="msgRead('${m.id}')"><i class="fa-solid fa-envelope${m.read ? '' : '-open'}"></i></button>
      <button class="mini-btn" title="Registrar respuesta" onclick="msgReply('${m.id}')"><i class="fa-solid fa-reply"></i></button>
      <a class="mini-btn" title="Responder por WhatsApp" href="https://wa.me/${esc(m.phone.replace(/\D/g, ''))}?text=${encodeURIComponent('Hola ' + m.name + ', te respondemos desde ' + DB.settings.name + ': ' + (m.reply || ''))}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i></a>
      <button class="mini-btn" title="${m.archived ? 'Desarchivar' : 'Archivar'}" onclick="msgArchive('${m.id}')"><i class="fa-solid fa-box-archive"></i></button>
      <button class="mini-btn danger" title="Eliminar" onclick="msgDelete('${m.id}')"><i class="fa-solid fa-trash"></i></button>
    </div></td></tr>`).join('')}
    </tbody></table></div>` : '<div class="empty"><i class="fa-solid fa-envelope"></i>No hay mensajes en esta bandeja.</div>');
  }
  else if (section === 'wall') {
    c.innerHTML = `<div class="mini-card" style="max-width:640px;"><h4><i class="fa-solid fa-bullhorn"></i> Publicar aviso en el muro del consultorio</h4>
      <div class="field"><label for="wallText">Texto del aviso</label><textarea class="textarea" id="wallText" rows="3" placeholder="Ej. Jornada de salud bucal el sábado..."></textarea></div>
      <div class="field"><label for="wallImg">Imagen (URL o subir archivo, opcional)</label><div class="input-group"><input class="input" id="wallImg" placeholder="https://..."><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('wallImg')"><i class="fa-solid fa-upload"></i></button></div></div>
      <button class="btn btn-primary" onclick="publishWall()"><i class="fa-solid fa-paper-plane"></i> Publicar aviso</button></div>
      <h3 style="margin:24px 0 12px;">Avisos publicados</h3>
      ${DB.posts.filter(p => p.clinic).map(p => `<div class="mini-card" style="max-width:640px;">${esc(p.text)}<br><small style="color:var(--muted);">${timeAgo(p.ts)}</small> <button class="mini-btn danger" style="float:right;" onclick="modDeletePost('${p.id}')"><i class="fa-solid fa-trash"></i></button></div>`).join('')}`;
  }
  else if (section === 'words') {
    c.innerHTML = `<div class="mini-card" style="max-width:640px;"><h4><i class="fa-solid fa-ban"></i> Palabras prohibidas</h4>
      <p style="color:var(--muted); font-size:.88rem;">Las publicaciones, comentarios y reseñas que contengan estas palabras serán bloqueadas automáticamente.</p>
      <div style="display:flex; gap:8px; margin:14px 0;"><input class="input" id="newBanned" placeholder="Nueva palabra o frase"><button class="btn btn-primary btn-sm" onclick="addBanned()">Agregar</button></div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">${DB.bannedWords.map(w => `<span class="chip" style="background:#fde2e2; color:#b91c1c;">${esc(w)} <button style="background:none;border:none;color:inherit;cursor:pointer;" onclick="removeBanned('${esc(w)}')"><i class="fa-solid fa-xmark"></i></button></span>`).join('')}</div></div>`;
  }
  else if (section === 'logs') { renderLogsView(c, false); }
}
function renderLogsView(c, isAdmin) {
  const users = [...new Set(DB.logs.map(l => l.user).filter(Boolean))];
  c.innerHTML = `<div class="filter-bar">
    <input class="input" id="logSearch" placeholder="Buscar acción o usuario..." style="flex:1; min-width:220px;">
    <select class="select" id="logUser"><option value="">Todos los usuarios</option>${users.map(u => `<option>${esc(u)}</option>`).join('')}</select>
    ${isAdmin ? `<button class="btn btn-ghost btn-sm" onclick="exportCSV('bitacora')"><i class="fa-solid fa-file-csv"></i> Exportar CSV</button>` : ''}
  </div><div id="logTableWrap"></div>`;
  const draw = () => {
    const q = ($('#logSearch')?.value || '').toLowerCase(), uf = $('#logUser')?.value || '';
    const rows = DB.logs.filter(l => (!q || l.action.toLowerCase().includes(q) || l.user.toLowerCase().includes(q)) && (!uf || l.user === uf));
    $('#logTableWrap').innerHTML = `<div class="table-wrap"><table class="tbl"><thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th></tr></thead><tbody>
    ${rows.map(l => `<tr><td>${new Date(l.ts).toLocaleString('es-MX')}</td><td><b>${esc(l.user)}</b></td><td>${esc(l.action)}</td></tr>`).join('') || '<tr><td colspan="3" style="text-align:center; color:var(--muted);">Sin registros que coincidan.</td></tr>'}
    </tbody></table></div>`;
  };
  draw();
  $('#logSearch').addEventListener('input', draw);
  $('#logUser').addEventListener('change', draw);
}
function modReview(id, st) { const r = DB.reviews.find(x => x.id === id); r.status = st; saveDB(); log(`Reseña ${st}: ${r.name}`); if (st === 'aprobada') notify(r.userId, '¡Tu reseña fue aprobada y ya es visible!', 'fa-star'); renderMod('reviews'); renderTestimonials(); toast('Reseña ' + st + '.', 'success'); }
function modFeature(id) { const r = DB.reviews.find(x => x.id === id); r.featured = !r.featured; saveDB(); log(`Reseña ${r.featured ? 'destacada' : 'sin destacar'}: ${r.name}`); renderMod('reviews'); renderTestimonials(); toast(r.featured ? 'Marcada como destacada.' : 'Destacado removido.', 'info'); }
function modReply(id) {
  const r = DB.reviews.find(x => x.id === id); if (!r) return;
  openEditorModal(`Responder reseña de ${r.name}`, `<div class="field"><label for="ed_reply">Respuesta pública del consultorio</label><textarea class="textarea" id="ed_reply" rows="3" placeholder="Gracias por tu confianza...">${esc(r.reply || '')}</textarea></div>`, () => {
    r.reply = $('#ed_reply').value.trim(); saveDB(); log(`Respuesta pública a reseña de ${r.name}`);
    if (r.userId && r.reply) notify(r.userId, `${DB.settings.name} respondió a tu reseña.`, 'fa-reply');
    renderMod('reviews'); renderTestimonials(); toast('Respuesta pública guardada.', 'success');
  });
}
function modEditReview(id) {
  const r = DB.reviews.find(x => x.id === id); if (!r) return;
  openEditorModal(`Editar reseña de ${r.name}`, `<div class="field"><label for="ed_rev">Comentario</label><textarea class="textarea" id="ed_rev" rows="3">${esc(r.text)}</textarea></div>`, () => {
    const t = $('#ed_rev').value.trim(); if (!t) { toast('La reseña no puede quedar vacía.', 'warn'); return false; }
    r.text = t; saveDB(); log(`Reseña editada: ${r.name}`); renderMod('reviews'); renderTestimonials(); toast('Reseña actualizada.', 'success');
  });
}
function modDeleteReview(id) { confirmAction('Eliminar reseña', '¿Eliminar esta reseña definitivamente?', () => { DB.reviews = DB.reviews.filter(r => r.id !== id); saveDB(); renderMod('reviews'); renderTestimonials(); }); }
function modComment(id, st) { const cm = DB.comments.find(x => x.id === id); cm.status = st; saveDB(); log(`Comentario ${st}`); renderMod('reviews'); }
function modDeleteComment(id) { confirmAction('Eliminar comentario', '¿Eliminar este comentario?', () => { DB.comments = DB.comments.filter(c => c.id !== id); saveDB(); renderMod('reviews'); }); }
function modPost(id, st) { const p = DB.posts.find(x => x.id === id); p.status = st; saveDB(); log(`Publicación ${st}`); renderMod('posts'); }
function modDeletePost(id) { confirmAction('Eliminar publicación', '¿Eliminar esta publicación?', () => { DB.posts = DB.posts.filter(p => p.id !== id); DB.comments = DB.comments.filter(c => c.postId !== id); saveDB(); log('Publicación eliminada'); renderMod(currentModSection === 'wall' ? 'wall' : 'posts'); toast('Publicación eliminada.', 'info'); }); }
function clearUserMedia(uidv, kind) {
  const u = DB.users.find(x => x.id === uidv); if (!u) return;
  confirmAction(kind === 'avatar' ? 'Quitar foto de perfil' : 'Restablecer portada', `Se retirará la imagen de ${u.name} y se le enviará un aviso.`, () => {
    if (kind === 'avatar') u.avatar = ''; else u.cover = '';
    saveDB(); notify(u.id, `Nuestro equipo de moderación retiró tu ${kind === 'avatar' ? 'foto de perfil' : 'portada'} por no cumplir las normas de la comunidad.`, 'fa-shield-halved');
    log(`Moderación: ${kind} retirado de ${u.name}`); renderMod('media'); toast('Imagen retirada.', 'success');
  });
}
function modDeletePhoto(photoId) {
  const ph = DB.photos.find(x => x.id === photoId); if (!ph) return;
  confirmAction('Eliminar foto', '¿Eliminar esta foto del álbum del paciente?', () => {
    DB.photos = DB.photos.filter(x => x.id !== photoId); saveDB();
    if (ph.userId) notify(ph.userId, 'Una de tus fotos fue retirada por moderación.', 'fa-shield-halved');
    log('Moderación: foto de álbum eliminada'); renderMod('media'); toast('Foto eliminada.', 'info');
  });
}
function warnUser(uidv) {
  const u = DB.users.find(x => x.id === uidv); if (!u) return;
  openEditorModal(`Enviar advertencia a ${u.name}`, `<div class="field"><label for="ed_warn">Motivo de la advertencia</label><textarea class="textarea" id="ed_warn" rows="3">Incumplimiento de las normas de la comunidad.</textarea></div>`, () => {
    const reason = $('#ed_warn').value.trim(); if (!reason) { toast('Escribe un motivo.', 'warn'); return false; }
    u.warnings = (u.warnings || 0) + 1;
    u.warningLog = u.warningLog || []; u.warningLog.unshift({ reason, by: currentUser.name, ts: Date.now() });
    notify(u.id, `⚠️ Advertencia del equipo de moderación (#${u.warnings}): ${reason}`, 'fa-triangle-exclamation');
    saveDB(); log(`Advertencia #${u.warnings} a ${u.name}: ${reason}`);
    toast(`Advertencia enviada a ${u.name}.`, 'warn');
    if (['patients', 'media'].includes(currentModSection) && $('#modView').style.display !== 'none') renderMod(currentModSection);
  });
}
function suspendTemp(uidv) {
  const u = DB.users.find(x => x.id === uidv); if (!u) return;
  openEditorModal(`Suspender a ${u.name}`, `
    <div class="field"><label for="ed_susp_days">Duración en días (0 = indefinida)</label><input class="input" type="number" id="ed_susp_days" value="7" min="0" max="365"></div>
    <p style="font-size:.82rem; color:var(--muted);">Si indicas días, la cuenta se reactivará automáticamente al vencer el plazo.</p>`, () => {
    const days = Math.max(0, parseInt($('#ed_susp_days').value, 10) || 0);
    u.suspended = true;
    u.suspendedUntil = days > 0 ? Date.now() + days * 864e5 : 0;
    saveDB(); log(`Suspendido ${days > 0 ? days + ' días' : 'indefinidamente'}: ${u.name}`);
    toast(`${u.name} suspendido${days > 0 ? ' por ' + days + ' días' : ''}.`, 'warn');
    if ($('#modView').style.display !== 'none') renderMod(currentModSection);
  });
}
function resolveReport(id, remove) {
  const r = DB.reports.find(x => x.id === id); r.status = 'resuelto';
  if (remove) { DB.posts = DB.posts.filter(p => p.id !== r.targetId); DB.comments = DB.comments.filter(c => c.id !== r.targetId); }
  saveDB(); log('Reporte resuelto'); renderMod('reports'); toast('Reporte resuelto.', 'success');
}
function removeWaitlist(id) { DB.waitlist = DB.waitlist.filter(w => w.id !== id); saveDB(); renderMod('waitlist'); }
function msgRead(id) { const m = DB.messages.find(x => x.id === id); m.read = !m.read; saveDB(); renderMod('messages'); panelCounts(); }
function msgReply(id) {
  const m = DB.messages.find(x => x.id === id); if (!m) return;
  openEditorModal(`Responder mensaje de ${m.name}`, `
    <div style="background:var(--surface-2); border-radius:10px; padding:10px 12px; font-size:.86rem; margin-bottom:12px;"><b>Mensaje:</b> ${esc(m.text)}</div>
    <div class="field"><label for="ed_msg_reply">Tu respuesta</label><textarea class="textarea" id="ed_msg_reply" rows="3" placeholder="Escribe la respuesta...">${esc(m.reply || '')}</textarea></div>`, () => {
    m.reply = $('#ed_msg_reply').value.trim(); m.read = true; saveDB(); log(`Respuesta a mensaje de ${m.name}`);
    renderMod('messages'); panelCounts(); toast('Respuesta guardada. También puedes enviarla por WhatsApp.', 'success');
  });
}
function msgArchive(id) { const m = DB.messages.find(x => x.id === id); m.archived = !m.archived; saveDB(); renderMod('messages'); panelCounts(); }
function msgDelete(id) { confirmAction('Eliminar mensaje', '¿Eliminar este mensaje definitivamente?', () => { DB.messages = DB.messages.filter(m => m.id !== id); saveDB(); renderMod('messages'); panelCounts(); }); }
function publishWall() {
  const text = $('#wallText').value.trim(); if (!text) { toast('Escribe el aviso.', 'warn'); return; }
  DB.posts.unshift({ id: uid(), userId: 'clinic', name: DB.settings.name, avatar: DB.settings.logo || 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=200&q=80', text, img: $('#wallImg').value.trim(), privacy: 'publica', status: 'aprobada', likes: [], ts: Date.now(), clinic: true });
  DB.users.filter(u => u.role === 'paciente').forEach(u => notify(u.id, 'Nuevo aviso del consultorio: ' + text.slice(0, 80), 'fa-bullhorn'));
  saveDB(); log('Aviso publicado en el muro'); renderMod('wall'); toast('Aviso publicado en el muro de todos los pacientes.', 'success');
}
function addBanned() { const w = $('#newBanned').value.trim().toLowerCase(); if (!w) return; if (!DB.bannedWords.includes(w)) DB.bannedWords.push(w); saveDB(); renderMod('words'); }
function removeBanned(w) { DB.bannedWords = DB.bannedWords.filter(x => x !== w); saveDB(); renderMod('words'); }
function toggleSuspend(id) { const u = DB.users.find(x => x.id === id); u.suspended = !u.suspended; u.suspendedUntil = 0; saveDB(); log((u.suspended ? 'Suspendido' : 'Reactivado') + ': ' + u.name); renderMod('patients'); }
function viewPatient(id) {
  const u = DB.users.find(x => x.id === id); if (!u) return;
  const appts = DB.appointments.filter(a => a.userId === id).sort((a, b) => b.date.localeCompare(a.date));
  const photos = DB.photos.filter(p => p.userId === id);
  const rec = getRecord(id);
  const extras = (DB.settings.profile.extraMedicalFields || []).map(label => {
    const key = 'extra_' + label.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    return `<div><small style="color:var(--muted);">${esc(label)}</small><br><b>${esc(u.medical.extra?.[key] || '—')}</b></div>`;
  }).join('');
  $('#pdTitle').textContent = 'Ficha completa — ' + u.name;
  $('#pdBody').innerHTML = `
    <div style="display:flex; gap:16px; align-items:center; flex-wrap:wrap; padding:14px; border-radius:16px; background:var(--surface-2); margin-bottom:18px;">
      <img src="${esc(avatarFor(u))}" alt="${esc(u.name)}" style="width:74px; height:74px; border-radius:50%; object-fit:cover; border:3px solid var(--primary);">
      <div style="flex:1; min-width:200px;">
        <h3 style="margin:0;">${esc(u.name)} ${u.suspended ? '<span class="status-badge st-cancelada">Suspendido</span>' : '<span class="status-badge st-aprobada">Activo</span>'}</h3>
        <small style="color:var(--muted);">${esc(u.email)} · ${esc(u.phone)} · Nacimiento: ${fmtDate(u.birth)}</small><br>
        <small style="color:var(--muted);">${esc(u.profile.city || '—')}${u.profile.colony ? ', ' + esc(u.profile.colony) : ''} · ${esc(u.profile.job || '—')} · Advertencias: <b>${u.warnings || 0}</b></small>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button class="btn btn-primary btn-sm" onclick="jumpToClinical('${u.id}','odo')"><i class="fa-solid fa-tooth"></i> Odontograma</button>
        <button class="btn btn-ghost btn-sm" onclick="jumpToClinical('${u.id}','exp')"><i class="fa-solid fa-file-medical"></i> Expediente</button>
        <button class="btn btn-ghost btn-sm" onclick="jumpToClinical('${u.id}','plan')"><i class="fa-solid fa-money-bill-wave"></i> Pagos</button>
      </div>
    </div>
    <div class="grid-2" style="align-items:start;">
      <div class="mini-card">
        <h4><i class="fa-solid fa-file-medical"></i> Ficha dental privada</h4>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:.86rem;">
          <div><small style="color:var(--muted);">Alergias</small><br><b style="${u.medical.allergies ? 'color:var(--danger);' : ''}">${esc(u.medical.allergies || 'Ninguna')}</b></div>
          <div><small style="color:var(--muted);">Medicamentos</small><br><b>${esc(u.medical.meds || '—')}</b></div>
          <div><small style="color:var(--muted);">Enfermedades</small><br><b>${esc(u.medical.diseases || '—')}</b></div>
          <div><small style="color:var(--muted);">Embarazo</small><br><b>${esc(u.medical.pregnant || 'no')}</b></div>
          <div style="grid-column:1/-1;"><small style="color:var(--muted);">Motivo de consulta</small><br><b>${esc(u.medical.reason || '—')}</b></div>
          <div style="grid-column:1/-1;"><small style="color:var(--muted);">Emergencia</small><br><b>${esc(u.emergency.name || '—')} ${u.emergency.relation ? '(' + esc(u.emergency.relation) + ')' : ''} ${esc(u.emergency.phone || '')}</b></div>
          ${extras}
        </div>
      </div>
      <div class="mini-card">
        <h4><i class="fa-solid fa-lock"></i> Notas internas del equipo</h4>
        <textarea class="textarea" id="pdInternalNotes" rows="4" placeholder="Notas visibles solo para moderador y administrador...">${esc(rec.internalNotes || '')}</textarea>
        <button class="btn btn-primary btn-sm" style="margin-top:10px;" onclick="saveInternalNotes('${u.id}')"><i class="fa-solid fa-floppy-disk"></i> Guardar nota interna</button>
        ${(u.warningLog || []).length ? `<div style="margin-top:12px; font-size:.8rem;"><b>Historial de advertencias:</b>${u.warningLog.map(w => `<div style="padding:4px 0; border-bottom:1px dashed var(--border);">⚠️ ${esc(w.reason)} <small style="color:var(--muted);">(${esc(w.by)})</small></div>`).join('')}</div>` : ''}
      </div>
    </div>
    <div class="grid-2" style="align-items:start;">
      <div class="mini-card">
        <h4><i class="fa-solid fa-calendar-check"></i> Historial de citas (${appts.length})</h4>
        ${appts.length ? appts.slice(0, 8).map(a => `<div class="summary-row"><span>${fmtDateShort(a.date)} ${esc(a.time)} · <b>${esc(a.service)}</b></span>${apptStatusBadge(a.status)}</div>`).join('') : '<p style="color:var(--muted); font-size:.86rem;">Sin citas registradas.</p>'}
      </div>
      <div class="mini-card">
        <h4><i class="fa-solid fa-images"></i> Fotos del paciente (${photos.length}) <button class="btn btn-ghost btn-sm" style="margin-left:auto;" onclick="uploadClinicPhotoFor('${u.id}')"><i class="fa-solid fa-upload"></i> Subir al álbum</button></h4>
        <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:8px;">
          ${photos.map(p => `<img src="${esc(p.img)}" alt="${esc(p.desc || '')}" title="${esc(p.album)}: ${esc(p.desc || '')}" style="height:68px; width:100%; object-fit:cover; border-radius:8px; cursor:pointer;" onclick="openPhotoById('${p.id}')">`).join('') || '<p style="grid-column:1/-1; color:var(--muted); font-size:.86rem;">Sin fotos.</p>'}
        </div>
      </div>
    </div>`;
  openModal('patientDetailModal');
}
function saveInternalNotes(id) { getRecord(id).internalNotes = $('#pdInternalNotes').value; saveDB(); log('Nota interna actualizada'); toast('Nota interna guardada.', 'success'); }
function uploadClinicPhotoFor(uidv) {
  pickFile('photo', data => {
    openEditorModal('Descripción de la foto clínica', `
      <img src="${data}" alt="Vista previa" style="max-height:180px; border-radius:12px; margin:0 auto 14px;">
      <div class="field"><label for="ed_cph_desc">Descripción para el paciente</label><input class="input" id="ed_cph_desc" value="Foto clínica del consultorio"></div>`, () => {
      const desc = $('#ed_cph_desc').value.trim() || 'Subida por el consultorio';
      DB.photos.unshift({ id: uid(), userId: uidv, album: 'consultorio', img: data, desc, privacy: 'privada', ts: Date.now() });
      saveDB(); notify(uidv, 'El consultorio subió una nueva foto a tu álbum "Del consultorio".', 'fa-images');
      toast('Foto añadida al álbum del paciente.', 'success'); viewPatient(uidv);
    });
  });
}
function jumpToClinical(uidv, tab) {
  clinPatient = uidv; clinTab = tab; closeModal('patientDetailModal');
  if ($('#adminView').style.display !== 'none') {
    $$('#adminSidebar .side-link[data-admin]').forEach(x => x.classList.toggle('on', x.dataset.admin === 'clinical'));
    renderAdmin('clinical');
  } else {
    renderMod('clinical');
  }
}
