'use strict';

/* ---------- Inicialización ---------- */
applySettings();
renderServices(); renderDoctors(); renderTestimonials(); renderPromos(); renderBlog(); renderFaqs(); renderGallery(); renderCotizador();
updateNav(); renderNotifs(); checkReminders();
if (currentUser) { if (currentUser.role === 'paciente') { showView('patient'); renderPatient(); checkPendingSurvey(); } else openPanel(); }
else showView('public');
