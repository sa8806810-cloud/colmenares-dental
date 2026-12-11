'use strict';

/* ---------- Sesión (localStorage si "Recordarme", si no sessionStorage) ---------- */
let session = null, sessionStore = localStorage;
try {
  const ls = localStorage.getItem('cds_session'), ss = sessionStorage.getItem('cds_session');
  if (ls) { session = JSON.parse(ls); sessionStore = localStorage; }
  else if (ss) { session = JSON.parse(ss); sessionStore = sessionStorage; }
} catch (e) {}
let currentUser = session ? DB.users.find(u => u.id === session.userId) || null : null;
if (currentUser && currentUser.suspended && currentUser.suspendedUntil && currentUser.suspendedUntil <= Date.now()) {
  currentUser.suspended = false; currentUser.suspendedUntil = 0; saveDB();
}
if (session && (!currentUser || currentUser.suspended)) { session = null; localStorage.removeItem('cds_session'); sessionStorage.removeItem('cds_session'); currentUser = null; }
function setSession(u, remember = true) {
  sessionStore = remember ? localStorage : sessionStorage;
  localStorage.removeItem('cds_session'); sessionStorage.removeItem('cds_session');
  session = { userId: u.id, ts: Date.now(), lastActive: Date.now(), remember };
  sessionStore.setItem('cds_session', JSON.stringify(session));
}
function clearSession() { session = null; localStorage.removeItem('cds_session'); sessionStorage.removeItem('cds_session'); }
let _lastTouch = 0;
['click', 'keydown'].forEach(ev => document.addEventListener(ev, () => { const n = Date.now(); if (n - _lastTouch > 30000 && session) { session.lastActive = n; sessionStore.setItem('cds_session', JSON.stringify(session)); _lastTouch = n; } }));
setInterval(() => {
  if (!session) return;
  const mins = DB.settings.security.inactivity || 30;
  if (Date.now() - session.lastActive > mins * 60000) { logout(true); toast('Tu sesión expiró por inactividad.', 'warn'); }
}, 30000);
