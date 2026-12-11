'use strict';

/* ---------- Clínica: odontograma, expediente, pagos, inventario ---------- */
let clinPatient = null, clinMode = 'adulto', clinTab = 'odo';
function getRecord(uidv) { if (!DB.records[uidv]) DB.records[uidv] = { teeth: {}, notes: '', attachments: [], plan: [], consent: '' }; return DB.records[uidv]; }
function renderClinical(c) {
  const patients = DB.users.filter(u => u.role === 'paciente');
  if (!clinPatient || !patients.some(p => p.id === clinPatient)) clinPatient = patients[0]?.id || null;
  const m = DB.settings.modules || {};
  const tabs = [
    m.odontograma !== false ? ['odo', 'Odontograma'] : null,
    ['exp', 'Expediente'],
    m.pagos !== false ? ['plan', 'Plan y pagos'] : null,
    m.inventario !== false ? ['inv', 'Inventario'] : null,
    ['agenda', 'Agenda doctores']
  ].filter(Boolean);
  if (!tabs.some(([k]) => k === clinTab)) clinTab = tabs[0][0];
  c.innerHTML = `
  <div class="filter-bar">
    <select class="select" id="clinPatientSel">${patients.length ? patients.map(p => `<option value="${p.id}" ${p.id === clinPatient ? 'selected' : ''}>${esc(p.name)}</option>`).join('') : '<option value="">Sin pacientes registrados</option>'}</select>
    <div class="pill-tabs" id="clinTabs">${tabs.map(([k, l]) => `<button class="${clinTab === k ? 'on' : ''}" data-t="${k}">${l}</button>`).join('')}</div>
  </div><div id="clinBody"></div>`;
  $('#clinPatientSel').addEventListener('change', e => { clinPatient = e.target.value; drawClin(); });
  $$('#clinTabs button').forEach(b => b.addEventListener('click', () => { $$('#clinTabs button').forEach(x => x.classList.remove('on')); b.classList.add('on'); clinTab = b.dataset.t; drawClin(); }));
  drawClin();
}
function drawClin() {
  const el = $('#clinBody'); if (!el) return;
  if (['odo', 'exp', 'plan'].includes(clinTab) && !clinPatient) {
    el.innerHTML = '<div class="empty"><i class="fa-solid fa-user-plus"></i><b>No hay pacientes registrados</b><br>Registra o crea un paciente para abrir su expediente clínico.</div>';
    return;
  }
  if (clinTab === 'odo') drawOdo(el);
  else if (clinTab === 'exp') drawExp(el);
  else if (clinTab === 'plan') drawPlan(el);
  else if (clinTab === 'inv') drawInv(el);
  else if (clinTab === 'agenda') drawAgenda(el);
}
const TOOTH_STATES = [['sano', 'Sano', '#e8f6f7'], ['caries', 'Caries', '#fde2e2'], ['resina', 'Resina', '#dbeafe'], ['endodoncia', 'Endodoncia', '#ede9fe'], ['corona', 'Corona', '#fef3c7'], ['ausente', 'Ausente', '#e5e7eb'], ['implante', 'Implante', '#d9f2e3']];
function drawOdo(el) {
  const rec = getRecord(clinPatient);
  const top = clinMode === 'adulto' ? [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28] : [55, 54, 53, 52, 51, 61, 62, 63, 64, 65];
  const bot = clinMode === 'adulto' ? [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38] : [85, 84, 83, 82, 81, 71, 72, 73, 74, 75];
  const tooth = n => { const st = rec.teeth[n]?.state || 'sano'; return `<button class="tooth" data-state="${st}" onclick="openTooth(${n})" title="Diente ${n}: ${st}"><i class="fa-solid fa-tooth"></i>${n}</button>`; };
  el.innerHTML = `<div class="odo-wrap">
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:16px;">
      <h3 style="margin:0;"><i class="fa-solid fa-tooth" style="color:var(--primary);"></i> Odontograma</h3>
      <div class="pill-tabs"><button class="${clinMode === 'adulto' ? 'on' : ''}" onclick="setClinMode('adulto')">Adulto (32)</button><button class="${clinMode === 'infantil' ? 'on' : ''}" onclick="setClinMode('infantil')">Infantil (20)</button></div>
    </div>
    <div class="odo-row">${top.map(tooth).join('')}</div>
    <div style="text-align:center; color:var(--muted); font-size:.8rem; margin:4px 0;">— Línea media —</div>
    <div class="odo-row">${bot.map(tooth).join('')}</div>
    <div class="odo-legend">${TOOTH_STATES.map(([k, l, col]) => `<span><span class="lg" style="background:${col}; border:1px solid var(--border);"></span>${l}</span>`).join('')}</div>
    <p style="font-size:.82rem; color:var(--muted); margin-top:12px;">Haz clic en un diente para registrar o cambiar su estado. Se guarda en el expediente con fecha.</p>
  </div>
  <div class="mini-card" style="margin-top:18px;">
    <h4><i class="fa-solid fa-clock-rotate-left"></i> Historial del odontograma (${(rec.toothHistory || []).length})</h4>
    ${(rec.toothHistory || []).length ? rec.toothHistory.slice(0, 12).map(h => `<div class="summary-row" style="font-size:.85rem;"><span>${fmtDateShort(h.date)} · <b>Pieza ${h.tooth}</b> → <span class="chip" style="font-size:.66rem;">${esc(h.state)}</span>${h.note ? ' · ' + esc(h.note) : ''}</span><small style="color:var(--muted);">${esc(h.by || '')}</small></div>`).join('') : '<p style="color:var(--muted); font-size:.85rem; margin:0;">Aún no hay registros en el odontograma de este paciente.</p>'}
  </div>`;
}
function setClinMode(m) { clinMode = m; drawClin(); }
let toothNum = null;
function openTooth(n) {
  toothNum = n; const rec = getRecord(clinPatient);
  $('#toothTitle').textContent = 'Pieza ' + n + (rec.teeth[n] ? ` · ${rec.teeth[n].state} (${fmtDateShort(rec.teeth[n].date)})` : '');
  $('#toothStates').innerHTML = TOOTH_STATES.map(([k, l]) => `<button class="btn btn-ghost btn-sm" onclick="setToothState('${k}')">${l}</button>`).join('') + `<div style="grid-column:1/-1; margin-top:8px;"><input class="input" id="toothNote" placeholder="Nota opcional (ej. cara oclusal)" value="${esc(rec.teeth[n]?.note || '')}"></div>`;
  openModal('toothModal');
}
function setToothState(st) {
  const rec = getRecord(clinPatient);
  const note = ($('#toothNote')?.value || '').trim();
  rec.teeth[toothNum] = { state: st, date: dISO(0), note };
  rec.toothHistory = rec.toothHistory || [];
  rec.toothHistory.unshift({ tooth: toothNum, state: st, date: dISO(0), note, by: currentUser?.name || '' });
  saveDB(); log(`Odontograma: pieza ${toothNum} → ${st}`); closeModal('toothModal'); drawClin(); toast(`Pieza ${toothNum} marcada como ${st}.`, 'success');
}
function drawExp(el) {
  const u = DB.users.find(x => x.id === clinPatient); const rec = getRecord(clinPatient);
  el.innerHTML = `<div class="grid-2" style="align-items:start;">
    <div class="mini-card"><h4><i class="fa-solid fa-file-medical"></i> Expediente clínico — ${esc(u.name)}</h4>
      <p style="font-size:.88rem; color:var(--muted);">Alergias: <b>${esc(u.medical.allergies || '—')}</b> · Medicamentos: <b>${esc(u.medical.meds || '—')}</b> · Enfermedades: <b>${esc(u.medical.diseases || '—')}</b></p>
      <div class="field"><label for="recNotes">Notas clínicas</label><textarea class="textarea" id="recNotes" rows="4">${esc(rec.notes)}</textarea></div>
      <button class="btn btn-primary btn-sm" onclick="saveRecNotes()"><i class="fa-solid fa-floppy-disk"></i> Guardar notas</button>
      <h4 style="margin-top:22px;"><i class="fa-solid fa-paperclip"></i> Archivos adjuntos (radiografías)</h4>
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;">${rec.attachments.map((a, i) => `<span style="position:relative; display:inline-block;"><img src="${esc(a)}" alt="Radiografía #${i + 1}" style="width:90px; height:90px; object-fit:cover; border-radius:10px; cursor:pointer;" onclick="openLightbox(this.src,this.alt)"><button class="mini-btn danger" title="Quitar adjunto" style="position:absolute; top:3px; right:3px; width:22px; height:22px; font-size:.65rem;" onclick="removeAttachment(${i})"><i class="fa-solid fa-xmark"></i></button></span>`).join('') || '<small style="color:var(--muted);">Sin archivos.</small>'}</div>
      <button class="btn btn-ghost btn-sm" onclick="pickFile('photo', d => { getRecord(clinPatient).attachments.push(d); saveDB(); drawClin(); })"><i class="fa-solid fa-cloud-arrow-up"></i> Adjuntar radiografía</button>
    </div>
    <div>
      <div class="mini-card"><h4><i class="fa-solid fa-pen-nib"></i> Consentimiento informado (firma digital)</h4>
        <canvas id="sigCanvas" width="520" height="180" style="width:100%; border:2px dashed var(--border); border-radius:12px; background:#ffffff; touch-action:none; cursor:crosshair;"></canvas>
        <div style="display:flex; gap:8px; margin-top:10px;"><button class="btn btn-primary btn-sm" onclick="saveSignature()"><i class="fa-solid fa-floppy-disk"></i> Guardar firma</button><button class="btn btn-ghost btn-sm" onclick="clearSignature()"><i class="fa-solid fa-eraser"></i> Limpiar</button></div>
        ${rec.consent ? `<img src="${esc(rec.consent)}" alt="Firma guardada" style="margin-top:12px; max-height:90px; border:1px solid var(--border); border-radius:10px; background:#fff;">` : ''}
      </div>
      <div class="mini-card"><h4><i class="fa-solid fa-prescription"></i> Receta médica</h4>
        <div class="field"><label for="rxText">Medicamentos e indicaciones</label><textarea class="textarea" id="rxText" rows="3" placeholder="Ej. Ibuprofeno 400 mg cada 8 h por 3 días"></textarea></div>
        <button class="btn btn-accent btn-sm" onclick="printRecipe()"><i class="fa-solid fa-print"></i> Guardar e imprimir PDF</button>
        ${(rec.recipes || []).length ? `<div style="margin-top:14px;"><b style="font-size:.82rem;">Recetas emitidas:</b>${rec.recipes.slice(0, 5).map((rx, i) => `<div class="summary-row" style="font-size:.82rem;"><span>${fmtDateShort(rx.date)} · ${esc(rx.text.slice(0, 48))}…</span><button class="mini-btn" title="Reimprimir" onclick="printRecipe(${i})"><i class="fa-solid fa-print"></i></button></div>`).join('')}</div>` : ''}
      </div>
    </div></div>`;
  initSignature();
}
function saveRecNotes() { getRecord(clinPatient).notes = $('#recNotes').value; saveDB(); toast('Notas guardadas.', 'success'); }
function removeAttachment(i) { confirmAction('Quitar archivo', '¿Eliminar esta radiografía del expediente?', () => { getRecord(clinPatient).attachments.splice(i, 1); saveDB(); drawClin(); toast('Archivo eliminado.', 'info'); }); }
let sigCtx = null, sigDrawing = false;
function initSignature() {
  const cv = $('#sigCanvas'); if (!cv) return;
  sigCtx = cv.getContext('2d');
  sigCtx.fillStyle = '#ffffff'; sigCtx.fillRect(0, 0, cv.width, cv.height);
  sigCtx.lineWidth = 2.6; sigCtx.lineCap = 'round'; sigCtx.strokeStyle = '#16323a';
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (cv.width / r.width), (e.clientY - r.top) * (cv.height / r.height)]; };
  cv.addEventListener('pointerdown', e => { sigDrawing = true; const [x, y] = pos(e); sigCtx.beginPath(); sigCtx.moveTo(x, y); cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!sigDrawing) return; const [x, y] = pos(e); sigCtx.lineTo(x, y); sigCtx.stroke(); });
  cv.addEventListener('pointerup', () => sigDrawing = false);
}
function clearSignature() { const cv = $('#sigCanvas'); sigCtx.fillStyle = '#ffffff'; sigCtx.fillRect(0, 0, cv.width, cv.height); }
function saveSignature() { getRecord(clinPatient).consent = $('#sigCanvas').toDataURL('image/png'); saveDB(); log('Consentimiento informado firmado'); toast('Firma guardada en el expediente.', 'success'); drawClin(); }
function printRecipe(savedIdx) {
  const u = DB.users.find(x => x.id === clinPatient); const rec = getRecord(clinPatient);
  let text = '', date = dISO(0);
  if (typeof savedIdx === 'number' && rec.recipes?.[savedIdx]) { text = rec.recipes[savedIdx].text; date = rec.recipes[savedIdx].date; }
  else {
    text = ($('#rxText')?.value || '').trim();
    if (!text) { toast('Escribe las indicaciones de la receta.', 'warn'); return; }
    rec.recipes = rec.recipes || []; rec.recipes.unshift({ text, date, by: currentUser?.name || '' });
    saveDB(); log(`Receta emitida para ${u.name}`); drawClin();
  }
  const w = window.open('', '_blank');
  if (!w) { toast('Activa las ventanas emergentes para imprimir el PDF.', 'warn'); return; }
  w.document.write(`<html><head><title>Receta — ${esc(DB.settings.name)}</title><style>body{font-family:Arial,sans-serif;padding:40px;color:#16323a;max-width:680px;margin:auto}h1{color:${DB.settings.colors.primary};margin:0}hr{border:0;border-top:2px solid ${DB.settings.colors.primary};margin:16px 0}.rx{min-height:180px;white-space:pre-line;font-size:15px;line-height:1.7;padding:16px;background:#f4fbfb;border-radius:10px}</style></head><body>
  <h1>${esc(DB.settings.name)}</h1><p style="margin:4px 0;">${esc(DB.settings.address)} · Tel: ${esc(DB.settings.phone)}</p><hr>
  <p><b>Paciente:</b> ${esc(u.name)} &nbsp;|&nbsp; <b>Alergias:</b> ${esc(u.medical.allergies || 'Ninguna')} &nbsp;|&nbsp; <b>Fecha:</b> ${fmtDate(date)}</p>
  <p><b>Rx / Indicaciones:</b></p><div class="rx">${esc(text)}</div>
  <p style="margin-top:48px;">Firma del doctor(a): ______________________________<br><small>${esc(currentUser?.name || '')}</small></p>
  <script>window.print()<\/script></body></html>`);
  w.document.close();
}
function printPlan() {
  const u = DB.users.find(x => x.id === clinPatient); const rec = getRecord(clinPatient);
  if (!rec.plan.length) { toast('Agrega al menos una partida al presupuesto.', 'warn'); return; }
  const total = rec.plan.reduce((a, p) => a + (p.price - p.discount), 0), paid = rec.plan.reduce((a, p) => a + p.paid, 0);
  const w = window.open('', '_blank');
  if (!w) { toast('Activa las ventanas emergentes para imprimir el PDF.', 'warn'); return; }
  w.document.write(`<html><head><title>Presupuesto — ${esc(DB.settings.name)}</title><style>body{font-family:Arial,sans-serif;padding:40px;color:#16323a;max-width:720px;margin:auto}h1{color:${DB.settings.colors.primary};margin:0}table{width:100%;border-collapse:collapse;margin:18px 0}th,td{border:1px solid #d9ecec;padding:9px;text-align:left}th{background:#e8f6f7}</style></head><body>
  <h1>${esc(DB.settings.name)}</h1><p>${esc(DB.settings.address)} · Tel: ${esc(DB.settings.phone)}</p><hr>
  <h2>Plan de tratamiento y presupuesto</h2>
  <p><b>Paciente:</b> ${esc(u.name)} &nbsp;|&nbsp; <b>Fecha:</b> ${fmtDate(dISO(0))}</p>
  <table><thead><tr><th>Servicio</th><th>Precio</th><th>Descuento</th><th>Abonado</th><th>Saldo</th></tr></thead><tbody>
  ${rec.plan.map(p => `<tr><td>${esc(p.service)}</td><td>${money(p.price)}</td><td>${money(p.discount)}</td><td>${money(p.paid)}</td><td><b>${money(p.price - p.discount - p.paid)}</b></td></tr>`).join('')}
  </tbody></table>
  <p style="font-size:16px;">Total neto: <b>${money(total)}</b> &nbsp;|&nbsp; Abonado: <b>${money(paid)}</b> &nbsp;|&nbsp; Saldo pendiente: <b style="color:#F96D3F;">${money(total - paid)}</b></p>
  ${rec.consent ? `<p><b>Consentimiento firmado:</b><br><img src="${rec.consent}" style="max-height:80px;border:1px solid #ccc;border-radius:6px;"></p>` : ''}
  <script>window.print()<\/script></body></html>`);
  w.document.close();
}
function drawPlan(el) {
  const rec = getRecord(clinPatient);
  const total = rec.plan.reduce((a, p) => a + (p.price - p.discount), 0);
  const paid = rec.plan.reduce((a, p) => a + p.paid, 0);
  el.innerHTML = `<div class="grid-2" style="align-items:start;">
    <div class="mini-card"><h4><i class="fa-solid fa-clipboard-list"></i> Plan de tratamiento y presupuesto</h4>
      <div class="table-wrap" style="box-shadow:none;"><table class="tbl" style="min-width:0;"><thead><tr><th>Servicio</th><th>Precio</th><th>Dto.</th><th>Abonos</th><th>Saldo</th><th></th></tr></thead><tbody>
      ${rec.plan.map((p, i) => `<tr><td>${esc(p.service)}</td><td>${money(p.price)}</td><td>${money(p.discount)}</td><td>${money(p.paid)}</td><td><b>${money(p.price - p.discount - p.paid)}</b></td><td><button class="mini-btn danger" onclick="removePlanRow(${i})"><i class="fa-solid fa-trash"></i></button></td></tr>`).join('') || '<tr><td colspan="6">Sin partidas.</td></tr>'}
      </tbody></table></div>
      <div class="form-row" style="margin-top:14px;">
        <div class="field"><label>Servicio</label><select class="select" id="planService">${DB.services.map(s => `<option value="${esc(s.name)}" data-p="${s.price}">${esc(s.name)}</option>`).join('')}</select></div>
        <div class="field"><label>Descuento ($)</label><input class="input" type="number" id="planDiscount" value="0" min="0"></div>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button class="btn btn-primary btn-sm" onclick="addPlanRow()"><i class="fa-solid fa-plus"></i> Agregar partida</button>
        <button class="btn btn-ghost btn-sm" onclick="printPlan()"><i class="fa-solid fa-file-pdf"></i> Imprimir presupuesto PDF</button>
      </div>
      <p style="margin-top:14px; font-size:.95rem;">Total: <b>${money(total)}</b> · Abonado: <b>${money(paid)}</b> · <span style="color:var(--accent-2);">Saldo: <b>${money(total - paid)}</b></span></p>
      <div style="margin-top:20px; padding-top:16px; border-top:1px solid var(--border);">
        <h4><i class="fa-solid fa-chart-pie"></i> Reporte de ingresos</h4>
        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:10px;">
          <select class="select" id="repPeriod" style="width:auto; padding:7px 10px; font-size:.84rem;" onchange="renderIncomeReport()"><option value="month">Mensual</option><option value="day">Diario</option></select>
          <input class="input" type="date" id="repDate" value="${dISO(0)}" style="width:auto; padding:7px 10px; font-size:.84rem;" onchange="renderIncomeReport()">
        </div>
        <div id="incomeReportBox" style="font-size:.86rem;"></div>
      </div>
    </div>
    <div>
      <div class="mini-card"><h4><i class="fa-solid fa-money-bill-wave"></i> Registrar pago</h4>
        <div class="form-row">
          <div class="field"><label>Concepto</label><input class="input" id="payConcept" placeholder="Ej. Anticipo implante"></div>
          <div class="field"><label>Monto ($)</label><input class="input" type="number" id="payAmount" min="1"></div>
        </div>
        <div class="field"><label>Método</label><select class="select" id="payMethod"><option>Efectivo</option><option>Tarjeta</option><option>Transferencia</option></select></div>
        <button class="btn btn-accent btn-sm" onclick="addPayment()"><i class="fa-solid fa-plus"></i> Registrar pago</button>
      </div>
      <div class="mini-card"><h4><i class="fa-solid fa-receipt"></i> Pagos del paciente</h4>
        ${DB.payments.filter(p => p.userId === clinPatient).map(p => `<div class="summary-row"><span>${fmtDateShort(p.date)} · ${esc(p.concept)} (${esc(p.method)})</span><b>${money(p.amount)}</b><button class="mini-btn" title="Recibo" onclick="printReceipt('${p.id}')"><i class="fa-solid fa-print"></i></button></div>`).join('') || '<p style="color:var(--muted); font-size:.88rem;">Sin pagos registrados.</p>'}
      </div>
      <div class="mini-card"><h4><i class="fa-solid fa-chart-column"></i> Ingresos mensuales</h4><canvas id="payChart" height="160"></canvas></div>
    </div></div>`;
  drawPayChart();
  renderIncomeReport();
}
function renderIncomeReport() {
  const box = $('#incomeReportBox'); if (!box) return;
  const mode = $('#repPeriod')?.value || 'month', dt = $('#repDate')?.value || dISO(0);
  const key = mode === 'day' ? dt : dt.slice(0, 7);
  const list = DB.payments.filter(p => mode === 'day' ? p.date === key : p.date.startsWith(key));
  const sum = m => list.filter(p => !m || p.method === m).reduce((a, p) => a + p.amount, 0);
  box.innerHTML = `<div class="summary-row"><span>Total (${list.length} cobros)</span><b style="color:var(--success);">${money(sum())}</b></div>
    <div class="summary-row"><span>Efectivo</span><b>${money(sum('Efectivo'))}</b></div>
    <div class="summary-row"><span>Tarjeta</span><b>${money(sum('Tarjeta'))}</b></div>
    <div class="summary-row" style="border:none;"><span>Transferencia</span><b>${money(sum('Transferencia'))}</b></div>`;
}
function addPlanRow() {
  const sel = $('#planService'); const rec = getRecord(clinPatient);
  rec.plan.push({ service: sel.value, price: +sel.selectedOptions[0].dataset.p, discount: +$('#planDiscount').value || 0, paid: 0 });
  saveDB(); drawClin();
}
function removePlanRow(i) { getRecord(clinPatient).plan.splice(i, 1); saveDB(); drawClin(); }
function addPayment() {
  const amt = +$('#payAmount').value; if (!amt || amt <= 0) { toast('Ingresa un monto válido.', 'warn'); return; }
  const u = DB.users.find(x => x.id === clinPatient);
  DB.payments.unshift({ id: uid(), userId: clinPatient, patient: u.name, concept: $('#payConcept').value.trim() || 'Pago de tratamiento', amount: amt, method: $('#payMethod').value, date: dISO(0), ts: Date.now() });
  const rec = getRecord(clinPatient); const open = rec.plan.find(p => p.paid < p.price - p.discount); if (open) open.paid = Math.min(open.price - open.discount, open.paid + amt);
  saveDB(); log(`Pago registrado: ${money(amt)} (${u.name})`); drawClin(); toast('Pago registrado.', 'success');
}
function printReceipt(id) {
  const p = DB.payments.find(x => x.id === id); if (!p) return;
  const w = window.open('', '_blank');
  w.document.write(`<html><head><title>Recibo — Colmenares Dental Studio</title><style>body{font-family:Arial;padding:40px;color:#16323a;max-width:520px}h1{color:#0F8B8D}.box{border:2px dashed #0F8B8D;border-radius:12px;padding:24px}</style></head><body>
  <div class="box"><h1>Recibo de pago</h1><p>Colmenares Dental Studio · ${DB.settings.address} · Tel: ${DB.settings.phone}</p><hr>
  <p><b>Paciente:</b> ${esc(p.patient)}</p><p><b>Concepto:</b> ${esc(p.concept)}</p><p><b>Fecha:</b> ${fmtDate(p.date)}</p><p><b>Método:</b> ${esc(p.method)}</p>
  <h2 style="color:#0F8B8D;">Monto: ${money(p.amount)}</h2><p>¡Gracias por tu confianza!</p></div><script>window.print()<\/script></body></html>`);
  w.document.close();
}
let payChartInst = null;
function drawPayChart() {
  const cv = $('#payChart'); if (!cv || typeof Chart === 'undefined') return;
  const labels = [], data = [];
  for (let i = 5; i >= 0; i--) { const d = new Date(); d.setMonth(d.getMonth() - i); const key = d.toISOString().slice(0, 7); labels.push(d.toLocaleDateString('es-MX', { month: 'short' })); data.push(DB.payments.filter(p => p.date.startsWith(key)).reduce((a, p) => a + p.amount, 0)); }
  if (payChartInst) payChartInst.destroy();
  payChartInst = new Chart(cv, { type: 'bar', data: { labels, datasets: [{ label: 'Ingresos ($)', data, backgroundColor: '#0F8B8D', borderRadius: 8 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } } });
}
function drawInv(el) {
  const low = DB.inventory.filter(i => i.stock <= i.min);
  el.innerHTML = `${low.length ? `<div class="mini-card" style="border-left:5px solid var(--danger);"><b><i class="fa-solid fa-triangle-exclamation" style="color:var(--danger);"></i> Alerta de stock bajo:</b> ${low.map(i => esc(i.name)).join(', ')}</div>` : ''}
  <div class="mini-card"><h4><i class="fa-solid fa-boxes-stacked"></i> Inventario de materiales</h4>
  <div class="table-wrap" style="box-shadow:none;"><table class="tbl" style="min-width:0;"><thead><tr><th>Material</th><th>Stock</th><th>Mínimo</th><th>Unidad</th><th>Acciones</th></tr></thead><tbody>
  ${DB.inventory.map(i => `<tr class="${i.stock <= i.min ? 'low-stock-row' : ''}"><td><b>${esc(i.name)}</b>${i.stock <= i.min ? ' <span class="status-badge st-cancelada" style="margin-left:6px;">Bajo</span>' : ''}</td><td>${i.stock}</td><td>${i.min}</td><td>${esc(i.unit)}</td>
  <td><div class="tbl-actions"><button class="mini-btn" onclick="adjustStock('${i.id}',1)"><i class="fa-solid fa-plus"></i></button><button class="mini-btn" onclick="adjustStock('${i.id}',-1)"><i class="fa-solid fa-minus"></i></button><button class="mini-btn danger" onclick="deleteInv('${i.id}')"><i class="fa-solid fa-trash"></i></button></div></td></tr>`).join('')}
  </tbody></table></div>
  <div class="form-row" style="margin-top:16px;">
    <div class="field"><label>Material</label><input class="input" id="invName"></div>
    <div class="field"><label>Stock inicial</label><input class="input" type="number" id="invStock" value="0"></div>
    <div class="field"><label>Mínimo</label><input class="input" type="number" id="invMin" value="5"></div>
    <div class="field"><label>Unidad</label><input class="input" id="invUnit" placeholder="piezas"></div>
  </div>
  <button class="btn btn-primary btn-sm" onclick="addInv()"><i class="fa-solid fa-plus"></i> Agregar material</button></div>`;
}
function adjustStock(id, d) { const i = DB.inventory.find(x => x.id === id); i.stock = Math.max(0, i.stock + d); saveDB(); drawClin(); }
function deleteInv(id) { confirmAction('Eliminar material', '¿Eliminar del inventario?', () => { DB.inventory = DB.inventory.filter(i => i.id !== id); saveDB(); drawClin(); }); }
function addInv() { const n = $('#invName').value.trim(); if (!n) return; DB.inventory.push({ id: uid(), name: n, stock: +$('#invStock').value || 0, min: +$('#invMin').value || 5, unit: $('#invUnit').value.trim() || 'piezas' }); saveDB(); drawClin(); }
function drawAgenda(el) {
  el.innerHTML = `<div class="grid-3">${DB.doctors.map(d => {
    const today = DB.appointments.filter(a => a.doctorId === d.id && a.date === dISO(0) && a.status !== 'cancelada');
    return `<div class="mini-card"><div style="display:flex; gap:12px; align-items:center;"><img src="${esc(d.img)}" alt="${esc(d.name)}" style="width:56px;height:56px;border-radius:50%;object-fit:cover;"><div><b>${esc(d.name)}</b><br><small style="color:var(--muted);">${esc(d.spec)}</small></div></div>
    <p style="font-size:.85rem; color:var(--muted); margin:12px 0;">${esc(d.hours)}</p>
    <b style="font-size:.85rem;">Citas de hoy (${today.length}):</b>
    ${today.map(a => `<div class="summary-row"><span>${esc(a.time)} h · ${esc(a.service)}</span><span class="status-badge st-${a.status}">${a.status}</span></div>`).join('') || '<p style="color:var(--muted); font-size:.85rem;">Sin citas hoy.</p>'}</div>`;
  }).join('')}</div>`;
}
