'use strict';

/* ---------- Aplicar ajustes visuales ---------- */
function syncThemeColors() {
  const s = DB.settings, r = document.documentElement.style;
  const isDark = document.documentElement.dataset.theme === 'dark';
  r.setProperty('--primary', s.colors.primary);
  r.setProperty('--primary-2', s.colors.secondary);
  r.setProperty('--accent', s.colors.accent);
  // No sobrescribir --bg ni --text inline en modo oscuro para respetar la paleta dark del CSS
  if (isDark) { r.removeProperty('--bg'); r.removeProperty('--text'); }
  else { r.setProperty('--bg', s.colors.bg); r.setProperty('--text', s.colors.text); }
}
function applySettings() {
  const s = DB.settings, r = document.documentElement.style;
  syncThemeColors();
  r.setProperty('--font-title', `'${s.fonts.title}', sans-serif`); r.setProperty('--font-body', `'${s.fonts.body}', sans-serif`);
  r.setProperty('--fs', s.fonts.size + 'px'); r.setProperty('--radius', s.radius + 'px'); r.setProperty('--container', s.container + 'px');
  document.title = s.seo.title;
  const metaDesc = document.querySelector('meta[name="description"]'); if (metaDesc) metaDesc.content = s.seo.desc;
  const metaKw = document.querySelector('meta[name="keywords"]'); if (metaKw) metaKw.content = s.seo.keywords || '';
  const metaOgT = document.querySelector('meta[property="og:title"]'); if (metaOgT) metaOgT.content = s.seo.title;
  const metaOgD = document.querySelector('meta[property="og:description"]'); if (metaOgD) metaOgD.content = s.seo.desc;
  const metaOgI = document.querySelector('meta[property="og:image"]'); if (metaOgI && s.seo.og) metaOgI.content = s.seo.og;
  const fav = document.querySelector('link[rel="icon"]'); if (fav && s.favicon) fav.href = s.favicon;
  const logoHtml = s.logo ? `<img src="${esc(s.logo)}" alt="Logo ${esc(s.name)}">` : '<i class="fa-solid fa-tooth"></i>';
  ['#logoIcon', '#logoIconF', '#modSidebar .logo-icon', '#adminSidebar .logo-icon'].forEach(sel => { const el = $(sel); if (el) el.innerHTML = logoHtml; });
  $('#logoName').textContent = s.name; $('#logoNameF').textContent = s.name; $('#footerName').textContent = s.name;
  if ($('#footerAbout')) $('#footerAbout').textContent = s.footerAbout || '';
  $('#heroTitle').innerHTML = esc(s.hero.title).replace(/lo mejor/i, '<span class="hl">lo mejor</span>');
  $('#heroSubtitle').textContent = s.hero.subtitle; $('#heroImg').src = s.hero.img;
  $('#heroBtn1').textContent = s.hero.btn1; $('#heroBtn2').textContent = s.hero.btn2;
  $('#aboutText').textContent = s.about; $('#aboutImg').src = s.aboutImg;
  $('#contactAddress').textContent = s.address; $('#contactPhone').textContent = s.phone;
  $('#contactHours').innerHTML = esc(s.hoursText).replace(/\n/g, '<br>');
  $('#footerHours').innerHTML = esc(s.hoursText).replace(/\n/g, '<br>');
  $('#footerContact').innerHTML = esc(s.address) + '<br><br>Tel: ' + esc(s.phone) + '<br>' + esc(s.email);
  $('#mapFrame').src = s.mapUrl;
  $('#btnWhatsApp').href = `https://wa.me/${s.whatsapp}?text=${encodeURIComponent('Hola, quiero agendar una cita dental')}`;
  $('#waFloat').href = `https://wa.me/${s.whatsapp}?text=${encodeURIComponent('Hola, quiero información sobre una cita dental')}`;
  $('#btnHeroCall').href = 'tel:+' + s.whatsapp;
  const soc = $('#footerSocial').children;
  ['facebook', 'instagram', 'tiktok', 'youtube'].forEach((k, i) => { if (soc[i]) soc[i].href = s.social[k] || '#'; });
  // Textos editables de secciones
  Object.entries(s.sectionTexts || {}).forEach(([k, txt]) => {
    const sec = document.querySelector(`#publicView [data-section="${k}"]`); if (!sec) return;
    const h2 = sec.querySelector('.section-head h2, h2');
    const p = sec.querySelector('.section-head p');
    if (h2 && txt.title) h2.textContent = txt.title;
    if (p && txt.sub !== undefined && txt.sub !== '') p.textContent = txt.sub;
  });
  // Por qué elegirnos
  if ($('#whyGrid') && Array.isArray(s.whyItems)) {
    $('#whyGrid').innerHTML = s.whyItems.map(w => `<div class="card why-card reveal revealed"><span class="sv-ic" style="width:60px;height:60px;border-radius:18px;background:var(--primary-soft);color:var(--primary);display:flex;align-items:center;justify-content:center;font-size:1.5rem;margin:0 auto 16px;"><i class="fa-solid ${esc(w.icon || 'fa-star')}"></i></span><h3>${esc(w.title)}</h3><p style="color:var(--muted);font-size:.92rem;">${esc(w.desc)}</p></div>`).join('');
  }
  // Contadores de Nosotros
  if ($('#aboutCounters') && Array.isArray(s.counters)) {
    $('#aboutCounters').innerHTML = s.counters.map(ct => `<div class="counter"><b data-count="${+ct.val || 0}">${(+ct.val || 0).toLocaleString('es-MX')}</b><span>${esc(ct.label)}</span></div>`).join('');
  }
  // Sombras y animaciones
  document.body.classList.toggle('no-shadows', s.shadows === false);
  if (!$('#a11yAnim')?.classList.contains('active')) document.body.classList.toggle('no-anim', s.animations === false);
  // Banner superior
  const b = s.banner, tb = $('#topBanner');
  const inRange = (!b.start || dISO(0) >= b.start) && (!b.end || dISO(0) <= b.end);
  if (b.active && b.text && inRange) { tb.textContent = b.text; tb.style.background = b.color || s.colors.primary; tb.classList.add('show'); } else tb.classList.remove('show');
  // Secciones visibles
  $$('[data-section]').forEach(sec => { sec.style.display = s.sections[sec.dataset.section] === false ? 'none' : ''; });
  // Orden de secciones (arrastrar y soltar desde el admin)
  const secOrder = s.sectionsOrder || ['servicios', 'porque', 'nosotros', 'galeria', 'testimonios', 'promos', 'blog', 'cotizador', 'faq', 'contacto'];
  secOrder.forEach(k => { const node = document.querySelector(`#publicView [data-section="${k}"]`); if (node) $('#publicView').appendChild(node); });
  // Tarjetas flotantes del hero
  const hc = s.heroCards || [
    { title: 'Atención sin dolor', sub: 'Técnicas modernas y suaves' },
    { title: 'Horario flexible', sub: 'Lun a Sáb · 9 a.m. a 7 p.m.' },
    { title: 'Primera valoración', sub: 'Sin costo este mes' }
  ];
  document.querySelectorAll('.float-card').forEach((el, i) => {
    const c = hc[i]; if (!c) return;
    const b = el.querySelector('b'), sub = b ? b.nextElementSibling : null;
    if (b && c.title) b.textContent = c.title;
    if (sub && c.sub) sub.textContent = c.sub;
  });
  // Módulos
  $('#chatBtn').style.display = s.modules.chatbot ? '' : 'none';
  if (!s.modules.chatbot) $('#chatPanel').classList.remove('open');
  $('#triageBanner').style.display = s.modules.triage ? '' : 'none';
  $('#cotBox').style.display = s.modules.cotizador ? '' : 'none';
  const cotSec = $('#cotizador');
  if (cotSec) cotSec.style.display = (s.sections.cotizador !== false && (s.modules.cotizador || s.modules.triage)) ? '' : 'none';
  const blogSec = $('#blog');
  if (blogSec) blogSec.style.display = (s.sections.blog !== false && s.modules.blog !== false) ? '' : 'none';
  // Sincronizar enlaces del menú con las secciones visibles
  ['servicios', 'nosotros', 'galeria', 'testimonios', 'blog', 'contacto'].forEach(id => {
    const sec = document.getElementById(id);
    const vis = sec && sec.style.display !== 'none';
    $$(`#navLinks a[href="#${id}"], #mobileMenu a[href="#${id}"]`).forEach(a => a.style.display = vis ? '' : 'none');
  });
  // CSS personalizado
  let tag = $('#customCssTag'); if (tag) tag.remove();
  if (s.customCss) { tag = document.createElement('style'); tag.id = 'customCssTag'; tag.textContent = s.customCss; document.head.appendChild(tag); }
  // Registro abierto
  const regOff = !s.registrationOpen;
  $('#btnRegister').style.display = regOff ? 'none' : ''; $('#btnRegisterM').style.display = regOff ? 'none' : '';
  // Modo oscuro por defecto
  if (s.darkDefault && !localStorage.getItem('cds_theme')) setTheme('dark');
}
function setTheme(t) {
  document.documentElement.dataset.theme = t; localStorage.setItem('cds_theme', t);
  if (typeof DB !== 'undefined' && DB.settings) syncThemeColors();
  const ic = t === 'dark' ? 'fa-sun' : 'fa-moon';
  $('#themeToggle').innerHTML = `<i class="fa-solid ${ic}"></i>`;
  const mt = $('#modTheme'), at = $('#adminTheme'); if (mt) mt.innerHTML = `<i class="fa-solid ${ic}"></i>`; if (at) at.innerHTML = `<i class="fa-solid ${ic}"></i>`;
}
setTheme(localStorage.getItem('cds_theme') || 'light');
$('#themeToggle').addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
$('#modTheme')?.addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
$('#adminTheme')?.addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
