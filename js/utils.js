'use strict';

/* ---------- Utilidades ---------- */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const money = n => '$' + Number(n || 0).toLocaleString('es-MX');
const dISO = off => { const d = new Date(); d.setDate(d.getDate() + (off || 0)); return d.toISOString().slice(0, 10); };
const fmtDate = iso => { if (!iso) return '—'; const d = new Date(iso + 'T12:00:00'); return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }); };
const fmtDateShort = iso => { if (!iso) return '—'; const d = new Date(iso + 'T12:00:00'); return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }); };
const timeAgo = ts => { const s = (Date.now() - ts) / 1000; if (s < 60) return 'ahora'; if (s < 3600) return 'hace ' + Math.floor(s / 60) + ' min'; if (s < 86400) return 'hace ' + Math.floor(s / 3600) + ' h'; return 'hace ' + Math.floor(s / 86400) + ' días'; };
const initials = name => (name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const avatarFor = u => u && u.avatar ? u.avatar : 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150"><rect width="150" height="150" fill="#0F8B8D"/><text x="75" y="92" font-size="52" font-family="Arial" font-weight="bold" fill="#fff" text-anchor="middle">${initials(u ? u.name : '?')}</text></svg>`);
const starsHTML = n => { let h = ''; for (let i = 1; i <= 5; i++) h += `<i class="fa-${i <= n ? 'solid' : 'regular'} fa-star"></i>`; return `<span class="stars">${h}</span>`; };
function toast(msg, type = 'info', icon) {
  const icons = { info: 'fa-circle-info', success: 'fa-circle-check', error: 'fa-circle-exclamation', warn: 'fa-triangle-exclamation' };
  const el = document.createElement('div'); el.className = 'toast ' + type;
  el.innerHTML = `<i class="fa-solid ${icon || icons[type]}"></i><div>${msg}</div>`;
  $('#toastWrap').appendChild(el); setTimeout(() => { el.style.opacity = '0'; el.style.transition = '.4s'; setTimeout(() => el.remove(), 400); }, 4200);
}
function download(name, content, type = 'application/json') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function openModal(id) { $('#' + id).classList.add('open'); document.body.style.overflow = 'hidden'; }
function closeModal(id) { $('#' + id).classList.remove('open'); document.body.style.overflow = ''; }
let _confirmCb = null;
function confirmAction(title, msg, cb) { $('#confirmTitle').textContent = title; $('#confirmMsg').textContent = msg; _confirmCb = cb; openModal('confirmModal'); }
$('#confirmYes').addEventListener('click', () => { closeModal('confirmModal'); if (_confirmCb) _confirmCb(); });
$('#confirmNo').addEventListener('click', () => closeModal('confirmModal'));
$$('[data-close]').forEach(b => b.addEventListener('click', () => closeModal(b.dataset.close)));
$$('.modal-overlay').forEach(o => o.addEventListener('click', e => { if (e.target === o && o.id !== 'twoFaModal') closeModal(o.id); }));
document.addEventListener('keydown', e => { if (e.key === 'Escape') $$('.modal-overlay.open').forEach(o => { if (o.id !== 'twoFaModal') closeModal(o.id); }); });
