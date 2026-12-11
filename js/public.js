'use strict';

/* ---------- Render público ---------- */
function renderServices() {
  $('#servicesGrid').innerHTML = DB.services.map(s => `
    <article class="card service-card reveal">
      ${s.img ? `<img class="sv-thumb" src="${esc(s.img)}" alt="${esc(s.name)}" loading="lazy">` : ''}
      <span class="sv-ic"><i class="fa-solid ${esc(s.icon || 'fa-tooth')}"></i></span>
      <h3>${esc(s.name)}</h3><p>${esc(s.desc)}</p>
      <div class="sv-meta"><span class="sv-price">desde ${money(s.price)}</span><span class="sv-dur"><i class="fa-regular fa-clock"></i> ${s.duration} min</span></div>
      ${s.bookable === false
        ? `<a class="btn btn-ghost btn-sm btn-block" href="tel:+${esc(DB.settings.whatsapp)}"><i class="fa-solid fa-phone"></i> Consultar por teléfono</a>`
        : `<button class="btn btn-outline btn-sm btn-block" onclick="openAppt('${s.id}')"><i class="fa-solid fa-calendar-plus"></i> Agendar</button>`}
    </article>`).join('') || `<div class="empty"><i class="fa-solid fa-tooth"></i>No hay servicios disponibles.</div>`;
  observeReveals();
}
function renderDoctors() {
  $('#doctorsGrid').innerHTML = DB.doctors.map(d => `
    <article class="card doctor-card reveal">
      <img src="${esc(d.img)}" alt="${esc(d.name)}" loading="lazy">
      <div class="dc-body"><span class="spec">${esc(d.spec)}</span><h3 style="margin:6px 0 4px;">${esc(d.name)}</h3>
      <p style="color:var(--muted); font-size:.85rem; margin:0;"><i class="fa-regular fa-clock"></i> ${esc(d.hours)}</p></div>
    </article>`).join('');
  observeReveals();
}
let testiIdx = 0, testiTimer = null;
function renderTestimonials() {
  const list = DB.reviews.filter(r => r.status === 'aprobada').sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || b.ts - a.ts);
  const track = $('#testiTrack');
  const pubOn = DB.settings.profile.publicProfiles !== false;
  track.innerHTML = list.length ? list.map(r => {
    const canView = pubOn && r.userId && DB.users.some(u => u.id === r.userId && u.prefs?.public);
    return `<div class="testi-slide"><div class="testi-card">
      ${r.featured ? '<div style="margin-bottom:10px;"><span class="chip"><i class="fa-solid fa-award"></i> Reseña destacada</span></div>' : ''}
      <img src="${esc(r.avatar || avatarFor({ name: r.name }))}" alt="${esc(r.name)}" ${canView ? `style="cursor:pointer;" onclick="openPublicProfile('${esc(r.userId)}')"` : ''}>
      ${starsHTML(r.stars)}
      <blockquote>“${esc(r.text)}”</blockquote>
      <b class="${canView ? 'clickable-user' : ''}" ${canView ? `onclick="openPublicProfile('${esc(r.userId)}')"` : ''}>${esc(r.name)}</b><br><small style="color:var(--muted);">Paciente verificado · ${fmtDateShort(new Date(r.ts).toISOString().slice(0, 10))}</small>
      ${r.reply ? `<div style="margin-top:16px; padding:12px 16px; border-radius:12px; background:var(--primary-soft); text-align:left; font-size:.88rem;"><b style="color:var(--primary-2);"><i class="fa-solid fa-tooth"></i> ${esc(DB.settings.name)}:</b> ${esc(r.reply)}</div>` : ''}
    </div></div>`;
  }).join('')
    : `<div class="testi-slide"><div class="testi-card"><i class="fa-solid fa-star" style="font-size:2rem; color:var(--border);"></i><p style="color:var(--muted); margin-top:12px;">Aún no hay testimonios publicados. ¡Sé el primero en compartir tu experiencia!</p></div></div>`;
  $('#testiDots').innerHTML = list.map((_, i) => `<button class="${i === 0 ? 'on' : ''}" data-i="${i}" aria-label="Testimonio ${i + 1}"></button>`).join('');
  $$('#testiDots button').forEach(b => b.addEventListener('click', () => goTesti(+b.dataset.i)));
  testiIdx = 0; goTesti(0);
  clearInterval(testiTimer); testiTimer = setInterval(() => goTesti(testiIdx + 1), 6000);
}
function goTesti(i) {
  const n = $$('#testiTrack .testi-slide').length; if (!n) return;
  testiIdx = ((i % n) + n) % n;
  $('#testiTrack').style.transform = `translateX(-${testiIdx * 100}%)`;
  $$('#testiDots button').forEach((b, j) => b.classList.toggle('on', j === testiIdx));
}
$('#testiPrev').addEventListener('click', () => goTesti(testiIdx - 1));
$('#testiNext').addEventListener('click', () => goTesti(testiIdx + 1));
function renderPromos() {
  $('#promosGrid').innerHTML = DB.promos.map(p => `
    <article class="card promo-card reveal">
      <span class="off">${esc(p.off)}</span>
      <h3 style="margin:10px 0 6px;">${esc(p.title)}</h3>
      <p style="color:var(--muted); font-size:.92rem;">${esc(p.desc)}</p>
      <div class="coupon-code"><span style="flex:1;">${esc(p.code)}</span><button class="mini-btn" onclick="copyCode('${esc(p.code)}')" title="Copiar código"><i class="fa-solid fa-copy"></i></button></div>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:12px; flex-wrap:wrap;">
        <small style="color:var(--muted);"><i class="fa-regular fa-clock"></i> Hasta ${fmtDateShort(p.expires)}</small>
        <button class="btn btn-accent btn-sm" style="padding:6px 14px; font-size:.78rem;" onclick="openAppt('','${esc(p.code)}')"><i class="fa-solid fa-calendar-check"></i> Usar promo</button>
      </div>
    </article>`).join('') || `<div class="empty"><i class="fa-solid fa-tag"></i>No hay promociones vigentes.</div>`;
  $('#conveniosList').innerHTML = DB.convenios.map(c => `<span class="chip" style="font-size:.82rem; text-transform:none; letter-spacing:0; padding:8px 16px;"><i class="fa-solid fa-handshake"></i> ${esc(c)}</span>`).join('');
  observeReveals();
}
function copyCode(c) { navigator.clipboard?.writeText(c); toast(`Código <b>${esc(c)}</b> copiado.`, 'success'); }
let activeBlogCat = 'Todas';
function renderBlog() {
  const today = dISO(0);
  const published = DB.blog.filter(b => (b.scheduled || b.date) <= today);
  const cats = ['Todas', ...new Set(published.map(b => b.cat).filter(Boolean))];
  if (!cats.includes(activeBlogCat)) activeBlogCat = 'Todas';
  if ($('#blogCats')) {
    $('#blogCats').innerHTML = cats.map(ct => `<button class="${ct === activeBlogCat ? 'on' : ''}" onclick="setBlogCat('${esc(ct)}')">${esc(ct)}</button>`).join('');
  }
  const list = activeBlogCat === 'Todas' ? published : published.filter(b => b.cat === activeBlogCat);
  $('#blogGrid').innerHTML = list.length ? list.map(b => `
    <article class="card blog-card reveal">
      <img src="${esc(b.img || 'https://images.unsplash.com/photo-1606265752439-1f18756aa5fc?auto=format&fit=crop&w=800&q=80')}" alt="${esc(b.title)}" loading="lazy">
      <div class="bc-body"><span class="chip">${esc(b.cat)}</span>
        <h3 style="font-size:1.05rem; margin:12px 0 8px;">${esc(b.title)}</h3>
        <p style="color:var(--muted); font-size:.88rem; flex:1;">${esc(b.body.replace(/<[^>]+>/g, '').slice(0, 110))}…</p>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:12px;">
          <small style="color:var(--muted);"><i class="fa-regular fa-calendar"></i> ${fmtDateShort(b.date)}</small>
          <button class="btn btn-ghost btn-sm" onclick="openBlog('${b.id}')">Leer más</button>
        </div></div>
    </article>`).join('') : `<div class="empty" style="grid-column:1/-1;"><i class="fa-solid fa-blog"></i>No hay artículos en esta categoría aún.</div>`;
  observeReveals();
}
function setBlogCat(cat) { activeBlogCat = cat; renderBlog(); }
function openBlog(id) {
  const b = DB.blog.find(x => x.id === id); if (!b) return;
  $('#blogModalTitle').textContent = b.title; $('#blogModalImg').src = b.img || 'https://images.unsplash.com/photo-1606265752439-1f18756aa5fc?auto=format&fit=crop&w=800&q=80';
  $('#blogModalImg').alt = b.title; $('#blogModalBody').innerHTML = safeHtml(b.body);
  openModal('blogModal');
}
function renderFaqs() {
  $('#faqList').innerHTML = DB.faqs.map(f => `
    <div class="faq-item"><button class="faq-q" aria-expanded="false">${esc(f.q)} <i class="fa-solid fa-chevron-down"></i></button>
    <div class="faq-a"><div>${esc(f.a)}</div></div></div>`).join('');
  $$('#faqList .faq-q').forEach(btn => btn.addEventListener('click', () => {
    const item = btn.parentElement, ans = item.querySelector('.faq-a'), open = item.classList.contains('open');
    $$('#faqList .faq-item').forEach(i => { i.classList.remove('open'); i.querySelector('.faq-a').style.maxHeight = '0'; i.querySelector('.faq-q').setAttribute('aria-expanded', 'false'); });
    if (!open) { item.classList.add('open'); ans.style.maxHeight = ans.scrollHeight + 'px'; btn.setAttribute('aria-expanded', 'true'); }
  }));
}
let activeBA = 0;
function selectBA(idx) {
  const list = DB.beforeAfter || []; if (!list.length) return;
  activeBA = Math.max(0, Math.min(idx, list.length - 1));
  const item = list[activeBA];
  $('#baBefore').src = item.before; $('#baAfter').src = item.after;
  $('#baBefore').alt = item.title + ' — antes'; $('#baAfter').alt = item.title + ' — después';
  $('#baRange').value = 50; $('#baAfter').style.clipPath = 'inset(0 0 0 50%)';
  $('#baLine').style.left = '50%'; $('#baHandle').style.left = '50%';
  $$('#baCases button').forEach((b, i) => b.classList.toggle('on', i === activeBA));
}
function renderGallery() {
  const list = DB.beforeAfter || [];
  if ($('#baCases')) {
    $('#baCases').innerHTML = list.length > 1 ? list.map((b, i) => `<button class="${i === activeBA ? 'on' : ''}" onclick="selectBA(${i})">${esc(b.title)}</button>`).join('') : '';
    if (list[activeBA]) { $('#baBefore').src = list[activeBA].before; $('#baAfter').src = list[activeBA].after; }
  }
  $('#galleryGrid').innerHTML = DB.gallery.map((g, i) => `<img src="${esc(g)}" alt="Galería Colmenares Dental Studio ${i + 1}" loading="lazy" onclick="openGalleryByIdx(${i})">`).join('');
}
function openLightbox(src, cap) { $('#lbImg').src = src; $('#lbCap').textContent = cap || ''; $('#lightbox').classList.add('open'); }
$('#lbClose').addEventListener('click', () => $('#lightbox').classList.remove('open'));
$('#lightbox').addEventListener('click', e => { if (e.target.id === 'lightbox') $('#lightbox').classList.remove('open'); });

/* Comparador antes/después */
$('#baRange').addEventListener('input', e => {
  const v = e.target.value;
  $('#baAfter').style.clipPath = `inset(0 0 0 ${v}%)`;
  $('#baLine').style.left = v + '%'; $('#baHandle').style.left = v + '%';
});

/* Contadores + reveal */
let _revealObs = null;
function observeReveals() {
  if (_revealObs) _revealObs.disconnect();
  _revealObs = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) {
      en.target.classList.add('revealed');
      en.target.querySelectorAll('[data-count]').forEach(runCounter);
      if (en.target.dataset.count) runCounter(en.target);
      _revealObs.unobserve(en.target);
    }
  }), { threshold: .15 });
  $$('.reveal:not(.revealed)').forEach(el => _revealObs.observe(el));
}
function runCounter(el) {
  if (el.dataset.done) return; el.dataset.done = 1;
  const target = +el.dataset.count, t0 = performance.now();
  const step = t => { const p = Math.min(1, (t - t0) / 1600); el.textContent = Math.floor(target * (1 - Math.pow(1 - p, 3))).toLocaleString('es-MX'); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
observeReveals();

/* ---------- Cotizador ---------- */
function renderCotizador() {
  $('#cotService').innerHTML = DB.services.map(s => `<option value="${s.id}">${esc(s.name)} — ${money(s.price)}</option>`).join('');
  calcCot();
}
function calcCot() {
  const s = DB.services.find(x => x.id === $('#cotService').value); if (!s) return;
  const qty = Math.max(1, +$('#cotQty').value || 1);
  const code = ($('#cotCoupon').value || '').trim().toUpperCase();
  const c = findValidCoupon(code);
  let total = s.price * qty, note = `${money(s.price)} × ${qty} (${s.name})`;
  if (code && !c) note += ' · ⚠️ cupón no válido, vencido o agotado';
  if (c) { total = applyDiscount(total, qty, c); note += ` · código ${c.code} (${c.fixedPrice !== undefined ? 'tarifa ' + money(c.fixedPrice) : c.pct === 100 ? 'GRATIS' : '−' + c.pct + '%'})`; }
  $('#cotTotal').textContent = money(total); $('#cotDetail').textContent = note;
}
['cotService', 'cotQty', 'cotCoupon'].forEach(id => $('#' + id).addEventListener('input', calcCot));
$('#cotBtn').addEventListener('click', () => openAppt($('#cotService').value, $('#cotCoupon').value.trim().toUpperCase()));

/* ---------- Triage ---------- */
const triageAns = {};
$$('#triageBody .triage-opts').forEach(group => group.addEventListener('click', e => {
  const btn = e.target.closest('button'); if (!btn) return;
  group.querySelectorAll('button').forEach(b => b.classList.remove('sel')); btn.classList.add('sel');
  triageAns[group.dataset.q] = +btn.dataset.v;
}));
$('#btnTriage').addEventListener('click', () => openModal('triageModal'));
$('#btnTriageResult').addEventListener('click', () => {
  const score = Object.values(triageAns).reduce((a, b) => a + b, 0);
  const box = $('#triageResult');
  if (score >= 4) box.innerHTML = `<div class="result-box red"><i class="fa-solid fa-triangle-exclamation" style="font-size:2rem;"></i><h3 style="margin:10px 0 6px;">Atención inmediata recomendada</h3><p>Tus síntomas pueden indicar una infección. Te recomendamos acudir hoy mismo o llamar ahora.</p><a class="btn" style="background:#b91c1c; color:#fff;" href="tel:+${DB.settings.whatsapp}"><i class="fa-solid fa-phone"></i> Llamar ahora</a></div>`;
  else if (score >= 2) box.innerHTML = `<div class="result-box yellow"><i class="fa-solid fa-clock" style="font-size:2rem;"></i><h3 style="margin:10px 0 6px;">Cita pronto (en 1–3 días)</h3><p>Conviene revisar tu caso esta semana. Agenda tu cita en línea o por WhatsApp.</p><button class="btn" style="background:#92400e; color:#fff;" onclick="closeModal('triageModal'); openAppt()"><i class="fa-solid fa-calendar-check"></i> Agendar cita</button></div>`;
  else box.innerHTML = `<div class="result-box green"><i class="fa-solid fa-circle-check" style="font-size:2rem;"></i><h3 style="margin:10px 0 6px;">Cita normal</h3><p>No parece urgente. Agenda una revisión de rutina cuando te convenga.</p><button class="btn" style="background:#065f46; color:#fff;" onclick="closeModal('triageModal'); openAppt()"><i class="fa-solid fa-calendar-check"></i> Agendar cita</button></div>`;
});

/* ---------- Chatbot ---------- */
function chatAdd(text, me) {
  const d = document.createElement('div'); d.className = 'chat-msg ' + (me ? 'me' : 'bot'); d.innerHTML = text;
  $('#chatBody').appendChild(d); $('#chatBody').scrollTop = $('#chatBody').scrollHeight;
}
function chatReply(q) {
  const t = (q || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const s = DB.settings;
  const bookCta = `<div style="margin-top:8px;"><button class="btn btn-accent btn-sm" style="padding:6px 14px; font-size:.78rem;" onclick="openAppt()"><i class="fa-solid fa-calendar-check"></i> Agendar cita ahora</button></div>`;
  const customRule = (DB.chatbotRules || []).find(r => (r.keywords || '').toLowerCase().split(/[\s,]+/).some(k => k && t.includes(k.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))));
  if (customRule) return esc(customRule.reply) + (customRule.bookBtn ? bookCta : '');
  if (/cita|agendar|reservar/.test(t)) return `¡Claro! Puedes agendar tu cita en línea aquí mismo o por WhatsApp al <b>${esc(s.phone)}</b>.` + bookCta;
  if (/horario|abierto|atienden|cuando/.test(t)) return `Nuestro horario es:<br>${esc(s.hoursText).replace(/\n/g, '<br>')}` + bookCta;
  if (/precio|costo|cuesta|vale/.test(t)) { const clean = DB.services[0]; return `Puedes calcular tu tratamiento en el <b>cotizador en línea</b>. Por ejemplo, ${esc(clean?.name || 'limpieza dental')} desde <b>${money(clean?.price || 600)}</b>.` + bookCta; }
  if (/donde|ubicacion|direccion|llegar|mapa/.test(t)) return `Estamos en <b>${esc(s.address)}</b>. Puedes ver el mapa interactivo en la sección de Contacto.`;
  if (/urgencia|dolor|duele|emergencia/.test(t)) return `Si tienes dolor intenso, llama al <b>${esc(s.phone)}</b>: reservamos espacios diarios para urgencias.<div style="margin-top:8px;"><button class="btn btn-accent btn-sm" style="padding:6px 14px; font-size:.78rem;" onclick="openModal('triageModal')">Evaluar urgencia</button></div>`;
  if (/hola|buenas|que tal/.test(t)) return `¡Hola! 👋 Soy el asistente de <b>${esc(s.name)}</b>. Puedo ayudarte con citas, horarios, precios, formas de pago, ubicación y urgencias.`;
  if (/gracias/.test(t)) return `¡Con gusto! 😊 Si necesitas algo más, aquí estoy para ayudarte.`;
  const faq = DB.faqs.find(f => (f.kw || '').toLowerCase().split(/[\s,]+/).some(k => k && t.includes(k.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))));
  if (faq) return esc(faq.a);
  return `No estoy seguro de entender, pero puedo ayudarte con <b>citas</b>, <b>horarios</b>, <b>precios</b>, <b>pagos</b>, <b>ubicación</b> y <b>urgencias</b>. También puedes escribirnos por WhatsApp al <b>${esc(s.phone)}</b>.` + bookCta;
}
function renderChatQuick() {
  $('#chatQuick').innerHTML = ['Agendar cita', 'Horarios', 'Precios', 'Ubicación', 'Urgencias'].map(q => `<button onclick="chatAsk('${q}')">${q}</button>`).join('');
}
function chatAsk(q) { chatAdd(esc(q), true); setTimeout(() => chatAdd(chatReply(q)), 450); }
$('#chatBtn').addEventListener('click', () => {
  const p = $('#chatPanel'); p.classList.toggle('open');
  if (p.classList.contains('open') && !$('#chatBody').children.length) { renderChatQuick(); chatAdd(chatReply('hola')); }
});
$('#chatClose').addEventListener('click', () => $('#chatPanel').classList.remove('open'));
$('#chatSend').addEventListener('click', () => { const v = $('#chatInput').value.trim(); if (!v) return; $('#chatInput').value = ''; chatAsk(v); });
$('#chatInput').addEventListener('keydown', e => { if (e.key === 'Enter') $('#chatSend').click(); });
