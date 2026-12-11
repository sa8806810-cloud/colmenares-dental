'use strict';

/* ---------- Tabla de citas (mod/admin) ---------- */
function apptTableHTML(withFilters) {
  return `${withFilters ? `<div class="filter-bar">
    <input class="input" type="date" id="afDate">
    <select class="select" id="afStatus"><option value="">Todos los estados</option><option>pendiente</option><option>confirmada</option><option>completada</option><option>cancelada</option></select>
    <select class="select" id="afService"><option value="">Todos los servicios</option>${DB.services.map(s => `<option value="${esc(s.name)}">${esc(s.name)}</option>`).join('')}</select>
    <select class="select" id="afDoctor"><option value="">Todos los doctores</option>${DB.doctors.map(d => `<option value="${esc(d.name)}">${esc(d.name)}</option>`).join('')}</select>
    <button class="btn btn-primary btn-sm" onclick="drawApptTable()"><i class="fa-solid fa-filter"></i> Filtrar</button>
  </div>` : ''}<div id="apptTableWrap"></div>`;
}
function drawApptTable() {
  if (!$('#apptTableWrap')) { drawCal(); return; }
  const fd = $('#afDate')?.value || '', fs = $('#afStatus')?.value || '', fv = $('#afService')?.value || '', fdoc = $('#afDoctor')?.value || '';
  const list = DB.appointments.filter(a => (!fd || a.date === fd) && (!fs || a.status === fs) && (!fv || a.service === fv) && (!fdoc || a.doctor === fdoc)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  $('#apptTableWrap').innerHTML = list.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Paciente</th><th>Servicio</th><th>Doctor</th><th>Fecha / Hora</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
  ${list.map(a => `<tr><td><b>${esc(a.name)}</b><br><small style="color:var(--muted);">${esc(a.phone)}</small></td><td>${esc(a.service)}</td><td>${esc(a.doctor)}</td><td>${fmtDateShort(a.date)} · ${esc(a.time)} h</td><td>${apptStatusBadge(a.status)}</td>
  <td><div class="tbl-actions">
    ${a.status === 'pendiente' ? `<button class="mini-btn ok" title="Confirmar" onclick="setApptStatus('${a.id}','confirmada')"><i class="fa-solid fa-check"></i></button>` : ''}
    ${['pendiente', 'confirmada'].includes(a.status) ? `<button class="mini-btn" title="Completar" onclick="setApptStatus('${a.id}','completada')"><i class="fa-solid fa-circle-check"></i></button><button class="mini-btn" title="Reprogramar" onclick="rescheduleAppt('${a.id}')"><i class="fa-solid fa-calendar-days"></i></button><button class="mini-btn danger" title="Cancelar" onclick="setApptStatus('${a.id}','cancelada')"><i class="fa-solid fa-xmark"></i></button>` : ''}
    <button class="mini-btn danger" title="Eliminar" onclick="deleteAppt('${a.id}')"><i class="fa-solid fa-trash"></i></button>
  </div></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty"><i class="fa-solid fa-calendar-xmark"></i>Sin citas con estos filtros.</div>';
}
function bindApptTable() { drawApptTable(); }
/* Calendario visual mensual y semanal de citas con filtro por doctor */
let calMonth = new Date().toISOString().slice(0, 7), calMode = 'list';
let calWeekStart = (() => { const d = new Date(); const diff = (d.getDay() + 6) % 7; d.setDate(d.getDate() - diff); return d.toISOString().slice(0, 10); })();
function shiftCal(d) {
  if (calMode === 'week') {
    const dt = new Date(calWeekStart + 'T12:00:00'); dt.setDate(dt.getDate() + d * 7);
    calWeekStart = dt.toISOString().slice(0, 10); drawWeekCal();
  } else {
    const [y, m] = calMonth.split('-').map(Number);
    calMonth = new Date(y, m - 1 + d, 1).toISOString().slice(0, 7); drawCal();
  }
}
function renderApptSection(c) {
  c.innerHTML = `<div class="filter-bar">
    <div class="pill-tabs" id="apptViewTabs">
      <button class="${calMode === 'list' ? 'on' : ''}" data-v="list"><i class="fa-solid fa-list"></i> Lista</button>
      <button class="${calMode === 'week' ? 'on' : ''}" data-v="week"><i class="fa-solid fa-calendar-week"></i> Semana</button>
      <button class="${calMode === 'calendar' ? 'on' : ''}" data-v="calendar"><i class="fa-solid fa-calendar-days"></i> Mes</button>
    </div>
    <span id="calNavControls" style="display:${calMode === 'list' ? 'none' : 'inline-flex'}; gap:8px; align-items:center; flex-wrap:wrap;">
      <select class="select" id="calDoctor"><option value="">Todos los doctores</option>${DB.doctors.map(d => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('')}</select>
      <button class="btn btn-ghost btn-sm" onclick="shiftCal(-1)" aria-label="Anterior"><i class="fa-solid fa-chevron-left"></i></button>
      <b id="calLabel" style="min-width:165px; text-align:center; text-transform:capitalize; font-size:.9rem;"></b>
      <button class="btn btn-ghost btn-sm" onclick="shiftCal(1)" aria-label="Siguiente"><i class="fa-solid fa-chevron-right"></i></button>
    </span>
    <button class="btn btn-primary btn-sm" style="margin-left:auto;" onclick="openAppt()"><i class="fa-solid fa-plus"></i> Nueva cita</button>
  </div><div id="apptMain"></div>`;
  const drawActive = () => {
    const nav = c.querySelector('#calNavControls'); if (nav) nav.style.display = calMode === 'list' ? 'none' : 'inline-flex';
    if (calMode === 'calendar') drawCal();
    else if (calMode === 'week') drawWeekCal();
    else { c.querySelector('#apptMain').innerHTML = apptTableHTML(true); drawApptTable(); }
  };
  c.querySelectorAll('#apptViewTabs button').forEach(b => b.addEventListener('click', () => {
    c.querySelectorAll('#apptViewTabs button').forEach(x => x.classList.remove('on')); b.classList.add('on');
    calMode = b.dataset.v; drawActive();
  }));
  c.querySelector('#calDoctor').addEventListener('change', drawActive);
  drawActive();
}
function drawWeekCal() {
  const main = $('#apptMain'); if (!main) return;
  const docF = $('#calDoctor')?.value || '';
  const startDt = new Date(calWeekStart + 'T12:00:00');
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(startDt); d.setDate(d.getDate() + i); return { iso: d.toISOString().slice(0, 10), label: d.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric' }) }; });
  const endDt = new Date(startDt); endDt.setDate(endDt.getDate() + 6);
  if ($('#calLabel')) $('#calLabel').textContent = `${startDt.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })} – ${endDt.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const hours = [];
  for (let h = 9; h <= 18; h++) hours.push(String(h).padStart(2, '0') + ':00');
  const colors = { pendiente: '#fff3d6', confirmada: '#d9f2e3', completada: '#dbeafe', cancelada: '#fde2e2' };
  const appts = DB.appointments.filter(a => a.date >= days[0].iso && a.date <= days[6].iso && (!docF || a.doctorId === docF));
  let html = `<div style="overflow:auto;"><div class="week-grid"><div class="week-cell week-head">Hora</div>`;
  days.forEach(d => { html += `<div class="week-cell week-head" style="${d.iso === dISO(0) ? 'background:var(--primary-soft); color:var(--primary-2);' : ''}">${esc(d.label)}</div>`; });
  hours.forEach(hr => {
    html += `<div class="week-cell week-hour">${hr}</div>`;
    days.forEach(d => {
      const slotAppts = appts.filter(a => a.date === d.iso && (a.time || '').slice(0, 2) === hr.slice(0, 2));
      html += `<div class="week-cell">${slotAppts.map(a => `<div onclick="rescheduleAppt('${a.id}')" title="Clic para reprogramar · ${esc(a.name)} — ${esc(a.service)} (${a.status})" style="cursor:pointer; background:${colors[a.status] || '#eee'}; color:#16323a; border-radius:6px; padding:3px 5px; margin-bottom:2px; font-weight:600;">${esc(a.time)} ${esc(a.name.split(' ')[0])}<br><span style="font-weight:400; font-size:.63rem;">${esc(a.service)}</span></div>`).join('')}</div>`;
    });
  });
  html += '</div></div>';
  main.innerHTML = html;
}
function drawCal() {
  const main = $('#apptMain'); if (!main) return;
  const docF = $('#calDoctor')?.value || '';
  const [y, m] = calMonth.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  if ($('#calLabel')) $('#calLabel').textContent = first.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
  const start = (first.getDay() + 6) % 7, days = new Date(y, m, 0).getDate();
  const appts = DB.appointments.filter(a => a.date.startsWith(calMonth) && (!docF || a.doctorId === docF));
  const colors = { pendiente: '#fff3d6', confirmada: '#d9f2e3', completada: '#dbeafe', cancelada: '#fde2e2' };
  const dows = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  let grid = `<div style="display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:6px; margin-bottom:6px;">${dows.map(d => `<div style="text-align:center; font-size:.72rem; font-weight:700; color:var(--muted);">${d}</div>`).join('')}</div><div style="display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:6px;">`;
  for (let i = 0; i < start; i++) grid += `<div style="min-height:84px; border-radius:10px; background:var(--surface-2); opacity:.35;"></div>`;
  for (let d = 1; d <= days; d++) {
    const iso = `${calMonth}-${String(d).padStart(2, '0')}`;
    const list = appts.filter(a => a.date === iso);
    const isToday = iso === dISO(0);
    grid += `<div style="min-height:84px; border:1.5px solid ${isToday ? 'var(--primary)' : 'var(--border)'}; border-radius:10px; padding:5px; background:var(--surface); overflow:hidden;">
      <div style="display:flex; justify-content:space-between;"><b style="font-size:.78rem; ${isToday ? 'color:var(--primary);' : ''}">${d}</b>${list.length ? `<span style="font-size:.62rem; color:var(--muted);">${list.length}</span>` : ''}</div>
      ${list.slice(0, 3).map(a => `<div title="${esc(a.name)} · ${esc(a.service)} · ${esc(a.time)} h" style="font-size:.63rem; margin-top:3px; padding:2px 4px; border-radius:5px; background:${colors[a.status] || '#eee'}; color:#16323a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(a.time)} ${esc(a.name.split(' ')[0])}</div>`).join('')}
      ${list.length > 3 ? `<div style="font-size:.6rem; color:var(--muted);">+${list.length - 3} más</div>` : ''}
    </div>`;
  }
  grid += '</div>';
  const rows = appts.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const summary = `<div class="mini-card" style="margin-top:18px;"><h4><i class="fa-solid fa-list-check"></i> Citas de ${esc(first.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }))} (${rows.length})</h4>
    ${rows.length ? `<div class="table-wrap" style="box-shadow:none;"><table class="tbl" style="min-width:0;"><thead><tr><th>Paciente</th><th>Servicio</th><th>Doctor</th><th>Fecha</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
    ${rows.map(a => `<tr><td><b>${esc(a.name)}</b><br><small style="color:var(--muted);">${esc(a.phone)}</small></td><td>${esc(a.service)}</td><td>${esc(a.doctor)}</td><td>${fmtDateShort(a.date)} · ${esc(a.time)} h</td><td>${apptStatusBadge(a.status)}</td>
    <td><div class="tbl-actions">
      ${a.status === 'pendiente' ? `<button class="mini-btn ok" title="Confirmar" onclick="setApptStatus('${a.id}','confirmada')"><i class="fa-solid fa-check"></i></button>` : ''}
      ${['pendiente', 'confirmada'].includes(a.status) ? `<button class="mini-btn" title="Completar" onclick="setApptStatus('${a.id}','completada')"><i class="fa-solid fa-circle-check"></i></button><button class="mini-btn" title="Reprogramar" onclick="rescheduleAppt('${a.id}')"><i class="fa-solid fa-calendar-days"></i></button>` : ''}
      <button class="mini-btn danger" title="Eliminar" onclick="deleteAppt('${a.id}')"><i class="fa-solid fa-trash"></i></button>
    </div></td></tr>`).join('')}</tbody></table></div>` : '<p style="color:var(--muted);">Sin citas en este mes con el filtro seleccionado.</p>'}</div>`;
  main.innerHTML = grid + summary;
}
function refreshApptViews() { if (!$('#apptMain')) return; if (calMode === 'week') drawWeekCal(); else if (calMode === 'calendar') drawCal(); else drawApptTable(); }
function setApptStatus(id, st) {
  const a = DB.appointments.find(x => x.id === id); if (!a) return;
  a.status = st; saveDB(); log(`Cita ${st}: ${a.name} (${a.service})`);
  if (a.userId) notify(a.userId, `Tu cita de ${a.service} (${fmtDateShort(a.date)}) ahora está: ${st}.${st === 'completada' ? ' Ya puedes revisar los cuidados postratamiento y dejar tu reseña.' : ''}`, 'fa-calendar-check', a.id);
  if (st === 'cancelada') notifyWaitlistForSlot(a);
  refreshApptViews(); toast('Estado actualizado: ' + st, 'success');
}
function deleteAppt(id) { confirmAction('Eliminar cita', '¿Eliminar esta cita definitivamente?', () => { DB.appointments = DB.appointments.filter(a => a.id !== id); saveDB(); refreshApptViews(); }); }
