'use strict';

/* ---------- Router de vistas ---------- */
function showView(v) {
  const maint = DB.settings.maintenance && (!currentUser || currentUser.role !== 'admin');
  $('#maintenanceView').style.display = maint ? 'block' : 'none';
  $('#publicView').style.display = v === 'public' && !maint ? '' : 'none';
  $('#patientView').style.display = v === 'patient' && !maint ? '' : 'none';
  $('#visitorView').style.display = v === 'visitor' ? '' : 'none';
  $('#modView').style.display = v === 'mod' && !maint ? '' : 'none';
  $('#adminView').style.display = v === 'admin' && !maint ? '' : 'none';
  $('#footer').style.display = (v === 'public' && !maint) ? '' : 'none';
  // Evita IDs duplicados entre paneles al alternar entre moderación y administración
  if (v === 'mod' && currentUser?.role === 'admin') $('#adminContent').innerHTML = '';
  if (v === 'admin') $('#modContent').innerHTML = '';
  window.scrollTo({ top: 0 });
}
$('#logoLink').addEventListener('click', e => { e.preventDefault(); showView('public'); setTimeout(() => $('#inicio').scrollIntoView({ behavior: 'smooth' }), 50); });
const mobileMenu = $('#mobileMenu'), hamburger = $('#hamburger');
function setMobileMenu(open) {
  mobileMenu.classList.toggle('open', open);
  mobileMenu.setAttribute('aria-hidden', String(!open));
  hamburger.setAttribute('aria-expanded', String(open));
  hamburger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
}
$$('#navLinks a, #mobileMenu a').forEach(a => a.addEventListener('click', e => {
  if (a.getAttribute('href')?.startsWith('#')) showView('public');
  setMobileMenu(false);
}));
hamburger.addEventListener('click', () => setMobileMenu(!mobileMenu.classList.contains('open')));
document.addEventListener('click', e => { if (!mobileMenu.contains(e.target) && !hamburger.contains(e.target)) setMobileMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMobileMenu(false); });
$('#btnBookNav').addEventListener('click', () => openAppt());
$('#btnBookNavM').addEventListener('click', () => { setMobileMenu(false); openAppt(); });
$('#btnHeroBook').addEventListener('click', () => openAppt());
window.addEventListener('scroll', () => {
  $('#navbar').classList.toggle('scrolled', scrollY > 30);
  $('#topFloat').classList.toggle('show', scrollY > 600);
  if ($('#publicView').style.display !== 'none') {
    const pos = scrollY + 130;
    let activeId = 'inicio';
    ['inicio', 'servicios', 'nosotros', 'galeria', 'testimonios', 'blog', 'contacto'].forEach(id => {
      const el = document.getElementById(id);
      if (el && el.style.display !== 'none' && el.offsetTop <= pos) activeId = id;
    });
    $$('#navLinks a').forEach(a => a.classList.toggle('active', a.dataset.nav === activeId));
  }
});
$('#topFloat').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

/* ---------- Accesibilidad ---------- */
let fontSize = DB.settings.fonts.size;
$('#a11yFontPlus').addEventListener('click', () => { fontSize = Math.min(22, fontSize + 1); document.documentElement.style.setProperty('--fs', fontSize + 'px'); });
$('#a11yFontMinus').addEventListener('click', () => { fontSize = Math.max(13, fontSize - 1); document.documentElement.style.setProperty('--fs', fontSize + 'px'); });
$('#a11yContrast').addEventListener('click', e => { document.body.classList.toggle('hc'); e.currentTarget.classList.toggle('active'); });
$('#a11yAnim').addEventListener('click', e => { document.body.classList.toggle('no-anim'); e.currentTarget.classList.toggle('active'); });
$('#a11yReset').addEventListener('click', () => {
  fontSize = DB.settings.fonts.size; document.documentElement.style.setProperty('--fs', fontSize + 'px');
  document.body.classList.remove('hc', 'no-anim');
  $('#a11yContrast').classList.remove('active'); $('#a11yAnim').classList.remove('active');
  if (DB.settings.animations === false) document.body.classList.add('no-anim');
  toast('Accesibilidad restablecida.', 'success');
});
setInterval(() => { const c = $('#a11yClock'); if (!c) return; try { c.textContent = new Date().toLocaleString('es-MX', { timeZone: DB.settings.timezone || 'America/Mexico_City', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { c.textContent = new Date().toLocaleString('es-MX', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } }, 1000);

/* ---------- Cookies, contacto, legales ---------- */
if (!localStorage.getItem('cds_cookies')) setTimeout(() => $('#cookieBanner').classList.add('show'), 2500);
$('#cookieAccept').addEventListener('click', () => { localStorage.setItem('cds_cookies', '1'); $('#cookieBanner').classList.remove('show'); });
$('#cookieReject').addEventListener('click', () => { localStorage.setItem('cds_cookies', '0'); $('#cookieBanner').classList.remove('show'); });
$('#contactForm').addEventListener('submit', e => {
  e.preventDefault();
  DB.messages.unshift({ id: uid(), name: $('#cfName').value.trim(), phone: $('#cfPhone').value.trim(), text: $('#cfMsg').value.trim(), read: false, archived: false, ts: Date.now() });
  saveDB(); e.target.reset(); toast('Mensaje enviado. Te responderemos muy pronto.', 'success');
});
function openLegal(kind) { $('#legalTitle').textContent = kind === 'privacy' ? 'Aviso de privacidad' : 'Términos y condiciones'; $('#legalBody').textContent = DB.settings.legal[kind]; openModal('legalModal'); }
$('#linkPrivacy').addEventListener('click', e => { e.preventDefault(); openLegal('privacy'); });
$('#linkTerms').addEventListener('click', e => { e.preventDefault(); openLegal('terms'); });
$('#cookiePrivacyLink').addEventListener('click', e => { e.preventDefault(); openLegal('privacy'); });
$('#regPrivacyLink').addEventListener('click', e => { e.preventDefault(); openLegal('privacy'); });
$('#yearNow').textContent = new Date().getFullYear();

/* ---------- Recordatorios 24 h antes ---------- */
function checkReminders() {
  if (!currentUser) return;
  const tomorrow = dISO(1);
  DB.appointments.filter(a => a.userId === currentUser.id && a.date === tomorrow && ['pendiente', 'confirmada'].includes(a.status)).forEach(a => {
    if (!DB.notifications.some(n => n.apptId === a.id && n.text.includes('Recordatorio'))) {
      notify(currentUser.id, `Recordatorio: tienes cita de ${a.service} mañana a las ${a.time}. Confirma o reprograma por WhatsApp.`, 'fa-calendar-clock', a.id);
    }
  });
}
setInterval(checkReminders, 5 * 60 * 1000);

/* ---------- Imágenes: compresión y recorte ---------- */
function compressImage(file, max = 960, q = .78) {
  const maxKB = DB?.settings?.profile?.maxImgKB || 500;
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      let quality = q, out = c.toDataURL('image/jpeg', quality);
      while ((out.length * 0.75) / 1024 > maxKB && quality > 0.32) {
        quality -= 0.1; out = c.toDataURL('image/jpeg', quality);
      }
      URL.revokeObjectURL(url); res(out);
    };
    img.onerror = rej; img.src = url;
  });
}
let filePurpose = null, fileCb = null;
function pickFile(purpose, cb) { filePurpose = purpose; fileCb = cb; $('#fileInput').value = ''; $('#fileInput').click(); }
function uploadToInput(inputId, max = 1000) {
  pickFile('custom', data => { const el = document.getElementById(inputId); if (el) el.value = data; toast('Imagen cargada y comprimida.', 'success'); });
}
$('#fileInput').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  if (f.size > 10 * 1024 * 1024) { toast('La imagen es demasiado grande (máx. 10 MB antes de comprimir).', 'error'); return; }
  try {
    const data = await compressImage(f, filePurpose === 'cover' ? 1280 : 900);
    if (filePurpose === 'avatar' || filePurpose === 'cover') startCrop(filePurpose, data);
    else if (fileCb) fileCb(data);
  } catch (err) { toast('No se pudo procesar la imagen.', 'error'); }
});
/* Recorte con arrastre, zoom y galería de predeterminadas */
let crop = { kind: null, scale: 1, base: 1, x: 0, y: 0, dragging: false, sx: 0, sy: 0 };
function startCrop(kind, dataUrl) {
  crop.kind = kind; crop.x = 0; crop.y = 0; crop.scale = 1;
  $('#cropZoom').value = 1;
  $('#cropTitle').textContent = kind === 'avatar' ? 'Cambiar foto de perfil' : 'Cambiar foto de portada';
  const box = $('#cropBox');
  box.classList.toggle('is-avatar', kind === 'avatar');
  box.classList.toggle('is-cover', kind === 'cover');
  $('#cropHint').textContent = kind === 'avatar'
    ? 'Arrastra y haz zoom para encuadrar tu foto dentro del círculo.'
    : 'Arrastra y haz zoom para encuadrar tu portada panorámica (16:9).';
  const list = kind === 'avatar'
    ? (DB.settings.profile.presetAvatars || DEFAULT_AVATARS)
    : (DB.settings.profile.presetCovers || DEFAULT_COVERS);
  const w = kind === 'avatar' ? '56px' : '92px';
  const br = kind === 'avatar' ? '50%' : '10px';
  $('#cropPresets').innerHTML = list.length ? `<p style="font-size:.82rem; color:var(--muted); margin:0 0 8px;">O elige una predeterminada del consultorio:</p><div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;">${list.map(p => `<img src="${esc(p)}" alt="Predeterminada" style="width:${w}; height:56px; object-fit:cover; border-radius:${br}; cursor:pointer; border:2px solid var(--border); transition:.15s;" onclick="applyPreset('${esc(p)}')">`).join('')}</div>` : '';
  const editorWrap = $('#cropEditorWrap');
  if (dataUrl) {
    editorWrap.style.display = 'block';
    const img = $('#cropImg');
    img.onload = () => layoutCrop();
    img.src = dataUrl;
    if (img.complete && img.naturalWidth) requestAnimationFrame(() => layoutCrop());
  } else {
    editorWrap.style.display = 'none';
  }
  openModal('cropModal');
}
$('#btnCropUpload').addEventListener('click', () => pickFile(crop.kind || 'avatar'));
function applyPreset(p) {
  if (!currentUser) return;
  if (crop.kind === 'avatar') currentUser.avatar = p; else currentUser.cover = p;
  saveDB(); closeModal('cropModal'); renderPatient(); updateNav(); toast('Imagen actualizada.', 'success');
}
function layoutCrop() {
  const box = $('#cropBox'), img = $('#cropImg');
  if (!img.naturalWidth || !box.clientWidth) return;
  const bw = box.clientWidth, bh = box.clientHeight;
  const base = Math.max(bw / img.naturalWidth, bh / img.naturalHeight);
  crop.base = base; crop.scale = base * (+$('#cropZoom').value);
  img.style.width = img.naturalWidth * crop.scale + 'px';
  img.style.height = img.naturalHeight * crop.scale + 'px';
  crop.x = (bw - img.naturalWidth * crop.scale) / 2; crop.y = (bh - img.naturalHeight * crop.scale) / 2;
  positionCrop();
}
function positionCrop() { const img = $('#cropImg'); img.style.left = crop.x + 'px'; img.style.top = crop.y + 'px'; }
$('#cropZoom').addEventListener('input', () => { if (!$('#cropImg').naturalWidth) return; const box = $('#cropBox'), img = $('#cropImg'); const cx = box.clientWidth / 2, cy = box.clientHeight / 2; const rx = (cx - crop.x) / (img.naturalWidth * crop.scale), ry = (cy - crop.y) / (img.naturalHeight * crop.scale); crop.scale = crop.base * (+$('#cropZoom').value); img.style.width = img.naturalWidth * crop.scale + 'px'; img.style.height = img.naturalHeight * crop.scale + 'px'; crop.x = cx - rx * img.naturalWidth * crop.scale; crop.y = cy - ry * img.naturalHeight * crop.scale; positionCrop(); });
$('#cropBox').addEventListener('pointerdown', e => { crop.dragging = true; crop.sx = e.clientX - crop.x; crop.sy = e.clientY - crop.y; $('#cropBox').setPointerCapture(e.pointerId); });
$('#cropBox').addEventListener('pointermove', e => { if (!crop.dragging) return; crop.x = e.clientX - crop.sx; crop.y = e.clientY - crop.sy; positionCrop(); });
$('#cropBox').addEventListener('pointerup', () => crop.dragging = false);
$('#btnCropSave').addEventListener('click', () => {
  if (!currentUser) return;
  const box = $('#cropBox'), img = $('#cropImg');
  if (!img.naturalWidth) return;
  const c = document.createElement('canvas');
  c.width = crop.kind === 'cover' ? 1200 : 500;
  c.height = crop.kind === 'cover' ? 675 : 500;
  const sx = -crop.x / crop.scale, sy = -crop.y / crop.scale, sw = box.clientWidth / crop.scale, sh = box.clientHeight / crop.scale;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
  const out = c.toDataURL('image/jpeg', .78);
  if (crop.kind === 'avatar') currentUser.avatar = out; else currentUser.cover = out;
  saveDB(); closeModal('cropModal'); renderPatient(); updateNav(); toast('Imagen recortada y guardada.', 'success');
});

/* ---------- Perfil del paciente ---------- */
function handleOf(u) { return '@' + (u.name || 'paciente').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ''); }
function profileProgress(u) {
  const fields = [u.name, u.profile.lastName, u.birth, u.phone, u.email, u.profile.city, u.profile.job, u.profile.bio, u.profile.gender, u.emergency.name, u.medical.allergies, u.avatar];
  return Math.round(fields.filter(Boolean).length / fields.length * 100);
}
function computeBadges(u) {
  const done = DB.appointments.filter(a => a.userId === u.id && a.status === 'completada').length;
  const hasReview = DB.reviews.some(r => r.userId === u.id && r.status === 'aprobada');
  const b = [{ icon: 'fa-seedling', label: 'Primer paciente' }];
  if (done >= 3) b.push({ icon: 'fa-crown', label: 'Paciente frecuente' });
  if (done >= 1) b.push({ icon: 'fa-face-smile', label: 'Sonrisa perfecta' });
  if (hasReview) b.push({ icon: 'fa-star', label: 'Reseña publicada' });
  if ((u.referrals || []).length >= 1) b.push({ icon: 'fa-user-group', label: 'Referidor' });
  if (profileProgress(u) >= 90) b.push({ icon: 'fa-circle-check', label: 'Perfil completo' });
  (DB.settings.profile.customBadges || []).forEach(cb => {
    if (!cb.minAppts || done >= +cb.minAppts) b.push({ icon: cb.icon || 'fa-award', label: cb.label });
  });
  return b;
}
function renderPatient() {
  const u = currentUser; if (!u || u.role !== 'paciente') return;
  const pf = DB.settings.profile || {};
  $('#pCover').src = u.cover || (pf.presetCovers && pf.presetCovers[0]) || DEFAULT_COVERS[0];
  $('#pAvatar').src = avatarFor(u);
  $('#composerAvatar').src = avatarFor(u);
  $('#pName').textContent = u.name;
  $('#pHandle').textContent = handleOf(u);
  $('#pBio').textContent = u.bio || u.profile.bio || '¡Hola! Cuidando mi sonrisa en Colmenares Dental Studio.';
  $('#pSince').textContent = 'Paciente desde ' + new Date(u.createdAt).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
  $('#pBadges').innerHTML = computeBadges(u).map(b => `<span class="badge-item"><i class="fa-solid ${esc(b.icon)}"></i> ${esc(b.label)}</span>`).join('');
  // Aplicar interruptores de perfil configurados por el administrador
  $('.composer').style.display = (pf.wall !== false && pf.posts !== false) ? '' : 'none';
  $('#feedList').style.display = pf.wall !== false ? '' : 'none';
  $('#clinicWall').closest('.mini-card').style.display = pf.wall !== false ? '' : 'none';
  $('#photosPreview').closest('.mini-card').style.display = pf.photos !== false ? '' : 'none';
  const photoTabBtn = $('#pTabs [data-tab="fotos"]'); if (photoTabBtn) photoTabBtn.style.display = pf.photos !== false ? '' : 'none';
  $('#btnVisitorView').style.display = pf.publicProfiles !== false ? '' : 'none';
  $('#myReferralCode')?.closest('.mini-card') && ($('#myReferralCode').closest('.mini-card').style.display = DB.settings.modules.referidos !== false ? '' : 'none');
  renderIntro(u); renderPhotosPreview(u); renderNextAppt(u); renderFeed(u); renderClinicWall(); renderMyCoupons(u);
  renderInfo(u); renderPhotos(u); renderCitas(u); renderTimeline(u); renderMyReviews(u); renderConfig(u);
}
function switchPTab(name) {
  $$('#pTabs .tab-btn').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  $$('.tab-panel').forEach(p => p.classList.toggle('on', p.id === 'tab-' + name));
}
$$('#pTabs .tab-btn').forEach(b => b.addEventListener('click', () => switchPTab(b.dataset.tab)));
$('#btnEditProfile').addEventListener('click', () => {
  const u = currentUser; $('#epName').value = u.name; $('#epBio').value = u.bio || u.profile.bio; $('#epCity').value = u.profile.city; $('#epJob').value = u.profile.job; openModal('editProfileModal');
});
$('#btnSaveProfile').addEventListener('click', () => {
  const u = currentUser; u.name = $('#epName').value.trim() || u.name; u.bio = $('#epBio').value.trim(); u.profile.bio = u.bio; u.profile.city = $('#epCity').value.trim(); u.profile.job = $('#epJob').value.trim();
  saveDB(); closeModal('editProfileModal'); renderPatient(); updateNav(); toast('Perfil actualizado.', 'success');
});
$('#btnBookProfile').addEventListener('click', () => openAppt());
$('#btnNewAppt').addEventListener('click', () => openAppt());
$('#btnChangeAvatar').addEventListener('click', () => startCrop('avatar', ''));
$('#btnChangeCover').addEventListener('click', () => startCrop('cover', ''));

/* --- Tarjetas laterales --- */
function renderIntro(u) {
  const rows = [];
  const add = (icon, label, val, priv) => { if (val) rows.push(`<div class="info-line"><i class="fa-solid ${icon}"></i><div style="flex:1;">${esc(val)}<span>${label}</span></div>${priv ? `<i class="fa-solid ${priv === 'publica' ? 'fa-globe' : 'fa-lock'}" style="color:var(--muted); font-size:.75rem;" title="${priv === 'publica' ? 'Público' : 'Solo yo'}"></i>` : ''}</div>`); };
  add('fa-quote-left', 'Biografía', u.bio || u.profile.bio, u.privacy.bio);
  add('fa-location-dot', 'Ciudad', u.profile.city, u.privacy.city);
  add('fa-briefcase', 'Ocupación', u.profile.job, u.privacy.job);
  add('fa-cake-candles', 'Cumpleaños', u.birth ? fmtDate(u.birth) : '', u.privacy.birth);
  add('fa-heart', 'Intereses', u.profile.interests, u.privacy.interests);
  $('#introCard').innerHTML = rows.join('') || '<p style="color:var(--muted); font-size:.88rem;">Aún no agregaste información. Edita tu perfil para presentarte.</p>';
}
function renderPhotosPreview(u) {
  const list = DB.photos.filter(p => p.userId === u.id).slice(0, 6);
  $('#photosPreview').innerHTML = list.length ? list.map(p => `<img src="${esc(p.img)}" alt="${esc(p.desc || 'Foto')}" style="height:74px; width:100%; object-fit:cover; border-radius:9px; cursor:pointer;" onclick="openPhotoById('${p.id}')">`).join('') : '<p style="color:var(--muted); font-size:.85rem; grid-column:1/-1;">Sin fotos aún.</p>';
}
let _nextApptTimer = null;
function renderNextAppt(u) {
  clearInterval(_nextApptTimer);
  const next = DB.appointments.filter(a => a.userId === u.id && a.date >= dISO(0) && ['pendiente', 'confirmada'].includes(a.status)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  if (!next) { $('#nextApptCard').innerHTML = '<p style="color:var(--muted); font-size:.88rem;">No tienes citas próximas.</p><button class="btn btn-accent btn-sm btn-block" onclick="openAppt()"><i class="fa-solid fa-calendar-plus"></i> Agendar</button>'; return; }
  const target = new Date(`${next.date}T${(next.time || '09:00').slice(0, 5)}:00`);
  const paint = () => {
    const el = $('#nextApptCountdown'); if (!el) return;
    const ms = target - Date.now();
    if (ms <= 0) { el.innerHTML = '<b>¡Tu cita es hoy!</b>'; return; }
    const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), m = Math.floor((ms % 36e5) / 6e4);
    el.innerHTML = `Faltan <b>${d}d ${h}h ${m}m</b>`;
  };
  $('#nextApptCard').innerHTML = `<b>${esc(next.service)}</b><br><small style="color:var(--muted);">${fmtDate(next.date)} · ${esc(next.time)} h · ${esc(next.doctor)}</small><br><span class="status-badge st-${next.status}" style="margin-top:8px;">${next.status}</span><p id="nextApptCountdown" style="font-size:.85rem; color:var(--primary); margin:10px 0 0;"></p>`;
  paint();
  _nextApptTimer = setInterval(paint, 60000);
}
function renderMyCoupons(u) {
  const list = (u.coupons || []).filter(c => !c.used && c.expires >= dISO(0));
  $('#myCoupons').innerHTML = list.length ? list.map(c => `<div class="coupon-code" style="margin-bottom:8px;"><span style="flex:1;">${esc(c.code)} · −${c.pct}%</span><button class="mini-btn" onclick="copyCode('${esc(c.code)}')"><i class="fa-solid fa-copy"></i></button></div>`).join('') : '<p style="color:var(--muted); font-size:.85rem;">No tienes cupones activos. ¡Regístrate con un código de referido para ganar uno!</p>';
}

/* --- Muro / publicaciones --- */
let composerImgData = '';
$('#btnComposerPhoto').addEventListener('click', () => pickFile('photo', data => { composerImgData = data; $('#composerImg').src = data; $('#composerImgPreview').style.display = 'block'; }));
$('#btnComposerEmoji').addEventListener('click', () => { const em = ['😁', '😄', '🦷', '✨', '😊', '🤩', '💪', '❤️']; $('#composerText').value += ' ' + em[Math.floor(Math.random() * em.length)]; $('#composerText').focus(); });
$('#btnPost').addEventListener('click', () => {
  const u = currentUser; const text = $('#composerText').value.trim();
  if (!text && !composerImgData) { toast('Escribe algo o adjunta una foto.', 'warn'); return; }
  if (containsBanned(text)) { toast('Tu publicación contiene palabras no permitidas.', 'error'); return; }
  const status = DB.settings.moderationRequired ? 'pendiente' : 'aprobada';
  DB.posts.unshift({ id: uid(), userId: u.id, name: u.name, avatar: avatarFor(u), text, img: composerImgData, privacy: $('#composerPrivacy').value, status, likes: [], ts: Date.now(), clinic: false });
  saveDB(); $('#composerText').value = ''; composerImgData = ''; $('#composerImgPreview').style.display = 'none';
  renderFeed(u); toast(status === 'pendiente' ? 'Publicación enviada. Será visible tras la revisión del moderador.' : '¡Publicación creada!', 'success');
});
function visiblePosts(u) {
  return DB.posts.filter(p => {
    if (p.clinic) return p.status === 'aprobada';
    if (p.userId === u.id) return true;
    return p.status === 'aprobada' && p.privacy === 'publica' && DB.settings.profile.publicProfiles;
  }).sort((a, b) => b.ts - a.ts);
}
function renderFeed(u) {
  const list = visiblePosts(u);
  $('#feedList').innerHTML = list.length ? list.map(p => postHTML(p, u)).join('') : `<div class="empty"><i class="fa-solid fa-newspaper"></i><b>Tu muro está vacío</b><br>Publica tu primera actualización y comparte cómo va tu sonrisa.</div>`;
  bindPostActions(u);
}
function postHTML(p, u) {
  const liked = (p.likes || []).includes(u.id);
  const comments = DB.comments.filter(c => c.postId === p.id && (c.status === 'aprobada' || c.userId === u.id));
  const own = p.userId === u.id;
  return `<article class="post-card" data-post="${p.id}">
    <div class="post-head"><img src="${esc(p.avatar || avatarFor({ name: p.name }))}" alt="${esc(p.name)}" ${!p.clinic ? `style="cursor:pointer;" onclick="openPublicProfile('${esc(p.userId)}')"` : ''}>
      <div style="flex:1;"><span class="ph-name ${!p.clinic ? 'clickable-user' : ''}" ${!p.clinic ? `onclick="openPublicProfile('${esc(p.userId)}')"` : ''}>${esc(p.name)}</span> ${p.clinic ? '<span class="chip" style="font-size:.62rem;">Consultorio</span>' : ''}<br><span class="ph-time">${timeAgo(p.ts)} · ${p.privacy === 'publica' ? '🌐 Público' : '🔒 Solo yo'}</span></div>
      ${p.status === 'pendiente' ? '<span class="status-badge st-pendiente">En revisión</span>' : ''}
      ${own ? `<button class="mini-btn" onclick="editPost('${p.id}')" title="Editar"><i class="fa-solid fa-pen"></i></button><button class="mini-btn danger" onclick="deletePost('${p.id}')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>` : (DB.settings.profile.comments ? `<button class="mini-btn" onclick="openReport('publicacion','${p.id}')" title="Reportar"><i class="fa-solid fa-flag"></i></button>` : '')}
    </div>
    <p style="margin:0;">${esc(p.text)}</p>
    ${p.img ? `<img class="post-img" src="${esc(p.img)}" alt="Foto de la publicación" style="cursor:pointer;" onclick="openLightbox(this.src,'')">` : ''}
    <div class="post-actions">
      <button class="${liked ? 'liked' : ''}" onclick="toggleLike('${p.id}')"><i class="fa-${liked ? 'solid' : 'regular'} fa-heart"></i> ${(p.likes || []).length} Me gusta</button>
      <button onclick="focusComment('${p.id}')"><i class="fa-regular fa-comment"></i> ${comments.length} Comentarios</button>
    </div>
    <div>${comments.map(c => `<div class="comment"><img src="${esc(c.avatar || avatarFor({ name: c.name }))}" alt="${esc(c.name)}"><div style="flex:1;"><b>${esc(c.name)}</b> ${c.status === 'pendiente' ? '<span class="status-badge st-pendiente">En revisión</span>' : ''}<br>${esc(c.text)}<br><small style="color:var(--muted);">${timeAgo(c.ts)}</small></div>${c.userId === u.id ? `<button class="mini-btn danger" onclick="deleteComment('${c.id}')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>` : ''}</div>`).join('')}</div>
    ${DB.settings.profile.comments ? `<div class="comment-box"><input id="ci-${p.id}" placeholder="Escribe un comentario..." maxlength="300"><button class="btn btn-primary btn-sm" onclick="addComment('${p.id}')"><i class="fa-solid fa-paper-plane"></i></button></div>` : ''}
  </article>`;
}
function bindPostActions(u) { /* acciones vía onclick global */ }
function toggleLike(id) {
  const p = DB.posts.find(x => x.id === id); if (!p) return;
  p.likes = p.likes || []; const i = p.likes.indexOf(currentUser.id);
  i >= 0 ? p.likes.splice(i, 1) : p.likes.push(currentUser.id);
  saveDB(); renderFeed(currentUser);
}
function focusComment(id) { $('#ci-' + id)?.focus(); }
function addComment(postId) {
  const inp = $('#ci-' + postId); const text = inp.value.trim(); if (!text) return;
  if (containsBanned(text)) { toast('Tu comentario contiene palabras no permitidas.', 'error'); return; }
  const status = DB.settings.moderationRequired ? 'pendiente' : 'aprobada';
  DB.comments.unshift({ id: uid(), postId, userId: currentUser.id, name: currentUser.name, avatar: avatarFor(currentUser), text, status, ts: Date.now() });
  saveDB(); renderFeed(currentUser); toast(status === 'pendiente' ? 'Comentario enviado a revisión.' : 'Comentario publicado.', 'success');
}
function deleteComment(id) { confirmAction('Eliminar comentario', '¿Seguro que quieres eliminar este comentario?', () => { DB.comments = DB.comments.filter(c => c.id !== id); saveDB(); renderFeed(currentUser); }); }
function editPost(id) {
  const p = DB.posts.find(x => x.id === id); if (!p) return;
  openEditorModal('Editar publicación', `
    <div class="field"><label for="ed_post_txt">Texto</label><textarea class="textarea" id="ed_post_txt" rows="4" maxlength="600">${esc(p.text)}</textarea></div>
    <div class="field"><label for="ed_post_priv">Privacidad</label><select class="select" id="ed_post_priv"><option value="publica" ${p.privacy === 'publica' ? 'selected' : ''}>🌐 Público</option><option value="privada" ${p.privacy === 'privada' ? 'selected' : ''}>🔒 Solo yo</option></select></div>`, () => {
    const t = $('#ed_post_txt').value.trim();
    if (!t && !p.img) { toast('Escribe algo o conserva una foto.', 'warn'); return false; }
    if (containsBanned(t)) { toast('Contiene palabras no permitidas.', 'error'); return false; }
    p.text = t; p.privacy = $('#ed_post_priv').value; saveDB(); renderFeed(currentUser); toast('Publicación actualizada.', 'success');
  });
}
function deletePost(id) { confirmAction('Eliminar publicación', 'Esta acción no se puede deshacer.', () => { DB.posts = DB.posts.filter(p => p.id !== id); DB.comments = DB.comments.filter(c => c.postId !== id); saveDB(); renderFeed(currentUser); toast('Publicación eliminada.', 'success'); }); }
let reportTarget = null;
function openReport(type, id) { reportTarget = { type, id }; openModal('reportModal'); }
$('#btnSendReport').addEventListener('click', () => {
  if (!reportTarget) return;
  DB.reports.unshift({ id: uid(), fromId: currentUser.id, fromName: currentUser.name, targetType: reportTarget.type, targetId: reportTarget.id, reason: $('#reportReason').value, status: 'pendiente', ts: Date.now() });
  saveDB(); closeModal('reportModal'); toast('Reporte enviado. Nuestro equipo lo revisará.', 'success');
});
function renderClinicWall() {
  const list = DB.posts.filter(p => p.clinic && p.status === 'aprobada').slice(0, 4);
  $('#clinicWall').innerHTML = list.length ? list.map(p => `<div style="border-bottom:1px solid var(--border); padding:10px 0;"><b style="font-size:.88rem;">${esc(p.name)}</b><p style="font-size:.85rem; color:var(--muted); margin:4px 0;">${esc(p.text)}</p><small style="color:var(--muted);">${timeAgo(p.ts)}</small></div>`).join('') : '<p style="color:var(--muted); font-size:.85rem;">Sin avisos por el momento.</p>';
}

/* --- Información (ficha) --- */
const INFO_SECTIONS = [
  { id: 'basic', title: 'Datos básicos', icon: 'fa-id-card', fields: [
    { k: 'name', label: 'Nombre', get: u => u.name, set: (u, v) => u.name = v },
    { k: 'lastName', label: 'Apellidos', get: u => u.profile.lastName, set: (u, v) => u.profile.lastName = v },
    { k: 'nickname', label: 'Apodo', get: u => u.profile.nickname, set: (u, v) => u.profile.nickname = v },
    { k: 'birth', label: 'Fecha de nacimiento', type: 'date', get: u => u.birth, set: (u, v) => u.birth = v, priv: 'birth' },
    { k: 'gender', label: 'Género', type: 'select', opts: ['Femenino', 'Masculino', 'Otro', 'Prefiero no decir'], get: u => u.profile.gender, set: (u, v) => u.profile.gender = v, priv: 'gender' },
    { k: 'phone', label: 'Teléfono', get: u => u.phone, set: (u, v) => u.phone = v, priv: 'phone' },
    { k: 'email', label: 'Correo', get: u => u.email, set: (u, v) => u.email = v, priv: 'email' },
    { k: 'city', label: 'Ciudad', get: u => u.profile.city, set: (u, v) => u.profile.city = v, priv: 'city' },
    { k: 'colony', label: 'Colonia', get: u => u.profile.colony, set: (u, v) => u.profile.colony = v },
    { k: 'job', label: 'Ocupación', get: u => u.profile.job, set: (u, v) => u.profile.job = v, priv: 'job' },
    { k: 'language', label: 'Idioma', get: u => u.profile.language, set: (u, v) => u.profile.language = v },
    { k: 'bio', label: 'Biografía', get: u => u.profile.bio, set: (u, v) => u.profile.bio = v, priv: 'bio' }
  ]},
  { id: 'emergency', title: 'Contacto de emergencia', icon: 'fa-truck-medical', fields: [
    { k: 'emName', label: 'Nombre', get: u => u.emergency.name, set: (u, v) => u.emergency.name = v },
    { k: 'emRel', label: 'Parentesco', get: u => u.emergency.relation, set: (u, v) => u.emergency.relation = v },
    { k: 'emPhone', label: 'Teléfono', get: u => u.emergency.phone, set: (u, v) => u.emergency.phone = v }
  ]},
  { id: 'medical', title: 'Ficha dental (privada)', icon: 'fa-file-medical', note: '🔒 Solo tú, el moderador y el administrador pueden ver esta información.', fields: [
    { k: 'allergies', label: 'Alergias', get: u => u.medical.allergies, set: (u, v) => u.medical.allergies = v },
    { k: 'meds', label: 'Medicamentos actuales', get: u => u.medical.meds, set: (u, v) => u.medical.meds = v },
    { k: 'diseases', label: 'Enfermedades (diabetes, hipertensión, etc.)', get: u => u.medical.diseases, set: (u, v) => u.medical.diseases = v },
    { k: 'pregnant', label: '¿Embarazo?', type: 'select', opts: ['no', 'sí'], get: u => u.medical.pregnant, set: (u, v) => u.medical.pregnant = v },
    { k: 'reason', label: 'Motivo de consulta', get: u => u.medical.reason, set: (u, v) => u.medical.reason = v },
    { k: 'notes', label: 'Notas', get: u => u.medical.notes, set: (u, v) => u.medical.notes = v }
  ]}
];
function getInfoSections() {
  const extras = (DB.settings.profile.extraMedicalFields || []).map(label => {
    const key = 'extra_' + label.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    return { k: key, label, get: u => (u.medical.extra && u.medical.extra[key]) || '', set: (u, v) => { u.medical.extra = u.medical.extra || {}; u.medical.extra[key] = v; } };
  });
  return INFO_SECTIONS.map(s => s.id === 'medical' ? { ...s, fields: [...s.fields, ...extras] } : s);
}
function renderInfo(u) {
  const pct = profileProgress(u);
  $('#profilePct').textContent = pct + '%'; $('#profileBar').style.width = pct + '%';
  $('#infoSections').innerHTML = getInfoSections().map(sec => `
    <div class="mini-card" data-sec="${sec.id}">
      <h4><i class="fa-solid ${sec.icon}"></i> ${sec.title} <button class="mini-btn" style="margin-left:auto;" onclick="editSection('${sec.id}')" title="Editar"><i class="fa-solid fa-pen"></i></button></h4>
      ${sec.note ? `<p style="font-size:.8rem; color:var(--muted);">${sec.note}</p>` : ''}
      <div class="sec-body">${sec.fields.map(f => {
        const val = f.get(u);
        const privBtn = f.priv ? `<button class="mini-btn" onclick="togglePrivacy('${f.priv}')" title="Privacidad: ${u.privacy[f.priv] === 'publica' ? 'Público' : 'Solo yo'}"><i class="fa-solid ${u.privacy[f.priv] === 'publica' ? 'fa-globe' : 'fa-lock'}"></i></button>` : '';
        return `<div class="info-line" data-field="${f.k}"><i class="fa-solid fa-circle-dot" style="font-size:.5rem;"></i><div style="flex:1;"><span style="color:var(--muted); font-size:.78rem; display:block;">${f.label}</span><b>${esc(val || '—')}</b></div>${privBtn}</div>`;
      }).join('')}</div>
      <div class="sec-edit" style="display:none;">
        ${sec.fields.map(f => `<div class="field"><label>${f.label}</label>${f.type === 'select' ? `<select class="select" data-k="${f.k}">${f.opts.map(o => `<option ${f.get(u) === o ? 'selected' : ''}>${o}</option>`).join('')}</select>` : `<input class="input" data-k="${f.k}" type="${f.type || 'text'}" value="${esc(f.get(u) || '')}">`}</div>`).join('')}
        <div style="display:flex; gap:9px;"><button class="btn btn-primary btn-sm" onclick="saveSection('${sec.id}')"><i class="fa-solid fa-floppy-disk"></i> Guardar</button><button class="btn btn-ghost btn-sm" onclick="cancelEdit('${sec.id}')">Cancelar</button></div>
      </div>
    </div>`).join('');
}
function editSection(id) { const c = $(`[data-sec="${id}"]`); c.querySelector('.sec-body').style.display = 'none'; c.querySelector('.sec-edit').style.display = 'block'; }
function cancelEdit(id) { renderInfo(currentUser); }
function saveSection(id) {
  const sec = getInfoSections().find(s => s.id === id); const c = $(`[data-sec="${id}"]`);
  c.querySelectorAll('[data-k]').forEach(inp => { const f = sec.fields.find(x => x.k === inp.dataset.k); if (f) f.set(currentUser, inp.value.trim()); });
  saveDB(); renderPatient(); updateNav(); toast('Información guardada.', 'success');
}
function togglePrivacy(k) { const u = currentUser; u.privacy[k] = u.privacy[k] === 'publica' ? 'privada' : 'publica'; saveDB(); renderInfo(u); renderIntro(u); toast(`Privacidad: ${u.privacy[k] === 'publica' ? 'Público' : 'Solo yo'}.`, 'info'); }

/* --- Fotos --- */
let currentAlbum = 'sonrisa';
$$('#albumTabs button').forEach(b => b.addEventListener('click', () => { $$('#albumTabs button').forEach(x => x.classList.remove('on')); b.classList.add('on'); currentAlbum = b.dataset.album; renderPhotos(currentUser); }));
$('#btnUploadPhoto').addEventListener('click', () => pickFile('photo', data => {
  DB.photos.unshift({ id: uid(), userId: currentUser.id, album: currentAlbum, img: data, desc: '', privacy: 'privada', ts: Date.now() });
  saveDB(); renderPhotos(currentUser); renderPhotosPreview(currentUser); toast('Foto subida.', 'success');
}));
function renderPhotos(u) {
  const list = currentAlbum === 'consultorio'
    ? DB.photos.filter(p => p.album === 'consultorio' && (!p.userId || p.userId === u.id))
    : DB.photos.filter(p => p.userId === u.id && p.album === currentAlbum);
  $('#btnUploadPhoto').style.display = currentAlbum === 'consultorio' ? 'none' : '';
  const cmp = $('#smileCompareWrap');
  if (cmp) {
    if (currentAlbum === 'sonrisa' && list.length >= 2) {
      const b0 = list[list.length - 1], a0 = list[0];
      const opts = (selId) => list.map((p, idx) => `<option value="${p.id}" ${p.id === selId ? 'selected' : ''}>${esc(p.desc || 'Foto #' + (idx + 1))}</option>`).join('');
      cmp.innerHTML = `<div class="mini-card" style="margin-bottom:20px;">
        <h4><i class="fa-solid fa-sliders"></i> Mi comparador personal (Antes y Después)</h4>
        <div class="form-row" style="margin-bottom:10px;">
          <div class="field" style="margin-bottom:0;"><label>Antes</label><select class="select" id="myBaBeforeSel" onchange="updatePersonalBA()">${opts(b0.id)}</select></div>
          <div class="field" style="margin-bottom:0;"><label>Después</label><select class="select" id="myBaAfterSel" onchange="updatePersonalBA()">${opts(a0.id)}</select></div>
        </div>
        <div class="ba-wrap" style="max-height:360px;">
          <img id="myBaBeforeImg" src="${esc(b0.img)}" alt="Antes">
          <img id="myBaAfterImg" class="ba-after" src="${esc(a0.img)}" alt="Después">
          <span class="ba-tag" style="left:14px;">ANTES</span><span class="ba-tag" style="right:14px;">DESPUÉS</span>
          <div class="ba-line" id="myBaLine"></div><div class="ba-handle" id="myBaHandle"><i class="fa-solid fa-left-right"></i></div>
          <input type="range" class="ba-range" min="0" max="100" value="50" aria-label="Comparar mi antes y después" oninput="slidePersonalBA(this.value)">
        </div>
      </div>`;
    } else if (currentAlbum === 'sonrisa') {
      cmp.innerHTML = `<div class="mini-card" style="margin-bottom:16px; font-size:.86rem; color:var(--muted);"><i class="fa-solid fa-circle-info" style="color:var(--primary);"></i> Sube al menos <b>2 fotos</b> en tu álbum “Mi sonrisa” para activar el comparador interactivo antes/después personal.</div>`;
    } else {
      cmp.innerHTML = '';
    }
  }
  $('#photosGrid').innerHTML = list.length ? list.map(p => `
    <figure onclick="openPhotoById('${p.id}')">
      <img src="${esc(p.img)}" alt="${esc(p.desc || 'Foto')}" loading="lazy">
      <figcaption>${esc(p.desc || 'Sin descripción')} · ${p.privacy === 'publica' ? '🌐' : '🔒'}</figcaption>
      ${currentAlbum !== 'consultorio' ? `<div style="position:absolute; top:8px; right:8px; display:flex; gap:6px;">
        <button class="mini-btn" title="Privacidad" onclick="event.stopPropagation(); togglePhotoPrivacy('${p.id}')"><i class="fa-solid ${p.privacy === 'publica' ? 'fa-globe' : 'fa-lock'}"></i></button>
        <button class="mini-btn" title="Descripción" onclick="event.stopPropagation(); editPhotoDesc('${p.id}')"><i class="fa-solid fa-pen"></i></button>
        <button class="mini-btn danger" title="Eliminar" onclick="event.stopPropagation(); deletePhoto('${p.id}')"><i class="fa-solid fa-trash"></i></button></div>` : ''}
    </figure>`).join('')
    : `<div class="empty" style="grid-column:1/-1;"><i class="fa-solid fa-images"></i>No hay fotos en este álbum todavía.</div>`;
}
function updatePersonalBA() {
  const b = DB.photos.find(x => x.id === $('#myBaBeforeSel')?.value);
  const a = DB.photos.find(x => x.id === $('#myBaAfterSel')?.value);
  if (b && $('#myBaBeforeImg')) $('#myBaBeforeImg').src = b.img;
  if (a && $('#myBaAfterImg')) $('#myBaAfterImg').src = a.img;
}
function slidePersonalBA(v) {
  if ($('#myBaAfterImg')) $('#myBaAfterImg').style.clipPath = `inset(0 0 0 ${v}%)`;
  if ($('#myBaLine')) $('#myBaLine').style.left = v + '%';
  if ($('#myBaHandle')) $('#myBaHandle').style.left = v + '%';
}
function togglePhotoPrivacy(id) { const p = DB.photos.find(x => x.id === id); p.privacy = p.privacy === 'publica' ? 'privada' : 'publica'; saveDB(); renderPhotos(currentUser); }
function editPhotoDesc(id) {
  const p = DB.photos.find(x => x.id === id); if (!p) return;
  openEditorModal('Editar descripción de la foto', `<div class="field"><label for="ed_ph_desc">Descripción</label><input class="input" id="ed_ph_desc" value="${esc(p.desc || '')}" placeholder="Ej. Avance después de limpieza"></div>`, () => {
    p.desc = $('#ed_ph_desc').value.trim(); saveDB(); renderPhotos(currentUser); toast('Descripción actualizada.', 'success');
  });
}
function deletePhoto(id) { confirmAction('Eliminar foto', '¿Seguro que quieres eliminar esta foto?', () => { DB.photos = DB.photos.filter(p => p.id !== id); saveDB(); renderPhotos(currentUser); renderPhotosPreview(currentUser); }); }

/* --- Citas --- */
let apptTime = null, editingApptId = null;
function openAppt(serviceId, coupon, prefill) {
  editingApptId = prefill?.id || null; apptTime = prefill?.time || null;
  $('#apptForm').style.display = ''; $('#apptSuccess').style.display = 'none';
  const bookableSvcs = DB.services.filter(s => s.bookable !== false || (prefill && prefill.serviceId === s.id));
  $('#apService').innerHTML = (bookableSvcs.length ? bookableSvcs : DB.services).map(s => `<option value="${s.id}">${esc(s.name)} — ${money(s.price)}</option>`).join('');
  $('#apDoctor').innerHTML = `<option value="">Sin preferencia</option>` + DB.doctors.map(d => `<option value="${d.id}">${esc(d.name)} (${esc(d.hours)})</option>`).join('');
  const u = currentUser;
  $('#apName').value = prefill?.name || (u ? u.name : '');
  $('#apPhone').value = prefill?.phone || (u ? u.phone : '');
  $('#apEmail').value = prefill?.email || (u ? u.email : '');
  $('#apService').value = prefill?.serviceId || serviceId || '';
  $('#apDoctor').value = prefill?.doctorId || '';
  $('#apCoupon').value = prefill?.coupon || coupon || '';
  $('#apNotes').value = prefill?.notes || '';
  const di = $('#apDate'); di.min = dISO(0); di.value = prefill?.date || '';
  $('#apError').style.display = 'none';
  renderSlots();
  openModal('apptModal');
}
$('#apDate').addEventListener('change', renderSlots);
$('#apDoctor').addEventListener('change', renderSlots);
function renderSlots() {
  const date = $('#apDate').value, docId = $('#apDoctor').value, grid = $('#apSlots');
  const prevTime = apptTime;
  apptTime = null; grid.innerHTML = '';
  if (!date) { $('#apSlotsHint').textContent = 'Selecciona una fecha para ver los horarios.'; $('#btnWaitlist').style.display = 'none'; return; }
  const dow = new Date(date + 'T12:00:00').getDay();
  const wh = DB.settings.workHours[dow];
  if (!wh || DB.settings.holidays.includes(date)) {
    grid.innerHTML = '<p style="grid-column:1/-1; color:var(--danger); font-size:.9rem; margin:0;">Cerrado este día (domingo o día no laborable).</p>';
    $('#apSlotsHint').textContent = ''; $('#btnWaitlist').style.display = DB.settings.modules.waitlist ? '' : 'none'; return;
  }
  const toMin = str => { const [h, m] = (str || '09:00').split(':').map(Number); return h * 60 + (m || 0); };
  let startM = toMin(wh[0]), endM = toMin(wh[1]);
  const docObj = docId ? DB.doctors.find(d => d.id === docId) : null;
  if (docObj && docObj.schedule) {
    const docRange = dow === 6 ? docObj.schedule.sat : docObj.schedule.wd;
    if (!docRange || !docRange[0] || !docRange[1]) {
      grid.innerHTML = `<p style="grid-column:1/-1; color:var(--danger); font-size:.9rem; margin:0;">${esc(docObj.name)} no atiende este día. Elige otra fecha u otro doctor.</p>`;
      $('#apSlotsHint').textContent = ''; $('#btnWaitlist').style.display = DB.settings.modules.waitlist ? '' : 'none'; return;
    }
    startM = Math.max(startM, toMin(docRange[0]));
    endM = Math.min(endM, toMin(docRange[1]));
  }
  const block = DB.settings.blockMinutes || 60, slots = [];
  for (let m = startM; m + block <= endM; m += block) slots.push(String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'));
  const maxPerHour = Math.max(1, +(DB.settings.maxPerHour || 1));
  const capacity = docId ? maxPerHour : maxPerHour * Math.max(1, DB.doctors.length);
  const dayAppts = DB.appointments.filter(a => a.date === date && a.status !== 'cancelada' && a.id !== editingApptId && (!docId || a.doctorId === docId || !a.doctorId));
  let anyFree = false;
  grid.innerHTML = slots.map(t => {
    const count = dayAppts.filter(a => a.time === t).length;
    const free = count < capacity;
    if (free) anyFree = true;
    return `<button type="button" class="slot" data-t="${t}" ${free ? '' : 'disabled'}>${t}</button>`;
  }).join('');
  grid.querySelectorAll('.slot:not(:disabled)').forEach(b => b.addEventListener('click', () => { grid.querySelectorAll('.slot').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); apptTime = b.dataset.t; }));
  if (prevTime) { const b = grid.querySelector(`.slot[data-t="${prevTime}"]:not(:disabled)`); if (b) { b.classList.add('sel'); apptTime = prevTime; } }
  $('#apSlotsHint').textContent = anyFree ? `Horarios disponibles (bloques de ${block} min).` : 'No hay horarios disponibles este día. Puedes apuntarte a la lista de espera.';
  $('#btnWaitlist').style.display = (!anyFree && DB.settings.modules.waitlist) ? '' : 'none';
}
function notifyWaitlistForSlot(appt) {
  if (!appt || !DB.waitlist.length) return;
  const matches = DB.waitlist.filter(w => w.date === appt.date);
  if (!matches.length) return;
  matches.forEach(w => {
    if (w.userId) notify(w.userId, `¡Se liberó un horario! ${fmtDate(appt.date)} a las ${appt.time} h. Agenda antes de que se ocupe.`, 'fa-hourglass-end');
  });
  if (currentUser && ['admin', 'moderador'].includes(currentUser.role)) {
    toast(`Hay ${matches.length} paciente(s) en lista de espera para el ${fmtDateShort(appt.date)}. Se les notificó internamente.`, 'info');
  }
}
$('#btnWaitlist').addEventListener('click', () => {
  const name = $('#apName').value.trim(), phone = $('#apPhone').value.trim(), date = $('#apDate').value;
  if (!name || !phoneOk(phone) || !date) { toast('Completa nombre, teléfono y fecha para unirte a la lista de espera.', 'warn'); return; }
  const svc = DB.services.find(s => s.id === $('#apService').value);
  DB.waitlist.unshift({ id: uid(), userId: currentUser?.id || null, name, phone, serviceId: svc?.id, service: svc?.name || 'General', date, ts: Date.now() });
  saveDB(); closeModal('apptModal'); toast('Te unimos a la lista de espera. Te avisaremos cuando se libere un horario.', 'success');
});
$('#apptForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#apName').value.trim(), phone = $('#apPhone').value.trim(), email = $('#apEmail').value.trim().toLowerCase(),
    date = $('#apDate').value, coupon = $('#apCoupon').value.trim().toUpperCase(), notes = $('#apNotes').value.trim();
  const err = $('#apError'); err.style.display = 'none';
  let ok = true;
  ok = fieldValid($('#apName'), name.length >= 3) && ok;
  ok = fieldValid($('#apPhone'), phoneOk(phone)) && ok;
  ok = fieldValid($('#apEmail'), emailOk(email)) && ok;
  ok = fieldValid($('#apDate'), !!date) && ok;
  if (!ok) return;
  const dow = new Date(date + 'T12:00:00').getDay();
  if (!DB.settings.workHours[dow] || DB.settings.holidays.includes(date)) { err.textContent = 'No atendemos en domingo ni en días no laborables. Elige otra fecha.'; err.style.display = 'block'; return; }
  if (!apptTime) { err.textContent = 'Selecciona un horario disponible.'; err.style.display = 'block'; return; }
  const validCoupon = coupon ? findValidCoupon(coupon) : null;
  if (coupon && !validCoupon) { err.textContent = 'El cupón ingresado no es válido, está vencido o alcanzó su límite de usos.'; err.style.display = 'block'; return; }
  const svc = DB.services.find(s => s.id === $('#apService').value);
  const doc = DB.doctors.find(d => d.id === $('#apDoctor').value);
  const estPrice = svc ? applyDiscount(svc.price, 1, validCoupon) : 0;
  const data = { userId: currentUser?.id || null, name, phone, email, serviceId: svc?.id, service: svc?.name || 'General', doctorId: doc?.id || '', doctor: doc?.name || 'Por asignar', date, time: apptTime, notes, coupon: validCoupon ? validCoupon.code : '', discountPct: validCoupon ? validCoupon.pct : 0, status: 'pendiente' };
  const wasEdit = !!editingApptId;
  let appt;
  if (editingApptId) {
    appt = DB.appointments.find(a => a.id === editingApptId);
    data.userId = appt?.userId || currentUser?.id || null;
    Object.assign(appt, data); appt.status = 'pendiente';
    toast('Cita reprogramada.', 'success');
  } else {
    appt = { id: uid(), createdAt: Date.now(), ...data };
    DB.appointments.unshift(appt);
    DB.users.filter(x => ['admin', 'moderador'].includes(x.role)).forEach(x => notify(x.id, `Nueva cita: ${name} · ${data.service} · ${fmtDateShort(date)} ${apptTime} h`, 'fa-calendar-check', appt.id));
    if (currentUser) notify(currentUser.id, `Tu cita de ${data.service} fue registrada para el ${fmtDateShort(date)} a las ${apptTime} h. Está pendiente de confirmación.`, 'fa-calendar-check', appt.id);
  }
  if (validCoupon && !wasEdit) {
    if (validCoupon.scope === 'global') {
      const gc = DB.coupons.find(c => c.code.toUpperCase() === validCoupon.code.toUpperCase());
      if (gc) gc.used = (gc.used || 0) + 1;
    } else if (currentUser) {
      const uc = (currentUser.coupons || []).find(c => c.code.toUpperCase() === validCoupon.code.toUpperCase());
      if (uc) uc.used = true;
    }
  }
  saveDB(); log(`Cita ${wasEdit ? 'reprogramada' : 'agendada'}: ${name} (${data.service})`);
  editingApptId = null;
  $('#apptForm').style.display = 'none'; $('#apptSuccess').style.display = 'block';
  $('#apptSummary').innerHTML = `
    <div class="summary-row"><span>Paciente</span><b>${esc(name)}</b></div>
    <div class="summary-row"><span>Servicio</span><b>${esc(data.service)}</b></div>
    <div class="summary-row"><span>Doctor(a)</span><b>${esc(data.doctor)}</b></div>
    <div class="summary-row"><span>Fecha y hora</span><b>${fmtDate(date)} · ${esc(apptTime)} h</b></div>
    ${validCoupon ? `<div class="summary-row"><span>Cupón / Promo</span><b>${esc(validCoupon.code)} (${validCoupon.fixedPrice !== undefined ? 'tarifa ' + money(validCoupon.fixedPrice) : validCoupon.pct === 100 ? 'GRATIS' : '−' + validCoupon.pct + '%'})</b></div>` : ''}
    ${estPrice ? `<div class="summary-row"><span>Costo estimado</span><b>${money(estPrice)}</b></div>` : ''}
    <div class="summary-row" style="border:none;"><span>Estado</span><span class="status-badge st-pendiente">Pendiente de confirmación</span></div>`;
  $('#apptWaBtn').href = `https://wa.me/${DB.settings.whatsapp}?text=${encodeURIComponent(`Hola, soy ${name}. Acabo de agendar una cita de ${data.service} para el ${fmtDate(date)} a las ${apptTime} h.${validCoupon ? ' Cupón: ' + validCoupon.code + '.' : ''} Mi teléfono es ${phone}.`)}`;
  if (currentUser?.role === 'paciente') renderPatient();
  else if (currentUser) refreshApptViews();
});
$('#apptDoneBtn').addEventListener('click', () => closeModal('apptModal'));
function renderCitas(u) {
  const mine = DB.appointments.filter(a => a.userId === u.id).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const upcoming = mine.filter(a => a.date >= dISO(0) && ['pendiente', 'confirmada'].includes(a.status));
  const past = mine.filter(a => !upcoming.includes(a));
  // Recordatorio limpieza 6 meses
  const lastClean = mine.filter(a => a.serviceId === 's1' && a.status === 'completada').sort((a, b) => b.date.localeCompare(a.date))[0];
  const needClean = !lastClean || (Date.now() - new Date(lastClean.date + 'T12:00:00')) > 180 * 864e5;
  const card = a => {
    const svc = DB.services.find(s => s.id === a.serviceId);
    return `<div class="mini-card" style="display:flex; gap:16px; align-items:center; flex-wrap:wrap;">
      <span class="fc-ic" style="width:52px;height:52px;border-radius:15px;background:var(--primary-soft);color:var(--primary);display:flex;align-items:center;justify-content:center;font-size:1.2rem;"><i class="fa-solid ${esc(svc?.icon || 'fa-tooth')}"></i></span>
      <div style="flex:1; min-width:200px;"><b>${esc(a.service)}</b> · ${esc(a.doctor)}<br><small style="color:var(--muted);">${fmtDate(a.date)} · ${esc(a.time)} h</small></div>
      <span class="status-badge st-${a.status}">${a.status}</span>
      <div style="display:flex; gap:7px; flex-wrap:wrap;">
        ${['pendiente', 'confirmada'].includes(a.status) ? `<button class="btn btn-ghost btn-sm" onclick="rescheduleAppt('${a.id}')"><i class="fa-solid fa-calendar-days"></i> Reprogramar</button><button class="btn btn-sm" style="background:#fde2e2; color:#b91c1c;" onclick="cancelAppt('${a.id}')"><i class="fa-solid fa-xmark"></i> Cancelar</button>` : ''}
        ${a.status === 'completada' ? `<button class="btn btn-accent btn-sm" onclick="openSurvey('${a.id}')"><i class="fa-solid fa-star"></i> Dejar reseña</button>` : ''}
      </div>
      ${a.status === 'completada' && svc?.postCare ? `<div style="flex-basis:100%; background:var(--primary-soft); border-radius:12px; padding:12px 16px; font-size:.88rem;"><b><i class="fa-solid fa-heart-pulse"></i> Cuidados postratamiento:</b> ${esc(svc.postCare)}</div>` : ''}
    </div>`;
  };
  $('#citasList').innerHTML =
    (needClean ? `<div class="mini-card" style="border-left:5px solid var(--accent);"><b><i class="fa-solid fa-bell" style="color:var(--accent-2);"></i> Recordatorio:</b> han pasado más de 6 meses desde tu última limpieza. ¡Agenda tu revisión de rutina! <button class="btn btn-accent btn-sm" style="margin-left:8px;" onclick="openAppt('s1')">Agendar limpieza</button></div>` : '') +
    (upcoming.length ? `<h4 style="margin:18px 0 12px;">Próximas</h4>` + upcoming.map(card).join('') : '') +
    (past.length ? `<h4 style="margin:18px 0 12px;">Pasadas</h4>` + past.map(card).join('') : '') +
    (!mine.length ? `<div class="empty"><i class="fa-solid fa-calendar-xmark"></i><b>Aún no tienes citas</b><br>Agenda tu primera cita y empieza a cuidar tu sonrisa.</div>` : '');
}
function cancelAppt(id) {
  confirmAction('Cancelar cita', '¿Seguro que quieres cancelar esta cita?', () => {
    const a = DB.appointments.find(x => x.id === id); a.status = 'cancelada'; saveDB();
    DB.users.filter(x => ['admin', 'moderador'].includes(x.role)).forEach(x => notify(x.id, `Cita cancelada: ${a.name} · ${a.service} · ${fmtDateShort(a.date)}`, 'fa-calendar-xmark', a.id));
    notifyWaitlistForSlot(a);
    renderPatient(); toast('Cita cancelada.', 'info');
  });
}
function rescheduleAppt(id) { const a = DB.appointments.find(x => x.id === id); if (a) openAppt(a.serviceId, a.coupon, a); }
function renderTimeline(u) {
  const done = DB.appointments.filter(a => a.userId === u.id && a.status === 'completada').sort((a, b) => b.date.localeCompare(a.date));
  $('#timelineList').innerHTML = done.length ? done.map(a => `<div class="tl-item"><b>${esc(a.service)}</b> · ${esc(a.doctor)}<br><small>${fmtDate(a.date)}</small></div>`).join('') : '<p style="color:var(--muted);">Aún no tienes tratamientos completados.</p>';
}

/* --- Reseñas --- */
let reviewStars = 0, surveyStars = 0, surveyApptId = null;
function starWidget(el, cb) {
  el.innerHTML = [1, 2, 3, 4, 5].map(i => `<i class="fa-solid fa-star" data-i="${i}" style="transition:.15s;"></i>`).join('');
  el.querySelectorAll('i').forEach(st => st.addEventListener('click', () => cb(+st.dataset.i)));
}
function paintStars(el, n) { el.querySelectorAll('i').forEach(st => st.style.color = +st.dataset.i <= n ? '#f5b301' : 'var(--border)'); }
starWidget($('#reviewStars'), n => { reviewStars = n; paintStars($('#reviewStars'), n); });
starWidget($('#surveyStars'), n => { surveyStars = n; paintStars($('#surveyStars'), n); });
$('#btnSubmitReview').addEventListener('click', () => {
  const u = currentUser; const text = $('#reviewText').value.trim();
  if (!reviewStars) { toast('Selecciona una calificación.', 'warn'); return; }
  if (text.length < 5) { toast('Escribe un comentario breve.', 'warn'); return; }
  if (containsBanned(text)) { toast('Tu reseña contiene palabras no permitidas.', 'error'); return; }
  const status = DB.settings.moderationRequired ? 'pendiente' : 'aprobada';
  DB.reviews.unshift({ id: uid(), userId: u.id, name: u.name, avatar: avatarFor(u), stars: reviewStars, text, status, ts: Date.now(), featured: false });
  saveDB(); $('#reviewText').value = ''; reviewStars = 0; paintStars($('#reviewStars'), 0);
  renderMyReviews(u); toast(status === 'pendiente' ? 'Reseña enviada. Se publicará tras la aprobación del moderador.' : '¡Gracias por tu reseña!', 'success');
});
function renderMyReviews(u) {
  const list = DB.reviews.filter(r => r.userId === u.id).sort((a, b) => b.ts - a.ts);
  $('#reviewsList').innerHTML = list.length ? list.map(r => `
    <div class="mini-card"><div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">${starsHTML(r.stars)}<span class="status-badge st-${r.status}">${r.status}</span></div>
    <p style="margin:10px 0;">${esc(r.text)}</p><small style="color:var(--muted);">${timeAgo(r.ts)}</small>
    <div style="display:flex; gap:7px; margin-top:10px;"><button class="btn btn-ghost btn-sm" onclick="editReview('${r.id}')"><i class="fa-solid fa-pen"></i> Editar</button><button class="btn btn-sm" style="background:#fde2e2; color:#b91c1c;" onclick="deleteReview('${r.id}')"><i class="fa-solid fa-trash"></i> Eliminar</button></div></div>`).join('')
    : `<div class="empty"><i class="fa-solid fa-star"></i><b>Aún no has dejado reseñas</b><br>Comparte tu experiencia para ayudar a otros pacientes.</div>`;
}
function editReview(id) {
  const r = DB.reviews.find(x => x.id === id); if (!r) return;
  $('#reviewText').value = r.text; reviewStars = r.stars; paintStars($('#reviewStars'), r.stars);
  DB.reviews = DB.reviews.filter(x => x.id !== id); saveDB(); renderMyReviews(currentUser);
  switchPTab('resenas'); toast('Edita tu reseña y vuelve a enviarla.', 'info');
}
function deleteReview(id) { confirmAction('Eliminar reseña', '¿Seguro que quieres eliminar esta reseña?', () => { DB.reviews = DB.reviews.filter(r => r.id !== id); saveDB(); renderMyReviews(currentUser); renderTestimonials(); }); }
function openSurvey(apptId) { surveyApptId = apptId; surveyStars = 0; paintStars($('#surveyStars'), 0); $('#surveyText').value = ''; openModal('surveyModal'); }
$('#btnSurveySend').addEventListener('click', () => {
  if (!surveyStars) { toast('Selecciona una calificación.', 'warn'); return; }
  const a = DB.appointments.find(x => x.id === surveyApptId);
  if (a) { a.survey = { stars: surveyStars, text: $('#surveyText').value.trim(), ts: Date.now() }; saveDB(); }
  closeModal('surveyModal'); toast('¡Gracias por tu respuesta!', 'success');
});
$('#btnSurveyReview').addEventListener('click', () => {
  if (!surveyStars) { toast('Selecciona una calificación.', 'warn'); return; }
  const text = $('#surveyText').value.trim() || 'Buena experiencia en Colmenares Dental Studio.';
  const a = DB.appointments.find(x => x.id === surveyApptId);
  if (a) a.survey = { stars: surveyStars, text, ts: Date.now() };
  DB.reviews.unshift({ id: uid(), userId: currentUser.id, name: currentUser.name, avatar: avatarFor(currentUser), stars: surveyStars, text, status: DB.settings.moderationRequired ? 'pendiente' : 'aprobada', ts: Date.now(), featured: false });
  saveDB(); closeModal('surveyModal'); renderMyReviews(currentUser); renderTestimonials(); toast('Reseña enviada. ¡Gracias por compartir tu experiencia!', 'success');
});
$('#surveyModal [data-close="surveyModal"]')?.addEventListener('click', () => {
  const a = DB.appointments.find(x => x.id === surveyApptId);
  if (a && !a.survey) { a.surveyDismissed = true; saveDB(); }
});

/* --- Configuración del paciente --- */
function renderConfig(u) {
  $('#cfgNewEmail').value = u.email;
  const coupons = u.coupons || [];
  $('#configCoupons').innerHTML = coupons.length ? coupons.map(c => `<div class="coupon-code" style="margin-bottom:8px; ${c.used ? 'opacity:.55;' : ''}"><span style="flex:1;">${esc(c.code)} · −${c.pct}%</span><span class="status-badge ${c.used ? 'st-cancelada' : (c.expires >= dISO(0) ? 'st-aprobada' : 'st-pendiente')}">${c.used ? 'Usado' : (c.expires >= dISO(0) ? 'Activo' : 'Vencido')}</span></div>`).join('') : '<p style="color:var(--muted); font-size:.85rem;">No tienes cupones. Regístrate con un código de referido o aprovecha las promociones vigentes.</p>';
  $('#prefWa').checked = !!u.prefs.wa; $('#prefEmail').checked = !!u.prefs.email; $('#prefPromo').checked = !!u.prefs.promo; $('#prefPublic').checked = !!u.prefs.public;
  $('#myReferralCode').textContent = u.referralCode || '—';
  $('#referralRewardTxt').textContent = DB.settings.referral.reward;
  $('#referralsList').innerHTML = (u.referrals || []).length
    ? `<b>Amigos referidos (${u.referrals.length}):</b>` + u.referrals.map(r => `<div style="padding:7px 0; border-bottom:1px solid var(--border);">👤 ${esc(r.name)} · <small style="color:var(--muted);">${timeAgo(r.date)}</small> · <span style="color:var(--success); font-weight:700;">+${esc(r.reward)}</span></div>`).join('')
    : '<p style="color:var(--muted);">Aún no tienes referidos. ¡Comparte tu código!</p>';
}
$('#btnSaveSecurity').addEventListener('click', () => {
  const u = currentUser; const np = $('#cfgNewPass').value, ne = $('#cfgNewEmail').value.trim().toLowerCase();
  if (np && pwStrength(np) < 3) { toast('La contraseña debe ser más fuerte.', 'error'); return; }
  if (ne && !emailOk(ne)) { toast('Correo no válido.', 'error'); return; }
  if (ne && DB.users.some(x => x.id !== u.id && x.email.toLowerCase() === ne)) { toast('Ese correo ya está en uso.', 'error'); return; }
  if (np) u.pass = np; if (ne) u.email = ne;
  saveDB(); $('#cfgNewPass').value = ''; toast('Datos de seguridad actualizados.', 'success');
});
['prefWa', 'prefEmail', 'prefPromo', 'prefPublic'].forEach(id => $('#' + id).addEventListener('change', e => {
  const map = { prefWa: 'wa', prefEmail: 'email', prefPromo: 'promo', prefPublic: 'public' };
  currentUser.prefs[map[id]] = e.target.checked; saveDB(); toast('Preferencia guardada.', 'success');
}));
$('#btnCopyRef').addEventListener('click', () => { navigator.clipboard?.writeText(currentUser.referralCode || ''); toast('Código de referido copiado.', 'success'); });
$('#btnDownloadData').addEventListener('click', () => {
  const u = currentUser;
  download('mis-datos-colmenares.json', JSON.stringify({
    perfil: { nombre: u.name, correo: u.email, teléfono: u.phone, nacimiento: u.birth, ...u.profile },
    fichaDental: u.medical, citas: DB.appointments.filter(a => a.userId === u.id),
    resenas: DB.reviews.filter(r => r.userId === u.id), publicaciones: DB.posts.filter(p => p.userId === u.id),
    pagos: DB.payments.filter(p => p.userId === u.id)
  }, null, 2));
  toast('Tus datos se descargaron.', 'success');
});
$('#btnDeleteAccount').addEventListener('click', () => confirmAction('Eliminar mi cuenta', 'Se eliminarán tu perfil, citas y publicaciones. Esta acción no se puede deshacer.', () => {
  DB.users = DB.users.filter(x => x.id !== currentUser.id);
  DB.appointments = DB.appointments.filter(a => a.userId !== currentUser.id);
  DB.posts = DB.posts.filter(p => p.userId !== currentUser.id);
  saveDB(); logout(); toast('Cuenta eliminada.', 'info');
}));

/* --- Vista de visitante / perfil público (propio o de otro paciente) --- */
let prevViewBeforeVisitor = 'public';
function openPublicProfile(userId) {
  const u = DB.users.find(x => x.id === userId);
  if (!u) return;
  prevViewBeforeVisitor = $('#patientView').style.display !== 'none' ? 'patient' : $('#modView').style.display !== 'none' ? 'mod' : $('#adminView').style.display !== 'none' ? 'admin' : 'public';
  if (!u.prefs?.public || DB.settings.profile.publicProfiles === false) {
    toast(currentUser?.id === u.id ? 'Tu perfil público está desactivado en Configuración.' : 'Este perfil es privado.', 'warn');
    return;
  }
  const pr = u.privacy || {};
  $('#vCover').src = u.cover || DEFAULT_COVERS[0]; $('#vAvatar').src = avatarFor(u);
  $('#vName').textContent = u.name; $('#vHandle').textContent = handleOf(u);
  $('#vBio').textContent = pr.bio === 'publica' ? (u.bio || u.profile.bio || '') : '';
  $('#vBadges').innerHTML = computeBadges(u).map(b => `<span class="badge-item"><i class="fa-solid ${esc(b.icon)}"></i> ${esc(b.label)}</span>`).join('');
  // Solo campos explícitamente públicos — NUNCA teléfono, correo, citas ni ficha médica
  const pubItems = [];
  if (pr.city === 'publica' && u.profile.city) pubItems.push(`<span><i class="fa-solid fa-location-dot" style="color:var(--primary);"></i> ${esc(u.profile.city)}</span>`);
  if (pr.job === 'publica' && u.profile.job) pubItems.push(`<span><i class="fa-solid fa-briefcase" style="color:var(--primary);"></i> ${esc(u.profile.job)}</span>`);
  if (pr.interests === 'publica' && u.profile.interests) pubItems.push(`<span><i class="fa-solid fa-heart" style="color:var(--primary);"></i> ${esc(u.profile.interests)}</span>`);
  if (pr.gender === 'publica' && u.profile.gender) pubItems.push(`<span><i class="fa-solid fa-user" style="color:var(--primary);"></i> ${esc(u.profile.gender)}</span>`);
  if (pr.birth === 'publica' && u.birth) pubItems.push(`<span><i class="fa-solid fa-cake-candles" style="color:var(--primary);"></i> ${fmtDate(u.birth)}</span>`);
  pubItems.push(`<span><i class="fa-solid fa-calendar-days" style="color:var(--primary);"></i> Paciente desde ${new Date(u.createdAt).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}</span>`);
  if ($('#vPublicInfo')) $('#vPublicInfo').innerHTML = pubItems.join('');
  const posts = DB.posts.filter(p => p.userId === u.id && p.privacy === 'publica' && p.status === 'aprobada');
  $('#vPosts').innerHTML = posts.length ? posts.map(p => `<div style="border-bottom:1px solid var(--border); padding:12px 0;"><p style="margin:0;">${esc(p.text)}</p>${p.img ? `<img src="${esc(p.img)}" alt="" style="max-height:200px; border-radius:10px; margin-top:8px;">` : ''}<small style="color:var(--muted); display:block; margin-top:4px;">${timeAgo(p.ts)}</small></div>`).join('') : '<p style="color:var(--muted);">Sin publicaciones públicas.</p>';
  const revs = DB.reviews.filter(r => r.userId === u.id && r.status === 'aprobada');
  $('#vReviews').innerHTML = revs.length ? revs.map(r => `<div style="border-bottom:1px solid var(--border); padding:12px 0;">${starsHTML(r.stars)}<p style="margin:6px 0;">${esc(r.text)}</p><small style="color:var(--muted);">${timeAgo(r.ts)}</small></div>`).join('') : '<p style="color:var(--muted);">Sin reseñas publicadas.</p>';
  showView('visitor');
}
$('#btnVisitorView').addEventListener('click', () => { if (currentUser) openPublicProfile(currentUser.id); });
$('#btnBackFromVisitor').addEventListener('click', () => {
  if (prevViewBeforeVisitor === 'patient' && currentUser?.role === 'paciente') { showView('patient'); renderPatient(); }
  else if (prevViewBeforeVisitor === 'mod' && ['moderador', 'admin'].includes(currentUser?.role)) { showView('mod'); renderMod(currentModSection); }
  else if (prevViewBeforeVisitor === 'admin' && currentUser?.role === 'admin') { showView('admin'); renderAdmin('dashboard'); }
  else showView('public');
});
