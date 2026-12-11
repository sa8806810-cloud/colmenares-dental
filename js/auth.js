'use strict';

/* ---------- Autenticación ---------- */
function pwStrength(p) {
  let s = 0; if (p.length >= 8) s++; if (/[A-Z]/.test(p)) s++; if (/[0-9]/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++;
  return s; // 0-4
}
function pwMeter(bar, hint, p) {
  const s = pwStrength(p), colors = ['#e5484d', '#e5484d', '#e8a13a', '#7cb342', '#1f9d66'], labels = ['Muy débil', 'Débil', 'Regular', 'Buena', 'Fuerte'];
  bar.style.width = (s / 4 * 100) + '%'; bar.style.background = colors[s];
  if (hint) hint.textContent = p ? `Fortaleza: ${labels[s]}` : 'Mínimo 8 caracteres, con mayúscula, número y símbolo.';
}
$('#regPass').addEventListener('input', e => {
  pwMeter($('#regPwBar'), $('#regPwHint'), e.target.value);
  if (e.target.value) fieldValid(e.target, pwStrength(e.target.value) >= 3);
  if ($('#regPass2').value) fieldValid($('#regPass2'), e.target.value === $('#regPass2').value);
});
$('#regName').addEventListener('input', e => fieldValid(e.target, e.target.value.trim().length >= 3));
$('#regEmail').addEventListener('input', e => fieldValid(e.target, emailOk(e.target.value.trim())));
$('#regPhone').addEventListener('input', e => fieldValid(e.target, phoneOk(e.target.value)));
$('#regBirth').addEventListener('change', e => fieldValid(e.target, !!e.target.value));
$('#regPass2').addEventListener('input', e => fieldValid(e.target, e.target.value === $('#regPass').value && e.target.value.length > 0));
$('#loginEmail').addEventListener('blur', e => { if (e.target.value.trim()) fieldValid(e.target, emailOk(e.target.value.trim())); });
$('#cfgNewPass')?.addEventListener('input', e => pwMeter($('#cfgPwBar'), null, e.target.value));
function fieldValid(input, ok) { input.classList.toggle('err', !ok); input.closest('.field')?.classList.toggle('invalid', !ok); return ok; }
const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const phoneOk = v => (v || '').replace(/\D/g, '').length >= 10;

$('#btnLogin').addEventListener('click', () => openModal('loginModal'));
$('#btnLoginM').addEventListener('click', () => { $('#mobileMenu').classList.remove('open'); openModal('loginModal'); });
$('#btnRegister').addEventListener('click', () => openModal('registerModal'));
$('#btnRegisterM').addEventListener('click', () => { $('#mobileMenu').classList.remove('open'); openModal('registerModal'); });
$('#linkToRegister').addEventListener('click', e => { e.preventDefault(); closeModal('loginModal'); openModal('registerModal'); });
$('#linkToLogin').addEventListener('click', e => { e.preventDefault(); closeModal('registerModal'); openModal('loginModal'); });
$('#linkForgot').addEventListener('click', e => { e.preventDefault(); closeModal('loginModal'); openModal('forgotModal'); });

$('#loginForm').addEventListener('submit', e => {
  e.preventDefault();
  const email = $('#loginEmail').value.trim().toLowerCase(), pass = $('#loginPass').value;
  const err = $('#loginError'); err.style.display = 'none';
  if (!fieldValid($('#loginEmail'), emailOk(email))) return;
  if (!fieldValid($('#loginPass'), pass.length > 0)) return;
  const u = DB.users.find(x => x.email.toLowerCase() === email);
  if (u && u.lockedUntil > Date.now()) { err.textContent = `Cuenta bloqueada temporalmente. Intenta de nuevo en ${Math.ceil((u.lockedUntil - Date.now()) / 60000)} min.`; err.style.display = 'block'; return; }
  if (!u || u.pass !== pass) {
    if (u) { u.failed = (u.failed || 0) + 1; const max = DB.settings.security.maxAttempts;
      if (u.failed >= max) { u.lockedUntil = Date.now() + DB.settings.security.lockMinutes * 60000; u.failed = 0; err.textContent = `Demasiados intentos fallidos. Cuenta bloqueada por ${DB.settings.security.lockMinutes} minutos.`; }
      else err.textContent = `Correo o contraseña incorrectos. Intento ${u.failed} de ${max}.`;
    } else err.textContent = 'Correo o contraseña incorrectos.';
    saveDB(); err.style.display = 'block'; return;
  }
  if (u.suspended && u.suspendedUntil && u.suspendedUntil <= Date.now()) { u.suspended = false; u.suspendedUntil = 0; saveDB(); }
  if (u.suspended) {
    const untilTxt = u.suspendedUntil ? ` hasta el ${new Date(u.suspendedUntil).toLocaleDateString('es-MX')}` : '';
    err.textContent = `Tu cuenta está suspendida${untilTxt}. Contacta al consultorio.`; err.style.display = 'block'; return;
  }
  const remember = !!$('#loginRemember').checked;
  u.failed = 0; u.lastLogin = Date.now(); saveDB();
  closeModal('loginModal');
  if (u.role === 'admin' && DB.settings.security.twoFactor) {
    pending2FA = { user: u, remember, code: String(Math.floor(100000 + Math.random() * 900000)) };
    $('#twoFaCode').textContent = pending2FA.code; $('#twoFaInput').value = '';
    openModal('twoFaModal'); return;
  }
  completeLogin(u, remember);
});
let pending2FA = null;
$('#btnTwoFaOk').addEventListener('click', () => {
  if (!pending2FA) return;
  if ($('#twoFaInput').value.trim() === pending2FA.code) { const { user, remember } = pending2FA; pending2FA = null; closeModal('twoFaModal'); completeLogin(user, remember); }
  else toast('Código incorrecto. Inténtalo de nuevo.', 'error');
});
$('#btnTwoFaCancel').addEventListener('click', () => { pending2FA = null; closeModal('twoFaModal'); });

$('#registerForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#regName').value.trim(), email = $('#regEmail').value.trim().toLowerCase(),
    phone = $('#regPhone').value.trim(), birth = $('#regBirth').value,
    p1 = $('#regPass').value, p2 = $('#regPass2').value, ref = $('#regRef').value.trim().toUpperCase();
  const err = $('#regError'); err.style.display = 'none';
  let ok = true;
  ok = fieldValid($('#regName'), name.length >= 3) && ok;
  ok = fieldValid($('#regEmail'), emailOk(email)) && ok;
  ok = fieldValid($('#regPhone'), phoneOk(phone)) && ok;
  ok = fieldValid($('#regBirth'), !!birth) && ok;
  ok = fieldValid($('#regPass'), pwStrength(p1) >= 3) && ok;
  ok = fieldValid($('#regPass2'), p1 === p2 && p2.length > 0) && ok;
  if (!ok) return;
  if (!$('#regPrivacy').checked) { err.textContent = 'Debes aceptar el aviso de privacidad.'; err.style.display = 'block'; return; }
  if (DB.users.some(u => u.email.toLowerCase() === email)) { err.textContent = 'Ya existe una cuenta con ese correo.'; err.style.display = 'block'; return; }
  const u = mkUser({ name, email, pass: p1, phone, birth, referralCode: name.split(' ')[0].toUpperCase().replace(/[^A-Z]/g, '') + Math.floor(100 + Math.random() * 900) });
  if (ref) {
    const refUser = DB.users.find(x => x.referralCode === ref);
    if (refUser && refUser.id !== u.id) {
      refUser.referrals.push({ name, date: Date.now(), reward: DB.settings.referral.reward });
      u.coupons.push({ code: 'REFERIDO10', pct: 10, expires: dISO(60), used: false });
      notify(refUser.id, `¡Nuevo referido! ${name} se registró con tu código. Ganaste ${DB.settings.referral.reward}.`, 'fa-user-group');
    }
  }
  DB.users.push(u); saveDB(); log('Nuevo registro: ' + name);
  closeModal('registerModal'); toast('¡Cuenta creada! Bienvenido(a) a Colmenares Dental Studio.', 'success');
  completeLogin(u);
});

let forgotCode = null;
$('#forgotForm').addEventListener('submit', e => {
  e.preventDefault();
  const email = $('#forgotEmail').value.trim().toLowerCase();
  if (!DB.users.some(u => u.email.toLowerCase() === email)) { toast('No encontramos una cuenta con ese correo.', 'error'); return; }
  forgotCode = String(Math.floor(100000 + Math.random() * 900000));
  $('#forgotCode').textContent = forgotCode; $('#forgotStep2').style.display = 'block';
  toast('Código de verificación generado (simulado).', 'info');
});
$('#btnResetPass').addEventListener('click', () => {
  if ($('#forgotCodeInput').value.trim() !== forgotCode) { toast('Código incorrecto.', 'error'); return; }
  const np = $('#forgotNewPass').value;
  if (pwStrength(np) < 3) { toast('La contraseña debe ser más fuerte.', 'error'); return; }
  const u = DB.users.find(x => x.email.toLowerCase() === $('#forgotEmail').value.trim().toLowerCase());
  u.pass = np; saveDB(); closeModal('forgotModal'); toast('Contraseña actualizada. Ya puedes iniciar sesión.', 'success');
});

function completeLogin(u, remember = true) {
  setSession(u, remember); currentUser = u; updateNav(); renderNotifs();
  log(`Inicio de sesión: ${u.name} (${u.role})`);
  toast(`Bienvenido(a), <b>${esc(u.name.split(' ')[0])}</b>.`, 'success');
  if (u.role === 'admin') { showView('admin'); renderAdmin('dashboard'); }
  else if (u.role === 'moderador') { showView('mod'); renderMod('dashboard'); }
  else { showView('patient'); renderPatient(); checkPendingSurvey(); }
  checkReminders();
}
function checkPendingSurvey() {
  if (!currentUser || currentUser.role !== 'paciente') return;
  const pending = DB.appointments.find(a => a.userId === currentUser.id && a.status === 'completada' && !a.survey && !a.surveyDismissed);
  if (pending) setTimeout(() => { if (currentUser && !$('#surveyModal').classList.contains('open')) openSurvey(pending.id); }, 900);
}
function logout(expired) {
  clearSession(); currentUser = null; updateNav(); showView('public');
  if (!expired) toast('Sesión cerrada. ¡Hasta pronto!', 'info');
}
$('#menuLogout').addEventListener('click', e => { e.preventDefault(); logout(); });
function updateNav() {
  const u = currentUser;
  $('#navAuthArea').style.display = u ? 'none' : 'flex';
  $('#navUserArea').style.display = u ? 'block' : 'none';
  $('#notifWrap').style.display = u ? 'block' : 'none';
  if (u) {
    $('#userChipImg').src = avatarFor(u);
    $('#userChipName').textContent = u.name.split(' ')[0];
    $('#userChipRole').textContent = u.role === 'admin' ? 'Administrador' : u.role === 'moderador' ? 'Moderador' : 'Paciente';
    $('#menuPanel').style.display = u.role === 'paciente' ? 'none' : 'flex';
  }
}
$('#userChip').addEventListener('click', e => { e.stopPropagation(); $('#userMenu').classList.toggle('open'); });
document.addEventListener('click', e => { if (!e.target.closest('#navUserArea')) $('#userMenu').classList.remove('open'); if (!e.target.closest('#notifWrap')) $('#notifPanel').classList.remove('open'); });
$('#menuProfile').addEventListener('click', e => { e.preventDefault(); if (!currentUser) return; if (currentUser.role === 'paciente') { showView('patient'); renderPatient(); } else openPanel(); });
$('#menuAppointments').addEventListener('click', e => { e.preventDefault(); if (!currentUser) return; if (currentUser.role === 'paciente') { showView('patient'); renderPatient(); switchPTab('citas'); } else openPanel(); });
$('#menuSettings').addEventListener('click', e => { e.preventDefault(); if (!currentUser) return; if (currentUser.role === 'paciente') { showView('patient'); renderPatient(); switchPTab('configuracion'); } else openPanel(); });
$('#menuPanel').addEventListener('click', e => { e.preventDefault(); openPanel(); });
function openPanel() { if (!currentUser) return; if (currentUser.role === 'admin') { showView('admin'); renderAdmin('dashboard'); } else if (currentUser.role === 'moderador') { showView('mod'); renderMod('dashboard'); } }
$('#notifBtn').addEventListener('click', e => { e.stopPropagation(); renderNotifs(); $('#notifPanel').classList.toggle('open'); });
function renderNotifs() {
  if (!currentUser) return;
  const list = DB.notifications.filter(n => n.userId === currentUser.id).slice(0, 20);
  const unread = list.filter(n => !n.read).length;
  const badge = $('#notifCount'); badge.textContent = unread; badge.style.display = unread ? 'flex' : 'none';
  $('#notifPanel').innerHTML = `<div style="padding:10px 12px; font-weight:700; display:flex; justify-content:space-between; align-items:center;">Notificaciones <button class="mini-btn" id="notifAllRead" title="Marcar todas como leídas"><i class="fa-solid fa-check-double"></i></button></div>` +
    (list.length ? list.map(n => {
      const ap = n.apptId ? DB.appointments.find(x => x.id === n.apptId) : null;
      const canAct = ap && ['pendiente', 'confirmada'].includes(ap.status);
      const waTxt = ap ? `Hola, soy ${ap.name}. Confirmo mi cita de ${ap.service} el ${fmtDate(ap.date)} a las ${ap.time} h.` : 'Hola, quiero confirmar/reprogramar mi cita';
      return `<div class="notif-item" style="${n.read ? 'opacity:.6' : ''}"><span class="ni-ic"><i class="fa-solid ${esc(n.icon)}"></i></span><div style="flex:1;">${esc(n.text)}<small>${timeAgo(n.ts)}</small>${canAct ? `<div style="margin-top:6px; display:flex; gap:5px; flex-wrap:wrap;">${ap.status === 'pendiente' ? `<button class="btn btn-primary btn-sm" style="padding:4px 10px; font-size:.72rem;" onclick="patientConfirmAppt('${ap.id}','${n.id}')">Confirmar</button>` : ''}<button class="btn btn-ghost btn-sm" style="padding:4px 10px; font-size:.72rem;" onclick="$('#notifPanel').classList.remove('open'); rescheduleAppt('${ap.id}')">Reprogramar</button><a class="btn btn-sm" style="background:#25d366; color:#fff; padding:4px 10px; font-size:.72rem;" href="https://wa.me/${DB.settings.whatsapp}?text=${encodeURIComponent(waTxt)}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> WA</a></div>` : ''}</div></div>`;
    }).join('')
    : `<div class="empty" style="padding:24px;"><i class="fa-regular fa-bell"></i>No tienes notificaciones.</div>`);
  $('#notifAllRead')?.addEventListener('click', () => { DB.notifications.forEach(n => { if (n.userId === currentUser.id) n.read = true; }); saveDB(); renderNotifs(); });
}
function patientConfirmAppt(apptId, notifId) {
  const a = DB.appointments.find(x => x.id === apptId); if (!a) return;
  a.status = 'confirmada';
  const n = DB.notifications.find(x => x.id === notifId); if (n) n.read = true;
  saveDB(); renderNotifs();
  if (currentUser?.role === 'paciente') renderPatient(); else refreshApptViews();
  toast('¡Asistencia confirmada! Te esperamos.', 'success');
}
