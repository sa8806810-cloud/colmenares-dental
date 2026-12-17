'use strict';

'use strict';
const DEMO_MODE = window.DEMO_MODE === true;
/* ---------- Utilidades ---------- */
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const money = (n) => '$' + Number(n || 0).toLocaleString('es-MX');
const dISO = (off) => {
  const d = new Date();
  d.setDate(d.getDate() + (off || 0));
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};
const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
};
const fmtDateShort = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
};
const timeAgo = (ts) => {
  const s = (Date.now() - ts) / 1000;
  if (s < 60) return 'ahora';
  if (s < 3600) return 'hace ' + Math.floor(s / 60) + ' min';
  if (s < 86400) return 'hace ' + Math.floor(s / 3600) + ' h';
  return 'hace ' + Math.floor(s / 86400) + ' días';
};
const initials = (name) =>
  (name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
const avatarFor = (u) =>
  u && u.avatar
    ? u.avatar
    : 'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150"><rect width="150" height="150" fill="#0F8B8D"/><text x="75" y="92" font-size="52" font-family="Arial" font-weight="bold" fill="#fff" text-anchor="middle">${initials(u ? u.name : '?')}</text></svg>`
      );
const starsHTML = (n) => {
  let h = '';
  for (let i = 1; i <= 5; i++) h += `<i class="fa-${i <= n ? 'solid' : 'regular'} fa-star"></i>`;
  return `<span class="stars">${h}</span>`;
};
function toast(msg, type = 'info', icon) {
  const icons = {
    info: 'fa-circle-info',
    success: 'fa-circle-check',
    error: 'fa-circle-exclamation',
    warn: 'fa-triangle-exclamation',
  };
  const safeType = ['info', 'success', 'error', 'warn'].includes(type) ? type : 'info';
  const safeIcon = /^fa-[a-z0-9-]+$/i.test(String(icon || '')) ? icon : icons[safeType] || icons.info;
  const wrap = $('#toastWrap');
  if (!wrap) return;
  // Evita toasts contradictorios simultáneos: si llega error/warn, retira success/info previos y viceversa.
  const conflict = safeType === 'error' || safeType === 'warn' ? ['success'] : ['error', 'warn'];
  [...wrap.children].forEach((child) => {
    if (conflict.some((c) => child.classList.contains(c))) child.remove();
  });
  const el = document.createElement('div');
  el.className = 'toast ' + safeType;
  const ic = document.createElement('i');
  ic.className = 'fa-solid ' + safeIcon;
  const body = document.createElement('div');
  body.textContent = String(msg ?? '');
  el.append(ic, body);
  wrap.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = '.4s';
    setTimeout(() => el.remove(), 400);
  }, 4200);
}
function download(name, content, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function openModal(id) {
  $('#' + id).classList.add('open');
  document.body.style.overflow = 'hidden';
  document.body.classList.add('modal-open');
}
function closeModal(id) {
  $('#' + id).classList.remove('open');
  const anyOpen = $$('.modal-overlay.open').length > 0;
  document.body.style.overflow = anyOpen ? 'hidden' : '';
  if (!anyOpen) document.body.classList.remove('modal-open');
}
let _confirmCb = null;
function confirmAction(title, msg, cb) {
  $('#confirmTitle').textContent = title;
  $('#confirmMsg').textContent = msg;
  _confirmCb = cb;
  openModal('confirmModal');
}
$('#confirmYes').addEventListener('click', () => {
  const cb = _confirmCb;
  _confirmCb = null;
  closeModal('confirmModal');
  if (cb) cb();
});
$('#confirmNo').addEventListener('click', () => {
  _confirmCb = null;
  closeModal('confirmModal');
});
$$('[data-close]').forEach((b) => b.addEventListener('click', () => closeModal(b.dataset.close)));
$$('.modal-overlay').forEach((o) =>
  o.addEventListener('click', (e) => {
    if (e.target === o && o.id !== 'twoFaModal') closeModal(o.id);
  })
);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape')
    $$('.modal-overlay.open').forEach((o) => {
      if (o.id !== 'twoFaModal') closeModal(o.id);
    });
});

/* ---------- Base de datos (localStorage) ---------- */
const DB_KEY = 'cds_db_v1';
const SCHEMA_KEY = 'cds_schema_version';
const SCHEMA_VERSION = 2;
const DEMO_PASSWORDS = DEMO_MODE
  ? {
      'admin@colmenares.com': 'Admin123!',
      'moderador@colmenares.com': 'Mod123!',
      'paciente@demo.com': 'Demo123!',
      'roberto@mail.com': 'Demo123!',
      'fer@mail.com': 'Demo123!',
    }
  : {};
const DEFAULT_COVERS = [
  'https://images.unsplash.com/photo-1629909615184-74f495363b67?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1600&q=80',
];
const DEFAULT_AVATARS = [
  'https://i.pravatar.cc/150?img=12',
  'https://i.pravatar.cc/150?img=32',
  'https://i.pravatar.cc/150?img=45',
  'https://i.pravatar.cc/150?img=56',
  'https://i.pravatar.cc/150?img=68',
  'https://i.pravatar.cc/150?img=5',
];
function mkProfile() {
  return {
    lastName: '',
    nickname: '',
    gender: '',
    city: '',
    colony: '',
    job: '',
    language: 'Español',
    bio: '',
    interests: '',
  };
}
function mkMedical() {
  return { allergies: '', meds: '', diseases: '', pregnant: 'no', reason: '', notes: '' };
}
function mkEmergency() {
  return { name: '', relation: '', phone: '' };
}
function mkPrivacy() {
  return {
    bio: 'publica',
    city: 'publica',
    job: 'publica',
    interests: 'publica',
    birth: 'privada',
    phone: 'privada',
    email: 'privada',
    gender: 'privada',
  };
}
function mkUser(o) {
  return Object.assign(
    {
      id: uid(),
      name: '',
      email: '',
      pass: '',
      role: 'paciente',
      phone: '',
      birth: '',
      avatar: '',
      cover: DEMO_MODE ? DEFAULT_COVERS[0] : '',
      bio: '',
      createdAt: Date.now(),
      profile: mkProfile(),
      medical: mkMedical(),
      emergency: mkEmergency(),
      privacy: mkPrivacy(),
      prefs: { wa: true, email: true, promo: true, public: true },
      referralCode: '',
      referrals: [],
      coupons: [],
      suspended: false,
      failed: 0,
      lockedUntil: 0,
      lastLogin: 0,
    },
    o
  );
}
function seedDB() {
  if (!DEMO_MODE) return seedProductionDB();
  const admin = mkUser({
    id: 'u_admin',
    name: 'Dra. Mariana Colmenares',
    email: 'admin@colmenares.com',
    pass: '',
    role: 'admin',
    phone: '3531120025',
    birth: '1988-05-14',
    avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=200&q=80',
    referralCode: 'ADMIN1',
    profile: {
      ...mkProfile(),
      city: 'Pajacuarán',
      job: 'Directora clínica',
      bio: 'Directora de Colmenares Dental Studio.',
    },
  });
  const mod = mkUser({
    id: 'u_mod',
    name: 'Carlos Mendoza',
    email: 'moderador@colmenares.com',
    pass: '',
    role: 'moderador',
    phone: '3531120025',
    birth: '1992-03-02',
    avatar: 'https://i.pravatar.cc/150?img=12',
    referralCode: 'MODERA1',
    profile: { ...mkProfile(), city: 'Pajacuarán', job: 'Coordinador de pacientes' },
  });
  const pac = mkUser({
    id: 'u_pac',
    name: 'Ana María Torres',
    email: 'paciente@demo.com',
    pass: '',
    role: 'paciente',
    phone: '3535550147',
    birth: '1995-07-21',
    avatar: 'https://i.pravatar.cc/150?img=47',
    referralCode: 'ANA2024',
    createdAt: Date.now() - 400 * 864e5,
    profile: {
      ...mkProfile(),
      lastName: 'Torres Vega',
      nickname: 'Anita',
      gender: 'Femenino',
      city: 'Pajacuarán',
      colony: 'Centro',
      job: 'Maestra',
      bio: '¡Hola! Cuidando mi sonrisa en Colmenares Dental Studio. 😁',
      interests: 'Lectura, cocina, senderismo',
    },
    medical: { ...mkMedical(), allergies: 'Penicilina', reason: 'Limpieza de rutina' },
    emergency: { name: 'Luis Torres', relation: 'Padre', phone: '3535550199' },
    coupons: [{ code: 'BIENVENIDA10', pct: 10, expires: dISO(60), used: false }],
  });
  const pac2 = mkUser({
    id: 'u_pac2',
    name: 'Roberto Salinas',
    email: 'roberto@mail.com',
    pass: '',
    role: 'paciente',
    phone: '3535550111',
    birth: '1980-01-30',
    avatar: 'https://i.pravatar.cc/150?img=13',
    referralCode: 'ROBERTO1',
    profile: { ...mkProfile(), city: 'Pajacuarán', job: 'Comerciante', bio: 'Paciente frecuente del consultorio.' },
  });
  const pac3 = mkUser({
    id: 'u_pac3',
    name: 'Fernanda López',
    email: 'fer@mail.com',
    pass: '',
    role: 'paciente',
    phone: '3535550122',
    birth: '2001-11-05',
    avatar: 'https://i.pravatar.cc/150?img=44',
    referralCode: 'FER2024',
    profile: { ...mkProfile(), city: '2 de Abril', job: 'Estudiante', bio: 'En tratamiento de ortodoncia.' },
  });
  const services = [
    {
      id: 's1',
      name: 'Limpieza dental',
      desc: 'Profilaxis completa con ultrasonido, pulido y aplicación de flúor para prevenir caries y sarro.',
      icon: 'fa-sparkles',
      price: 600,
      duration: 45,
      postCare: 'Evita alimentos muy fríos o calientes durante 24 h. Cepilla suavemente y usa enjuague sin alcohol.',
    },
    {
      id: 's2',
      name: 'Blanqueamiento',
      desc: 'Blanqueamiento dental profesional que aclara hasta 8 tonos en una sola sesión, sin dañar el esmalte.',
      icon: 'fa-sun',
      price: 2500,
      duration: 60,
      postCare: 'Evita café, vino tinto y tabaco por 48 h. Puede haber sensibilidad temporal.',
    },
    {
      id: 's3',
      name: 'Ortodoncia',
      desc: 'Brackets metálicos y estéticos, alineadores y ortodoncia interceptiva para niños y adultos.',
      icon: 'fa-face-smile',
      price: 1200,
      duration: 45,
      postCare:
        'Usa cera ortodóncica si hay roce. Cepilla con cuidado alrededor de los brackets después de cada comida.',
    },
    {
      id: 's4',
      name: 'Resinas y caries',
      desc: 'Restauraciones estéticas con resina del color del diente para caries pequeñas y medianas.',
      icon: 'fa-shield-heart',
      price: 900,
      duration: 40,
      postCare: 'Evita morder alimentos duros con el diente restaurado durante 24 h.',
    },
    {
      id: 's5',
      name: 'Endodoncia',
      desc: 'Tratamiento de conducto con microscopio y anestesia computarizada: salva tu diente sin dolor.',
      icon: 'fa-stethoscope',
      price: 2800,
      duration: 60,
      postCare: 'Toma el analgésico indicado si hay molestia. Evita masticar por ese lado el primer día.',
    },
    {
      id: 's6',
      name: 'Extracciones',
      desc: 'Extracción de dientes y muelas del juicio con técnica atraumática y mínima molestia.',
      icon: 'fa-tooth',
      price: 700,
      duration: 30,
      postCare: 'No escupas ni uses popote por 24 h. Aplica hielo 15 min sí / 15 min no. Come alimentos suaves.',
    },
    {
      id: 's7',
      name: 'Implantes',
      desc: 'Implantes dentales de titanio con corona de zirconio: recupera función y estética de forma permanente.',
      icon: 'fa-anchor',
      price: 12000,
      duration: 90,
      postCare: 'Mantén la zona limpia con enjuagues suaves. Evita fumar durante la cicatrización.',
    },
    {
      id: 's8',
      name: 'Odontopediatría',
      desc: 'Atención dental para niños: prevención, flúor, selladores y tratamientos adaptados a su edad.',
      icon: 'fa-baby',
      price: 500,
      duration: 40,
      postCare: 'Supervisa el cepillado de tu hijo. Agenda revisiones cada 6 meses.',
    },
    {
      id: 's9',
      name: 'Urgencias',
      desc: 'Atención el mismo día para dolor intenso, fracturas, inflamación y traumatismos dentales.',
      icon: 'fa-kit-medical',
      price: 400,
      duration: 30,
      postCare: 'Sigue las indicaciones del doctor y acude a tu cita de seguimiento.',
    },
  ];
  const doctors = [
    {
      id: 'd1',
      name: 'Dra. Mariana Colmenares',
      spec: 'Odontología general · Directora',
      img: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=600&q=80',
      hours: 'Lun a Vie 9–19 · Sáb 9–14',
    },
    {
      id: 'd2',
      name: 'Dr. Jorge Ramírez',
      spec: 'Ortodoncia e implantología',
      img: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=600&q=80',
      hours: 'Lun a Vie 10–19 · Sáb 9–13',
    },
    {
      id: 'd3',
      name: 'Dra. Lucía Fernández',
      spec: 'Odontopediatría',
      img: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=600&q=80',
      hours: 'Lun a Vie 9–17 · Sáb 9–14',
    },
  ];
  const reviews = [
    {
      id: 'r1',
      userId: 'u_pac',
      name: 'Ana María Torres',
      avatar: 'https://i.pravatar.cc/150?img=47',
      stars: 5,
      text: 'Excelente atención desde la primera visita. La doctora explica todo con paciencia y el tratamiento de blanqueamiento quedó increíble. ¡Recomendadísimo!',
      status: 'aprobada',
      ts: Date.now() - 5 * 864e5,
      featured: true,
    },
    {
      id: 'r2',
      userId: 'u_pac2',
      name: 'Roberto Salinas',
      avatar: 'https://i.pravatar.cc/150?img=13',
      stars: 5,
      text: 'Llevo años viniendo a Colmenares y nunca me han quedado mal. Precios justos y cero dolor en la endodoncia. El equipo es de primera.',
      status: 'aprobada',
      ts: Date.now() - 12 * 864e5,
      featured: true,
    },
    {
      id: 'r3',
      userId: 'u_pac3',
      name: 'Fernanda López',
      avatar: 'https://i.pravatar.cc/150?img=44',
      stars: 4,
      text: 'Mi ortodoncia va muy bien, el doctor Jorge es muy atento y siempre me explica el avance. El consultorio está muy limpio y moderno.',
      status: 'aprobada',
      ts: Date.now() - 20 * 864e5,
      featured: false,
    },
    {
      id: 'r4',
      userId: 'u_pac',
      name: 'Ana María Torres',
      avatar: 'https://i.pravatar.cc/150?img=47',
      stars: 5,
      text: 'La limpieza es muy completa y el personal muy amable. Agendar por WhatsApp fue rapidísimo.',
      status: 'pendiente',
      ts: Date.now() - 1 * 864e5,
      featured: false,
    },
  ];
  const posts = [
    {
      id: 'p1',
      userId: 'clinic',
      name: 'Colmenares Dental Studio',
      avatar: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=200&q=80',
      text: '🦷 ¡Promoción de la semana! Limpieza dental + revisión completa por solo $499. Agenda tu cita por WhatsApp o en esta página. ¡Te esperamos!',
      img: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=900&q=80',
      privacy: 'publica',
      status: 'aprobada',
      likes: ['u_pac', 'u_pac2'],
      ts: Date.now() - 2 * 864e5,
      clinic: true,
    },
    {
      id: 'p2',
      userId: 'u_pac',
      name: 'Ana María Torres',
      avatar: 'https://i.pravatar.cc/150?img=47',
      text: 'Hoy fue mi limpieza y quedé encantada 😁 Gracias a todo el equipo de Colmenares por el trato tan amable.',
      img: '',
      privacy: 'publica',
      status: 'aprobada',
      likes: ['u_pac2'],
      ts: Date.now() - 1 * 864e5,
      clinic: false,
    },
  ];
  const appointments = [
    {
      id: 'a1',
      userId: 'u_pac',
      name: 'Ana María Torres',
      phone: '3535550147',
      email: 'paciente@demo.com',
      serviceId: 's1',
      service: 'Limpieza dental',
      doctorId: 'd1',
      doctor: 'Dra. Mariana Colmenares',
      date: dISO(1),
      time: '10:00',
      status: 'confirmada',
      notes: 'Limpieza de rutina',
      coupon: '',
      createdAt: Date.now() - 3 * 864e5,
    },
    {
      id: 'a2',
      userId: 'u_pac',
      name: 'Ana María Torres',
      phone: '3535550147',
      email: 'paciente@demo.com',
      serviceId: 's2',
      service: 'Blanqueamiento',
      doctorId: 'd1',
      doctor: 'Dra. Mariana Colmenares',
      date: dISO(-6),
      time: '11:00',
      status: 'completada',
      notes: '',
      coupon: 'SONRISA10',
      createdAt: Date.now() - 10 * 864e5,
    },
    {
      id: 'a3',
      userId: 'u_pac2',
      name: 'Roberto Salinas',
      phone: '3535550111',
      email: 'roberto@mail.com',
      serviceId: 's5',
      service: 'Endodoncia',
      doctorId: 'd1',
      doctor: 'Dra. Mariana Colmenares',
      date: dISO(0),
      time: '12:00',
      status: 'pendiente',
      notes: 'Dolor en muela 36',
      coupon: '',
      createdAt: Date.now() - 1 * 864e5,
    },
    {
      id: 'a4',
      userId: 'u_pac3',
      name: 'Fernanda López',
      phone: '3535550122',
      email: 'fer@mail.com',
      serviceId: 's3',
      service: 'Ortodoncia',
      doctorId: 'd2',
      doctor: 'Dr. Jorge Ramírez',
      date: dISO(2),
      time: '16:00',
      status: 'confirmada',
      notes: 'Ajuste mensual',
      coupon: '',
      createdAt: Date.now() - 2 * 864e5,
    },
  ];
  const blog = [
    {
      id: 'b1',
      title: 'Cómo cepillarte correctamente (y los errores que debes evitar)',
      cat: 'Higiene',
      img: 'https://images.unsplash.com/photo-1606265752439-1f18756aa5fc?auto=format&fit=crop&w=800&q=80',
      date: dISO(-3),
      scheduled: dISO(-3),
      body: '<p>Cepillarse parece sencillo, pero la técnica marca la diferencia. Usa un cepillo de cerdas suaves, inclínalo 45° hacia la encía y haz movimientos circulares cortos durante 2 minutos.</p><p><b>Errores comunes:</b> cepillar con demasiada fuerza, usar pasta en exceso, no limpiar la lengua y olvidar el hilo dental. Cambia tu cepillo cada 3 meses o cuando las cerdas se vean dobladas.</p><p>Recuerda: la constancia de 2 veces al día es más importante que la perfección ocasional.</p>',
    },
    {
      id: 'b2',
      title: '¿Cada cuánto debes cambiar tu cepillo dental?',
      cat: 'Prevención',
      img: 'https://images.unsplash.com/photo-1571772996211-2f02c9727629?auto=format&fit=crop&w=800&q=80',
      date: dISO(-10),
      scheduled: dISO(-10),
      body: '<p>Los dentistas recomendamos cambiar el cepillo cada 3 meses. Con el uso, las cerdas se deforman y pierden eficacia para remover la placa bacteriana.</p><p>También cámbialo después de una enfermedad, si las cerdas están dobladas o si notas que sangran tus encías con más frecuencia.</p>',
    },
    {
      id: 'b3',
      title: 'Mitos del blanqueamiento dental que debes conocer',
      cat: 'Estética',
      img: 'https://images.unsplash.com/photo-1541823709867-1b206113eafd?auto=format&fit=crop&w=800&q=80',
      date: dISO(-18),
      scheduled: dISO(-18),
      body: '<p><b>Mito 1:</b> "El blanqueamiento daña el esmalte". Falso: aplicado por un profesional, es seguro.</p><p><b>Mito 2:</b> "Los remedios caseros funcionan igual". El carbón activado y el bicarbonato pueden rayar el esmalte.</p><p><b>Mito 3:</b> "El resultado es para siempre". Con el tiempo y los hábitos (café, tabaco) el color puede oscurecerse; se recomienda mantenimiento anual.</p>',
    },
  ];
  const faqs = [
    {
      id: 'f1',
      q: '¿Cuánto cuesta una limpieza dental?',
      a: 'Nuestra limpieza dental (profilaxis completa con flúor) tiene un costo aproximado de $600 MXN. Puedes ver precios exactos en el cotizador en línea o llamarnos al 353 112 0025.',
      kw: 'precio costo limpieza',
    },
    {
      id: 'f2',
      q: '¿La atención duele?',
      a: 'Trabajamos con anestesia computarizada y técnicas mínimamente invasivas. La mayoría de nuestros pacientes reporta cero dolor. Si tienes ansiedad dental, coméntanoslo y adaptamos el ritmo del tratamiento.',
      kw: 'dolor miedo anestesia',
    },
    {
      id: 'f3',
      q: '¿Cómo agendo una cita?',
      a: 'Puedes agendar en línea desde esta página, por WhatsApp al 353 112 0025 o visitarnos en Allende 150, 2 de Abril, Pajacuarán. Las urgencias se atienden el mismo día.',
      kw: 'agendar cita horario',
    },
    {
      id: 'f4',
      q: '¿Tienen convenios con empresas o escuelas?',
      a: 'Sí, tenemos convenios con escuelas y empresas de la región con descuentos especiales para empleados y alumnos. Consulta la sección de promociones o llámanos.',
      kw: 'convenio empresa escuela descuento',
    },
    {
      id: 'f5',
      q: '¿Atienden niños?',
      a: 'Claro, la Dra. Lucía Fernández es especialista en odontopediatría. Atendemos desde los 2 años con un enfoque lúdico y sin miedo.',
      kw: 'niños pediatria infantil',
    },
    {
      id: 'f6',
      q: '¿Qué hago si tengo una urgencia dental?',
      a: 'Llámanos al 353 112 0025: reservamos espacios diarios para urgencias. Si es fuera de horario, usa nuestro evaluador de urgencia en esta página para saber qué hacer.',
      kw: 'urgencia dolor emergencia',
    },
  ];
  const promos = [
    {
      id: 'pr1',
      title: 'Limpieza + revisión',
      desc: 'Profilaxis completa con flúor y revisión integral.',
      off: '$499',
      code: 'LIMPIEZA499',
      expires: dISO(20),
    },
    {
      id: 'pr2',
      title: 'Blanqueamiento profesional',
      desc: 'Aclara hasta 8 tonos en una sesión.',
      off: '20% OFF',
      code: 'SONRISA20',
      expires: dISO(15),
    },
    {
      id: 'pr3',
      title: 'Primera valoración',
      desc: 'Para pacientes nuevos: revisión y plan de tratamiento.',
      off: 'GRATIS',
      code: 'NUEVO2026',
      expires: dISO(30),
    },
  ];
  const convenios = [
    'Escuela Primaria "2 de Abril"',
    'Sindicato de Trabajadores de Pajacuarán',
    'Clínica de Salud Municipal',
    'Taller Mecánico Hermanos Ruiz',
    'Preparatoria Federal #12',
  ];
  const coupons = [
    { code: 'SONRISA10', pct: 10, expires: dISO(90), maxUses: 100, used: 3 },
    { code: 'PRIMERA15', pct: 15, expires: dISO(60), maxUses: 50, used: 1 },
    { code: 'LIMPIEZA20', pct: 20, expires: dISO(30), maxUses: 30, used: 0 },
  ];
  const inventory = [
    { id: 'i1', name: 'Resina compuesta A2', stock: 12, min: 10, unit: 'jeringas' },
    { id: 'i2', name: 'Anestesia lidocaína 2%', stock: 8, min: 5, unit: 'cartuchos' },
    { id: 'i3', name: 'Guantes de nitrilo', stock: 200, min: 50, unit: 'piezas' },
    { id: 'i4', name: 'Flúor barniz', stock: 3, min: 5, unit: 'frascos' },
    { id: 'i5', name: 'Cemento de ionómero', stock: 2, min: 4, unit: 'frascos' },
    { id: 'i6', name: 'Puntas de ultrasonido', stock: 15, min: 6, unit: 'piezas' },
  ];
  const gallery = [
    'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1541823709867-1b206113eafd?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=600&q=80',
  ];
  const settings = {
    name: 'Colmenares Dental Studio',
    phone: '353 112 0025',
    whatsapp: '3531120025',
    address: 'Allende 150, 2 de Abril, 59180 Pajacuarán, Michoacán, México',
    email: 'contacto@colmenaresdental.mx',
    mapUrl:
      'https://www.google.com/maps?q=Allende%20150%2C%202%20de%20Abril%2C%2059180%20Pajacuar%C3%A1n%2C%20Michoac%C3%A1n%2C%20M%C3%A9xico&output=embed',
    hoursText: 'Lunes a Viernes: 9:00 a.m. – 7:00 p.m.\nSábados: 9:00 a.m. – 2:00 p.m.\nDomingos: Cerrado',
    workHours: {
      0: null,
      1: ['09:00', '19:00'],
      2: ['09:00', '19:00'],
      3: ['09:00', '19:00'],
      4: ['09:00', '19:00'],
      5: ['09:00', '19:00'],
      6: ['09:00', '14:00'],
    },
    holidays: [],
    blockMinutes: 60,
    maxPerHour: 1,
    colors: { primary: '#0F8B8D', secondary: '#0B6E70', accent: '#FF8A65', bg: '#ffffff', text: '#16323a' },
    fonts: { title: 'Poppins', body: 'Inter', size: 16 },
    hero: {
      title: 'Tu sonrisa merece lo mejor',
      subtitle:
        'Atención dental integral, cálida y profesional en Pajacuarán, Michoacán. Tecnología moderna, precios justos y el cuidado que tu familia merece.',
      img: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=1000&q=80',
      btn1: 'Agendar cita',
      btn2: 'Llamar ahora',
    },
    about:
      'En Colmenares Dental Studio creemos que ir al dentista no tiene por qué dar miedo. Combinamos experiencia clínica, trato humano y tecnología moderna para que cada visita sea cómoda y segura. Desde 2012 atendemos a las familias de Pajacuarán y la región con la misma dedicación: tu salud bucal, en manos expertas.',
    aboutImg: 'https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1000&q=80',
    modules: {
      chatbot: true,
      triage: true,
      cotizador: true,
      blog: true,
      referidos: true,
      waitlist: true,
      pwa: true,
      inventario: true,
      pagos: true,
      odontograma: true,
    },
    sections: {
      servicios: true,
      nosotros: true,
      galeria: true,
      testimonios: true,
      promos: true,
      blog: true,
      cotizador: true,
      faq: true,
      contacto: true,
    },
    security: { maxAttempts: 5, lockMinutes: 5, inactivity: 30, sessionHours: 12, twoFactor: true },
    registrationOpen: true,
    maintenance: false,
    moderationRequired: true,
    customCss: '',
    radius: 16,
    shadows: true,
    animations: true,
    container: 1200,
    darkDefault: false,
    seo: {
      title: 'Colmenares Dental Studio | Dentista en Pajacuarán, Michoacán',
      desc: 'Colmenares Dental Studio: tu consultorio dental de confianza en Pajacuarán, Michoacán. Limpieza, blanqueamiento, ortodoncia, implantes y más. Agenda tu cita: 353 112 0025.',
      keywords:
        'dentista Pajacuarán, consultorio dental Michoacán, limpieza dental, blanqueamiento, ortodoncia, implantes',
      og: '',
    },
    banner: {
      active: false,
      text: '¡Primera valoración sin costo para pacientes nuevos!',
      start: '',
      end: '',
      color: '#0F8B8D',
    },
    social: { facebook: '#', instagram: '#', tiktok: '#', youtube: '#' },
    legal: {
      privacy:
        'AVISO DE PRIVACIDAD\n\nColmenares Dental Studio, con domicilio en Allende 150, 2 de Abril, 59180 Pajacuarán, Michoacán, México, es responsable del tratamiento de sus datos personales.\n\nLos datos que usted proporciona (nombre, teléfono, correo, información de salud bucal) se utilizan únicamente para la prestación de servicios odontológicos, agendar citas y enviar recordatorios. Su ficha dental es confidencial y solo puede ser consultada por usted, el personal médico autorizado y el personal administrativo.\n\nUsted puede ejercer sus derechos ARCO (acceso, rectificación, cancelación y oposición) escribiendo a contacto@colmenaresdental.mx o llamando al 353 112 0025.',
      terms:
        'TÉRMINOS Y CONDICIONES\n\n1. Las citas agendadas en línea están sujetas a confirmación por el consultorio.\n2. Los precios mostrados en el cotizador son aproximados y pueden variar según el diagnóstico.\n3. Los cupones no son acumulables salvo indicación contraria.\n4. Para cancelar o reprogramar una cita, hazlo con al menos 24 horas de anticipación.\n5. La información de salud de esta plataforma es orientativa y no sustituye la consulta presencial.',
    },
    profile: { wall: true, posts: true, photos: true, comments: true, publicProfiles: true, maxImgKB: 500 },
    referral: { reward: '10% de descuento' },
  };
  return {
    demoSeed: true,
    users: [admin, mod, pac, pac2, pac3],
    services,
    doctors,
    reviews,
    posts,
    comments: [
      {
        id: 'c1',
        postId: 'p1',
        userId: 'u_pac',
        name: 'Ana María Torres',
        avatar: 'https://i.pravatar.cc/150?img=47',
        text: '¡Me encanta esta promo! Ya agendé mi cita 😍',
        status: 'aprobada',
        ts: Date.now() - 1 * 864e5,
      },
    ],
    appointments,
    blog,
    faqs,
    promos,
    convenios,
    coupons,
    inventory,
    gallery,
    messages: [
      {
        id: 'm1',
        name: 'Laura G.',
        phone: '3535550100',
        text: 'Hola, ¿atienden el sábado? Necesito una limpieza para mi hijo.',
        read: false,
        archived: false,
        ts: Date.now() - 2 * 864e5,
      },
    ],
    logs: [{ id: 'l1', user: 'Administrador', action: 'Inicio de sesión', ts: Date.now() - 864e5 }],
    notifications: [],
    photos: [
      {
        id: 'ph1',
        userId: 'u_pac',
        album: 'sonrisa',
        img: 'https://images.unsplash.com/photo-1541823709867-1b206113eafd?auto=format&fit=crop&w=600&q=80',
        desc: 'Después del blanqueamiento',
        privacy: 'publica',
        ts: Date.now() - 5 * 864e5,
      },
      {
        id: 'ph2',
        userId: 'u_pac',
        album: 'mias',
        img: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=600&q=80',
        desc: 'Mi primera visita',
        privacy: 'privada',
        ts: Date.now() - 30 * 864e5,
      },
    ],
    payments: [
      {
        id: 'pay1',
        userId: 'u_pac',
        patient: 'Ana María Torres',
        concept: 'Blanqueamiento',
        amount: 2250,
        method: 'Tarjeta',
        date: dISO(-6),
        ts: Date.now() - 6 * 864e5,
      },
      {
        id: 'pay2',
        userId: 'u_pac2',
        patient: 'Roberto Salinas',
        concept: 'Endodoncia (anticipo)',
        amount: 1000,
        method: 'Efectivo',
        date: dISO(-1),
        ts: Date.now() - 864e5,
      },
    ],
    records: {},
    waitlist: [
      {
        id: 'w1',
        userId: 'u_pac3',
        name: 'Fernanda López',
        phone: '3535550122',
        serviceId: 's7',
        service: 'Implantes',
        date: dISO(3),
        ts: Date.now() - 864e5,
      },
    ],
    reports: [
      {
        id: 'rp1',
        fromId: 'u_pac2',
        fromName: 'Roberto Salinas',
        targetType: 'publicacion',
        targetId: 'p2',
        reason: 'Contenido ofensivo',
        status: 'pendiente',
        ts: Date.now() - 3600e3,
      },
    ],
    bannedWords: ['spam', 'casino', 'lotería', 'dinero fácil', 'viagra', 'préstamo rápido'],
    settings,
  };
}
function seedProductionDB() {
  const services = [
    'Limpieza dental',
    'Blanqueamiento dental',
    'Ortodoncia',
    'Resinas y caries',
    'Endodoncia',
    'Extracciones',
    'Implantes dentales',
    'Odontopediatría',
    'Urgencias dentales',
  ].map((name, index) => ({
    id: `service_${index + 1}`,
    name,
    desc: '',
    icon: 'fa-tooth',
    price: null,
    duration: 0,
    postCare: '',
    bookable: false,
  }));
  return {
    demoSeed: false,
    users: [],
    services,
    doctors: [],
    reviews: [],
    posts: [],
    comments: [],
    appointments: [],
    blog: [],
    faqs: [],
    promos: [],
    convenios: [],
    coupons: [],
    inventory: [],
    gallery: [],
    messages: [],
    logs: [],
    notifications: [],
    photos: [],
    payments: [],
    records: {},
    waitlist: [],
    reports: [],
    bannedWords: [],
    beforeAfter: [],
    chatbotRules: [],
    settings: {
      name: 'Nombre del consultorio',
      logo: '',
      favicon: '',
      phone: '',
      whatsapp: '',
      address: '',
      email: '',
      mapUrl: '',
      footerAbout: '',
      hoursText: 'Horario por configurar',
      workHours: { 0: null, 1: null, 2: null, 3: null, 4: null, 5: null, 6: null },
      holidays: [],
      blockMinutes: 60,
      maxPerHour: 1,
      colors: { primary: '#0F8B8D', secondary: '#0B6E70', accent: '#FF8A65', bg: '#ffffff', text: '#16323a' },
      fonts: { title: 'Poppins', body: 'Inter', size: 16 },
      hero: {
        title: 'Atención dental para tu bienestar',
        subtitle: 'Personaliza este mensaje con la información de tu consultorio.',
        img: '',
        btn1: 'Agendar cita',
        btn2: 'Llamar',
      },
      heroCards: [
        { title: '', sub: '' },
        { title: '', sub: '' },
        { title: '', sub: '' },
      ],
      about: '',
      aboutImg: '',
      modules: {
        chatbot: false,
        triage: false,
        cotizador: false,
        blog: true,
        referidos: false,
        waitlist: false,
        pwa: true,
        inventario: true,
        pagos: true,
        odontograma: true,
      },
      sections: {
        servicios: true,
        nosotros: true,
        galeria: true,
        testimonios: true,
        promos: true,
        blog: true,
        cotizador: false,
        faq: true,
        contacto: true,
      },
      sectionTexts: {
        servicios: { title: 'Servicios', sub: '' },
        porque: { title: 'Por qué elegir el consultorio', sub: '' },
        nosotros: { title: 'Nosotros', sub: '' },
        galeria: { title: 'Galería', sub: '' },
        testimonios: { title: 'Reseñas de pacientes', sub: '' },
        promos: { title: 'Promociones', sub: '' },
        blog: { title: 'Consejos de salud bucal', sub: '' },
        faq: { title: 'Preguntas frecuentes', sub: '' },
        contacto: { title: 'Contacto', sub: '' },
      },
      sectionsOrder: ['servicios', 'porque', 'nosotros', 'galeria', 'testimonios', 'promos', 'blog', 'faq', 'contacto'],
      counters: Array.from({ length: 4 }, () => ({ val: 0, label: '' })),
      whyItems: Array.from({ length: 4 }, () => ({ icon: 'fa-star', title: '', desc: '' })),
      security: { maxAttempts: 5, lockMinutes: 5, inactivity: 30, sessionHours: 12, twoFactor: false },
      registrationOpen: true,
      maintenance: false,
      moderationRequired: true,
      customCss: '',
      radius: 16,
      shadows: true,
      animations: true,
      container: 1200,
      darkDefault: false,
      seo: { title: 'Consultorio dental', desc: '', keywords: '', og: '' },
      banner: { active: false, text: '', start: '', end: '', color: '#0F8B8D' },
      social: { facebook: '', instagram: '', tiktok: '', youtube: '' },
      legal: {
        privacy:
          'AVISO DE PRIVACIDAD — PLANTILLA DE EJEMPLO\n\nCompleta la identidad del responsable, domicilio, finalidades, datos recabados, transferencias, medios para ejercer derechos y datos de contacto antes de publicar.',
        terms:
          'TÉRMINOS Y CONDICIONES — PLANTILLA DE EJEMPLO\n\nCompleta las condiciones de citas, pagos, cancelaciones, servicios y responsabilidades aplicables antes de publicar.',
        reviewed: false,
      },
      profile: {
        wall: true,
        posts: true,
        photos: true,
        comments: true,
        publicProfiles: true,
        maxImgKB: 500,
        presetCovers: [],
        presetAvatars: [],
        customBadges: [],
        extraMedicalFields: [],
      },
      referral: { reward: '' },
    },
  };
}
let DB;
function backupCorruptStorage(raw) {
  try {
    const backupKey = `${DB_KEY}_corrupto_${Date.now()}`;
    localStorage.setItem(backupKey, raw);
  } catch (e) {}
}
function validateDatabaseShape(value) {
  if (!value || typeof value !== 'object') return false;
  if (!Array.isArray(value.users) || !Array.isArray(value.appointments)) return false;
  if (!value.settings || typeof value.settings !== 'object' || Array.isArray(value.settings)) return false;
  const allowedRoles = new Set(['paciente', 'moderador', 'admin']);
  if (
    !value.users.every(
      (u) =>
        u &&
        typeof u === 'object' &&
        typeof u.id === 'string' &&
        typeof u.email === 'string' &&
        allowedRoles.has(u.role)
    )
  )
    return false;
  return true;
}
function migrateDatabase(value) {
  const fromVersion = Number(value.schemaVersion || 1);
  if (fromVersion < 2) {
    value.schemaVersion = 2;
    value.logs = Array.isArray(value.logs) ? value.logs : [];
    value.settings = value.settings || {};
    value.settings.schemaVersion = 2;
  }
  return value;
}
try {
  const raw = localStorage.getItem(DB_KEY);
  if (raw) {
    const parsed = JSON.parse(raw);
    if (!validateDatabaseShape(parsed)) throw new Error('Estructura de datos inválida');
    const legacyDemo =
      parsed.demoSeed === true ||
      parsed.users.some((user) => ['u_admin', 'u_mod', 'u_pac', 'u_pac2', 'u_pac3'].includes(user.id));
    if (!DEMO_MODE && legacyDemo) {
      DB = seedDB();
      localStorage.removeItem('cds_session');
      sessionStorage.removeItem('cds_session');
    } else DB = migrateDatabase(parsed);
  } else {
    DB = seedDB();
  }
} catch (e) {
  const raw = (() => {
    try {
      return localStorage.getItem(DB_KEY) || '';
    } catch (error) {
      return '';
    }
  })();
  if (raw) backupCorruptStorage(raw);
  DB = seedDB();
  toast('Se recuperó una copia segura porque los datos locales estaban dañados.', 'warn');
}
DB.schemaVersion = SCHEMA_VERSION;
localStorage.setItem(SCHEMA_KEY, String(SCHEMA_VERSION));
function ensureDBDefaults() {
  const s = DB.settings || {};
  if (!Array.isArray(DB.beforeAfter)) {
    DB.beforeAfter = DEMO_MODE
      ? [
          {
            id: 'ba1',
            title: 'Blanqueamiento profesional',
            before: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=1400&q=80',
            after: 'https://images.unsplash.com/photo-1541823709867-1b206113eafd?auto=format&fit=crop&w=1400&q=80',
          },
          {
            id: 'ba2',
            title: 'Diseño de sonrisa',
            before: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=1400&q=80',
            after: 'https://images.unsplash.com/photo-1606811971618-4486d14f3f99?auto=format&fit=crop&w=1400&q=80',
          },
          {
            id: 'ba3',
            title: 'Limpieza y pulido dental',
            before: 'https://images.unsplash.com/photo-1598256989800-fe5f95da9787?auto=format&fit=crop&w=1400&q=80',
            after: 'https://images.unsplash.com/photo-1541823709867-1b206113eafd?auto=format&fit=crop&w=1400&q=80',
          },
        ]
      : [];
  }
  if (!Array.isArray(DB.chatbotRules)) {
    DB.chatbotRules = DEMO_MODE
      ? [
          {
            id: 'cr1',
            keywords: 'pago tarjeta meses transferencia efectivo',
            reply:
              'Aceptamos efectivo, tarjeta de débito/crédito y transferencia bancaria. En ortodoncia e implantes contamos con planes de pago mensuales.',
            bookBtn: false,
          },
          {
            id: 'cr2',
            keywords: 'estacionamiento llegar direccion pajacuaran',
            reply:
              'Estamos en Allende 150, Col. 2 de Abril, Pajacuarán, Michoacán, a pocos minutos de la plaza principal.',
            bookBtn: false,
          },
          {
            id: 'cr3',
            keywords: 'promocion promo descuento cupon',
            reply:
              'Puedes usar el cupón SONRISA10 para un 10% de descuento o revisar nuestras ofertas vigentes en la sección de Promociones.',
            bookBtn: true,
          },
        ]
      : [];
  }
  if (s.logo === undefined) s.logo = '';
  if (s.favicon === undefined) s.favicon = '';
  if (s.footerAbout === undefined)
    s.footerAbout = DEMO_MODE ? 'Tu consultorio dental de confianza, con atención cercana para cada paciente.' : '';
  if (!s.timezone) s.timezone = 'America/Mexico_City';
  if (!s.sections) s.sections = {};
  if (s.sections.porque === undefined) s.sections.porque = true;
  if (!Array.isArray(s.counters)) {
    s.counters = DEMO_MODE
      ? [
          { val: 12, label: 'Años de trayectoria' },
          { val: 2500, label: 'Pacientes felices' },
          { val: 8500, label: 'Tratamientos realizados' },
          { val: 15, label: 'Convenios activos' },
        ]
      : Array.from({ length: 4 }, () => ({ val: 0, label: '' }));
  }
  if (!Array.isArray(s.whyItems)) {
    s.whyItems = DEMO_MODE
      ? [
          {
            icon: 'fa-user-doctor',
            title: 'Equipo experto',
            desc: 'Doctores con especialidad y actualización constante.',
          },
          {
            icon: 'fa-hand-holding-dollar',
            title: 'Precios justos',
            desc: 'Planes de pago y convenios para que nadie se quede sin atención.',
          },
          {
            icon: 'fa-screwdriver-wrench',
            title: 'Tecnología moderna',
            desc: 'Equipo de última generación para tratamientos precisos.',
          },
          {
            icon: 'fa-kit-medical',
            title: 'Urgencias el mismo día',
            desc: '¿Dolor intenso? Te atendemos hoy mismo, sin cita previa.',
          },
        ]
      : Array.from({ length: 4 }, () => ({ icon: 'fa-star', title: '', desc: '' }));
  }
  if (!s.sectionTexts) {
    s.sectionTexts = DEMO_MODE
      ? {
          servicios: {
            title: 'Cuidado completo para tu sonrisa',
            sub: 'Tratamientos preventivos, estéticos y de rehabilitación con materiales de primera calidad.',
          },
          porque: { title: 'La confianza que tu familia busca', sub: '' },
          nosotros: { title: 'Un consultorio que se siente como casa', sub: '' },
          galeria: {
            title: 'Antes y después',
            sub: 'Desliza el control para ver la transformación de nuestros pacientes. Resultados reales, sonrisas reales.',
          },
          testimonios: {
            title: 'Lo que dicen nuestros pacientes',
            sub: 'Reseñas reales de pacientes atendidos en el consultorio.',
          },
          promos: {
            title: 'Ofertas vigentes para ti',
            sub: 'Aprovecha nuestros cupones y convenios con empresas y escuelas de la región.',
          },
          blog: { title: 'Consejos de salud dental', sub: 'Información útil para cuidar tu sonrisa todos los días.' },
          faq: { title: 'Resolvemos tus dudas', sub: '' },
          contacto: {
            title: 'Visítanos o escríbenos',
            sub: 'Estamos en el corazón de Pajacuarán. Agenda por teléfono, WhatsApp o desde esta página.',
          },
        }
      : {
          servicios: { title: 'Servicios', sub: '' },
          porque: { title: 'Nuestro consultorio', sub: '' },
          nosotros: { title: 'Nosotros', sub: '' },
          galeria: { title: 'Galería', sub: '' },
          testimonios: { title: 'Testimonios', sub: '' },
          promos: { title: 'Promociones', sub: '' },
          blog: { title: 'Blog', sub: '' },
          faq: { title: 'Preguntas frecuentes', sub: '' },
          contacto: { title: 'Contacto', sub: '' },
        };
  }
  if (!s.profile)
    s.profile = { wall: true, posts: true, photos: true, comments: true, publicProfiles: true, maxImgKB: 500 };
  if (!Array.isArray(s.profile.presetCovers)) s.profile.presetCovers = DEMO_MODE ? [...DEFAULT_COVERS] : [];
  if (!Array.isArray(s.profile.presetAvatars)) s.profile.presetAvatars = DEMO_MODE ? [...DEFAULT_AVATARS] : [];
  if (!Array.isArray(s.profile.customBadges)) s.profile.customBadges = [];
  if (!Array.isArray(s.profile.extraMedicalFields)) s.profile.extraMedicalFields = [];
  if (!s.legal) s.legal = {};
  if (s.legal.reviewed === undefined) s.legal.reviewed = false;
  if (!Array.isArray(s.heroCards))
    s.heroCards = DEMO_MODE ? undefined : Array.from({ length: 3 }, () => ({ title: '', sub: '' }));
  if (!s.maxPerHour || s.maxPerHour < 1) s.maxPerHour = 1;
  if (!s.security) s.security = { maxAttempts: 5, lockMinutes: 5, inactivity: 30, sessionHours: 12, twoFactor: false };
  if (!s.security.sessionHours) s.security.sessionHours = 12;
  // Horarios estructurados por doctor (fallback automático si faltan)
  (DB.doctors || []).forEach((d) => {
    if (!d.schedule) {
      if (d.id === 'd2') d.schedule = { wd: ['10:00', '19:00'], sat: ['09:00', '13:00'] };
      else if (d.id === 'd3') d.schedule = { wd: ['09:00', '17:00'], sat: ['09:00', '14:00'] };
      else d.schedule = { wd: ['09:00', '19:00'], sat: ['09:00', '14:00'] };
    }
  });
  (DB.services || []).forEach((sv) => {
    if (sv.bookable === undefined) sv.bookable = true;
  });
}
ensureDBDefaults();
const escAttr = (s) => esc(s).replace(/\\/g, '\\\\');
function openPhotoById(id) {
  const p = DB.photos.find((x) => x.id === id);
  if (p) openLightbox(p.img, p.desc || '');
}
function openGalleryByIdx(i) {
  const g = DB.gallery[i];
  if (g) openLightbox(g, `Galería del consultorio #${i + 1}`);
}
const safeHtml = (html) =>
  String(html || '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
    .replace(/javascript:/gi, '');
function safeUrl(value, fallback = '') {
  const candidate = String(value || '').trim();
  if (!candidate) return fallback;
  if (/^(?:data:image\/(?:png|jpeg|jpg|webp|gif);base64,|blob:|https?:\/\/)/i.test(candidate)) return candidate;
  if (/^\/(?!\/)/.test(candidate) || /^\.?\//.test(candidate) || /^[#?]/.test(candidate)) return candidate;
  return fallback;
}
const safeClass = (value, fallback = '') => {
  const v = String(value || '').trim();
  return /^fa-[a-z0-9-]+$/i.test(v) ? v : fallback;
};
function saveDB() {
  try {
    DB.schemaVersion = SCHEMA_VERSION;
    localStorage.setItem(DB_KEY, JSON.stringify(DB));
    localStorage.setItem(SCHEMA_KEY, String(SCHEMA_VERSION));
  } catch (e) {
    toast('No se pudo guardar: almacenamiento lleno. Elimina fotos antiguas o exporta un respaldo.', 'error');
  }
}
function buildSiteSettingsPayload() {
  const s = DB.settings || {};
  const raw = s._remotePaths || {};
  const pathFromUrl = (url, bucket) => {
    const value = String(url || '').trim();
    if (!value) return '';
    if (/^data:/i.test(value)) return undefined;
    const marker = `/storage/v1/object/public/${bucket}/`;
    const idx = value.indexOf(marker);
    if (idx !== -1) return decodeURIComponent(value.slice(idx + marker.length).split(/[?#]/)[0]);
    if (/^https?:\/\//i.test(value)) return undefined;
    return value;
  };
  return {
    name: s.name || '',
    phone: s.phone || '',
    whatsapp: s.whatsapp || '',
    email: s.email || '',
    address: s.address || '',
    mapUrl: s.mapUrl || '',
    footerAbout: s.footerAbout || '',
    hoursText: s.hoursText || '',
    hero: s.hero || {},
    heroImagePath: pathFromUrl(s.hero?.img, 'clinic-gallery'),
    sections: s.sections || {},
    sectionTexts: s.sectionTexts || {},
    counters: Array.isArray(s.counters) ? s.counters : [],
    theme: {
      colors: s.colors || {},
      fonts: s.fonts || {},
      radius: s.radius,
      container: s.container,
    },
    social: s.social || {},
    seo: s.seo || {},
    legalPrivacy: s.legal?.privacy || '',
    legalTerms: s.legal?.terms || '',
    legalReviewed: s.legal?.reviewed === true,
    publicData: {
      about: s.about || '',
      aboutImg: pathFromUrl(s.aboutImg || raw.aboutImg || '', 'clinic-gallery'),
      heroCards: Array.isArray(s.heroCards) ? s.heroCards : [],
      whyItems: Array.isArray(s.whyItems) ? s.whyItems : [],
    },
    logoPath: pathFromUrl(s.logo, 'clinic-gallery'),
    faviconPath: pathFromUrl(s.favicon, 'clinic-gallery'),
  };
}
async function persistSiteSettings(successMsg) {
  if (window.DATA_BACKEND !== 'supabase') {
    if (successMsg) toast(successMsg, 'success');
    return true;
  }
  if (!window.dataSupabase?.saveSiteSettings) {
    toast('No se pudo inicializar la conexión segura. Los cambios quedaron solo en este dispositivo.', 'warn');
    return false;
  }
  try {
    await window.dataSupabase.saveSiteSettings(buildSiteSettingsPayload());
    if (successMsg) toast(successMsg, 'success');
    return true;
  } catch (error) {
    console.error('No se pudo guardar la configuración en Supabase:', error);
    toast(
      'Los cambios se aplicaron, pero no se pudieron guardar en el servidor: ' +
        (error?.message || 'revisa la conexión o tus permisos.'),
      'error'
    );
    return false;
  }
}
function randomHex(bytes = 16) {
  const values = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(values, (value) => value.toString(16).padStart(2, '0')).join('');
}
function randomCode(length = 6) {
  const values = crypto.getRandomValues(new Uint32Array(length));
  let out = '';
  for (let i = 0; i < length; i++) out += String(values[i] % 10);
  return out;
}
function passwordCryptoAvailable() {
  return !!globalThis.crypto?.subtle;
}
async function derivePassword(password, saltHex, iterations = 100000) {
  const encoder = new TextEncoder();
  const salt = new Uint8Array(saltHex.match(/.{1,2}/g).map((hex) => parseInt(hex, 16)));
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt,
      iterations,
    },
    key,
    256
  );
  return Array.from(new Uint8Array(bits), (value) => value.toString(16).padStart(2, '0')).join('');
}
async function setUserPassword(user, password) {
  const salt = randomHex();
  user.passwordSalt = salt;
  user.passwordIterations = 100000;
  user.passwordHash = await derivePassword(password, salt, user.passwordIterations);
  delete user.pass;
}
async function verifyUserPassword(user, password) {
  const demoPassword = DEMO_PASSWORDS[user.email?.toLowerCase()];
  if (user.passwordHash && user.passwordSalt) {
    try {
      const hash = await derivePassword(password, user.passwordSalt, user.passwordIterations || 100000);
      if (hash === user.passwordHash) return true;
    } catch (e) {}
    if (demoPassword && password === demoPassword) {
      await setUserPassword(user, demoPassword);
      return true;
    }
    return false;
  }
  if (user.pass) {
    const match = user.pass === password;
    if (match) await setUserPassword(user, password);
    return match;
  }
  if (demoPassword) {
    await setUserPassword(user, demoPassword);
    return password === demoPassword;
  }
  return false;
}
async function migratePasswordStorage() {
  let changed = false;
  for (const user of DB.users || []) {
    if (user.passwordHash && user.passwordSalt) continue;
    const password = user.pass || DEMO_PASSWORDS[user.email?.toLowerCase()];
    if (password) {
      await setUserPassword(user, password);
      changed = true;
    }
  }
  if (changed) saveDB();
}
window.addEventListener('load', () => {
  if (window.DATA_BACKEND === 'supabase') return;
  if (!passwordCryptoAvailable()) {
    toast('El inicio de sesión seguro requiere HTTPS o localhost. Abre el sitio con una conexión segura.', 'warn');
    return;
  }
  migratePasswordStorage().catch(() => {
    toast('No fue posible completar la protección de contraseñas local.', 'warn');
  });
});
function log(action) {
  DB.logs.unshift({ id: uid(), user: currentUser ? currentUser.name : 'Sistema', action, ts: Date.now() });
  DB.logs = DB.logs.slice(0, 300);
  saveDB();
}
window.addEventListener('error', (event) => {
  try {
    log(`Error global: ${event.message || 'Error de ejecución'}`);
  } catch (e) {}
});
window.addEventListener('unhandledrejection', (event) => {
  try {
    const reason = event.reason?.message || String(event.reason || 'Promesa rechazada');
    log(`Promesa rechazada: ${reason}`);
  } catch (e) {}
});
function notify(userId, text, icon = 'fa-bell', apptId = null) {
  DB.notifications.unshift({ id: uid(), userId, text, icon, apptId, ts: Date.now(), read: false });
  saveDB();
  renderNotifs();
}
function containsBanned(text) {
  const t = (text || '').toLowerCase();
  return DB.bannedWords.some((w) => w && t.includes(w.toLowerCase()));
}
function renderSkeleton(el) {
  el.innerHTML = `<div class="stat-grid">${[1, 2, 3, 4].map(() => `<div class="skeleton" style="height:88px;"></div>`).join('')}</div><div class="skeleton" style="height:260px;"></div>`;
}
function findValidCoupon(code) {
  const c = (code || '').trim().toUpperCase();
  if (!c) return null;
  const today = dISO(0);
  const g = DB.coupons.find(
    (x) => x.code.toUpperCase() === c && (!x.expires || x.expires >= today) && (!x.maxUses || (x.used || 0) < x.maxUses)
  );
  if (g) return { ...g, scope: 'global' };
  const p =
    currentUser &&
    (currentUser.coupons || []).find(
      (x) => x.code.toUpperCase() === c && !x.used && (!x.expires || x.expires >= today)
    );
  if (p) return { ...p, scope: 'personal' };
  const pr = (DB.promos || []).find((x) => x.code && x.code.toUpperCase() === c && (!x.expires || x.expires >= today));
  if (pr) {
    const off = (pr.off || '').toUpperCase();
    const pctM = off.match(/(\d+)\s*%/);
    const fixM = off.match(/\$\s*(\d+)/);
    if (/GRATIS|100%/.test(off)) return { code: pr.code.toUpperCase(), pct: 100, label: pr.off, scope: 'promo' };
    if (pctM) return { code: pr.code.toUpperCase(), pct: Math.min(100, +pctM[1]), label: pr.off, scope: 'promo' };
    if (fixM) return { code: pr.code.toUpperCase(), fixedPrice: +fixM[1], pct: 0, label: pr.off, scope: 'promo' };
    return { code: pr.code.toUpperCase(), pct: 10, label: pr.off || 'Promo', scope: 'promo' };
  }
  return null;
}
function applyDiscount(baseTotal, qty, couponObj) {
  if (!couponObj) return baseTotal;
  if (couponObj.fixedPrice !== undefined) return Math.max(0, couponObj.fixedPrice * qty);
  return Math.max(0, Math.round(baseTotal * (1 - (couponObj.pct || 0) / 100)));
}

/* ---------- Sesión (localStorage si "Recordarme", si no sessionStorage) ---------- */
let session = null,
  sessionStore = localStorage;
try {
  const ls = localStorage.getItem('cds_session'),
    ss = sessionStorage.getItem('cds_session');
  if (ls) {
    session = JSON.parse(ls);
    sessionStore = localStorage;
  } else if (ss) {
    session = JSON.parse(ss);
    sessionStore = sessionStorage;
  }
} catch (e) {}
let currentUser = session ? DB.users.find((u) => u.id === session.userId) || null : null;
if (currentUser && currentUser.suspended && currentUser.suspendedUntil && currentUser.suspendedUntil <= Date.now()) {
  currentUser.suspended = false;
  currentUser.suspendedUntil = 0;
  saveDB();
}
if (session && (!currentUser || currentUser.suspended || (session.expiresAt && Date.now() > session.expiresAt))) {
  session = null;
  localStorage.removeItem('cds_session');
  sessionStorage.removeItem('cds_session');
  currentUser = null;
}
function setSession(u, remember = true) {
  sessionStore = remember ? localStorage : sessionStorage;
  localStorage.removeItem('cds_session');
  sessionStorage.removeItem('cds_session');
  const now = Date.now();
  const maxAge = (DB.settings.security.sessionHours || 12) * 60 * 60 * 1000;
  session = { userId: u.id, ts: now, lastActive: now, remember, expiresAt: now + maxAge };
  sessionStore.setItem('cds_session', JSON.stringify(session));
}
function clearSession() {
  session = null;
  pending2FA = null;
  if (typeof sessionStore !== 'undefined') sessionStore = localStorage;
  localStorage.removeItem('cds_session');
  sessionStorage.removeItem('cds_session');
  $$('.modal-overlay.open').forEach((modal) => modal.classList.remove('open'));
  document.body.style.overflow = '';
}
let _lastTouch = 0;
['click', 'keydown'].forEach((ev) =>
  document.addEventListener(ev, () => {
    const n = Date.now();
    if (n - _lastTouch > 30000 && session) {
      session.lastActive = n;
      sessionStore.setItem('cds_session', JSON.stringify(session));
      _lastTouch = n;
    }
  })
);
setInterval(() => {
  if (!session) return;
  const mins = DB.settings.security.inactivity || 30;
  const expiredByInactivity = Date.now() - session.lastActive > mins * 60000;
  const expiredByAge = session.expiresAt && Date.now() > session.expiresAt;
  if (expiredByInactivity || expiredByAge) {
    logout(true);
    toast('Tu sesión expiró. Vuelve a iniciar sesión.', 'warn');
  }
}, 30000);
// Si la sesión se elimina en otra pestaña (cierre de sesión / expiración), sincronizar esta pestaña.
window.addEventListener('storage', (e) => {
  if (e.key === 'cds_session' && !e.newValue && session) {
    session = null;
    currentUser = null;
    updateNav();
    showView('public');
  }
});

/* ---------- Aplicar ajustes visuales ---------- */
function syncThemeColors() {
  const s = DB.settings,
    r = document.documentElement.style;
  const isDark = document.documentElement.dataset.theme === 'dark';
  r.setProperty('--primary', s.colors.primary);
  r.setProperty('--primary-2', s.colors.secondary);
  r.setProperty('--accent', s.colors.accent);
  // No sobrescribir --bg ni --text inline en modo oscuro para respetar la paleta dark del CSS
  if (isDark) {
    r.removeProperty('--bg');
    r.removeProperty('--text');
  } else {
    r.setProperty('--bg', s.colors.bg);
    r.setProperty('--text', s.colors.text);
  }
}
function applySettings() {
  const s = DB.settings,
    r = document.documentElement.style;
  syncThemeColors();
  r.setProperty('--font-title', `'${s.fonts.title}', sans-serif`);
  r.setProperty('--font-body', `'${s.fonts.body}', sans-serif`);
  r.setProperty('--fs', s.fonts.size + 'px');
  r.setProperty('--radius', s.radius + 'px');
  r.setProperty('--container', s.container + 'px');
  document.title = s.seo?.title || s.name || document.title;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.content = s.seo.desc;
  const metaKw = document.querySelector('meta[name="keywords"]');
  if (metaKw) metaKw.content = s.seo.keywords || '';
  const metaOgT = document.querySelector('meta[property="og:title"]');
  if (metaOgT) metaOgT.content = s.seo.title;
  const metaOgD = document.querySelector('meta[property="og:description"]');
  if (metaOgD) metaOgD.content = s.seo.desc;
  const metaOgI = document.querySelector('meta[property="og:image"]');
  const ogImg = safeUrl(s.seo.og);
  if (metaOgI && ogImg) metaOgI.content = ogImg;
  const fav = document.querySelector('link[rel="icon"]');
  const favUrl = safeUrl(s.favicon);
  if (fav && favUrl) fav.href = favUrl;
  const logoUrl = safeUrl(s.logo);
  const logoHtml = logoUrl
    ? `<img src="${esc(logoUrl)}" alt="Logo ${esc(s.name)}">`
    : '<i class="fa-solid fa-tooth"></i>';
  ['#logoIcon', '#logoIconF', '#modSidebar .logo-icon', '#adminSidebar .logo-icon'].forEach((sel) => {
    const el = $(sel);
    if (el) el.innerHTML = logoHtml;
  });
  $('#logoName').textContent = s.name;
  $('#logoNameF').textContent = s.name;
  $('#footerName').textContent = s.name;
  $$('#modSidebar .logo b, #adminSidebar .logo b').forEach((name) => {
    name.textContent = s.name;
  });
  if ($('#footerAbout')) $('#footerAbout').textContent = s.footerAbout || '';
  $('#heroTitle').innerHTML = esc(s.hero.title).replace(/lo mejor/i, '<span class="hl">lo mejor</span>');
  $('#heroSubtitle').textContent = s.hero.subtitle;
  if (s.hero.img) $('#heroImg').src = safeUrl(s.hero.img);
  else $('#heroImg').removeAttribute('src');
  $('#heroBtn1').textContent = s.hero.btn1;
  $('#heroBtn2').textContent = s.hero.btn2;
  $('#aboutText').textContent = s.about;
  if (s.aboutImg) $('#aboutImg').src = safeUrl(s.aboutImg);
  else $('#aboutImg').removeAttribute('src');
  $('#aboutImg').parentElement.style.display = s.aboutImg ? '' : 'none';
  $('#aboutImg').closest('.grid-2').style.gridTemplateColumns = s.aboutImg ? '' : '1fr';
  $('#contactAddress').textContent = s.address;
  $('#contactPhone').textContent = s.phone;
  $('#contactAddress').closest('.contact-card').style.display = s.address ? '' : 'none';
  $('#contactPhone').closest('.contact-card').style.display = s.phone ? '' : 'none';
  $('#contactHours').innerHTML = esc(s.hoursText).replace(/\n/g, '<br>');
  $('#footerHours').innerHTML = esc(s.hoursText).replace(/\n/g, '<br>');
  $('#footerContact').innerHTML = [s.address, s.phone, s.email].filter(Boolean).map(esc).join('<br>');
  const legalNotice = $('#legalReviewNotice');
  if (legalNotice) legalNotice.hidden = s.legal?.reviewed === true;
  const reviewMetric = $('#heroReviewMetric');
  if (reviewMetric) reviewMetric.hidden = true;
  if ($('#heroCounters')) $('#heroCounters').innerHTML = '';
  if (s.mapUrl) {
    $('#mapFrame').src = safeUrl(s.mapUrl);
    $('#mapFrame').parentElement.style.display = '';
  } else {
    $('#mapFrame').removeAttribute('src');
    $('#mapFrame').parentElement.style.display = 'none';
  }
  const waUrl = s.whatsapp ? `https://wa.me/${String(s.whatsapp).replace(/\D/g, '')}` : '';
  $('#btnWhatsApp').hidden = !waUrl;
  $('#btnWhatsApp').href = waUrl || '#contacto';
  $('#waFloat').style.display = waUrl ? '' : 'none';
  if (waUrl)
    $('#waFloat').href = `${waUrl}?text=${encodeURIComponent('Hola, quiero información sobre una cita dental')}`;
  const phoneUrl = s.phone ? `tel:${String(s.phone).replace(/[^\d+]/g, '')}` : '';
  $('#btnHeroCall').hidden = !phoneUrl;
  $('#btnHeroCall').href = phoneUrl || '#contacto';
  if ($('#btnContactCall')) {
    $('#btnContactCall').hidden = !phoneUrl;
    $('#btnContactCall').href = phoneUrl || '#contacto';
  }
  const soc = $('#footerSocial').children;
  ['facebook', 'instagram', 'tiktok', 'youtube'].forEach((k, i) => {
    if (soc[i]) soc[i].href = safeUrl(s.social[k], '#');
  });
  // Textos editables de secciones
  Object.entries(s.sectionTexts || {}).forEach(([k, txt]) => {
    const sec = document.querySelector(`#publicView [data-section="${k}"]`);
    if (!sec) return;
    const h2 = sec.querySelector('.section-head h2, h2');
    const p = sec.querySelector('.section-head p');
    if (h2 && txt.title) h2.textContent = txt.title;
    if (p && txt.sub !== undefined) p.textContent = txt.sub;
  });
  // Por qué elegirnos
  if ($('#whyGrid') && Array.isArray(s.whyItems)) {
    $('#whyGrid').innerHTML =
      s.whyItems
        .filter((item) => item.title || item.desc)
        .map(
          (w) =>
            `<div class="card why-card reveal revealed"><span class="sv-ic" style="width:60px;height:60px;border-radius:18px;background:var(--primary-soft);color:var(--primary);display:flex;align-items:center;justify-content:center;font-size:1.5rem;margin:0 auto 16px;"><i class="fa-solid ${esc(w.icon || 'fa-star')}"></i></span><h3>${esc(w.title)}</h3><p style="color:var(--muted);font-size:.92rem;">${esc(w.desc)}</p></div>`
        )
        .join('') || '<div class="empty" style="grid-column:1/-1;">Información del consultorio por configurar.</div>';
  }
  // Contadores de Nosotros
  if ($('#aboutCounters') && Array.isArray(s.counters)) {
    $('#aboutCounters').innerHTML = s.counters
      .map((ct) =>
        +ct.val > 0 && ct.label
          ? `<div class="counter"><b data-count="${+ct.val}">${(+ct.val).toLocaleString('es-MX')}</b><span>${esc(ct.label)}</span></div>`
          : ''
      )
      .join('');
  }
  // Sombras y animaciones
  document.body.classList.toggle('no-shadows', s.shadows === false);
  if (!$('#a11yAnim')?.classList.contains('active')) document.body.classList.toggle('no-anim', s.animations === false);
  // Banner superior
  const b = s.banner,
    tb = $('#topBanner');
  const inRange = (!b.start || dISO(0) >= b.start) && (!b.end || dISO(0) <= b.end);
  if (b.active && b.text && inRange) {
    tb.textContent = b.text;
    tb.style.background = b.color || s.colors.primary;
    tb.classList.add('show');
  } else tb.classList.remove('show');
  // Secciones visibles
  $$('[data-section]').forEach((sec) => {
    sec.style.display = s.sections[sec.dataset.section] === false ? 'none' : '';
  });
  // Orden de secciones (arrastrar y soltar desde el admin)
  const secOrder = s.sectionsOrder || [
    'servicios',
    'porque',
    'nosotros',
    'galeria',
    'testimonios',
    'promos',
    'blog',
    'cotizador',
    'faq',
    'contacto',
  ];
  secOrder.forEach((k) => {
    const node = document.querySelector(`#publicView [data-section="${k}"]`);
    if (node) $('#publicView').appendChild(node);
  });
  // Tarjetas flotantes del hero
  const hc = s.heroCards || [
    { title: 'Atención sin dolor', sub: 'Técnicas modernas y suaves' },
    { title: 'Horario flexible', sub: 'Lun a Sáb · 9 a.m. a 7 p.m.' },
    { title: 'Primera valoración', sub: 'Sin costo este mes' },
  ];
  document.querySelectorAll('.float-card').forEach((el, i) => {
    const c = hc[i];
    if (!c || (!c.title && !c.sub)) {
      el.style.display = 'none';
      return;
    }
    el.style.display = '';
    const b = el.querySelector('b'),
      sub = b ? b.nextElementSibling : null;
    if (b) b.textContent = c.title || '';
    if (sub) sub.textContent = c.sub || '';
  });
  const heroMedia = $('.hero-media');
  const hasHeroCards = hc.some((card) => card && (card.title || card.sub));
  heroMedia.style.display = s.hero.img || hasHeroCards ? '' : 'none';
  $('.hero-grid').style.gridTemplateColumns = s.hero.img || hasHeroCards ? '' : '1fr';
  // Módulos
  $('#chatBtn').style.display = s.modules.chatbot ? '' : 'none';
  if (!s.modules.chatbot) $('#chatPanel').classList.remove('open');
  $('#triageBanner').style.display = s.modules.triage ? '' : 'none';
  $('#cotBox').style.display = s.modules.cotizador ? '' : 'none';
  const cotSec = $('#cotizador');
  if (cotSec)
    cotSec.style.display = s.sections.cotizador !== false && (s.modules.cotizador || s.modules.triage) ? '' : 'none';
  const blogSec = $('#blog');
  if (blogSec) blogSec.style.display = s.sections.blog !== false && s.modules.blog !== false ? '' : 'none';
  // Sincronizar enlaces del menú con las secciones visibles
  ['servicios', 'nosotros', 'galeria', 'testimonios', 'blog', 'contacto'].forEach((id) => {
    const sec = document.getElementById(id);
    const vis = sec && sec.style.display !== 'none';
    $$(`#navLinks a[href="#${id}"], #mobileMenu a[href="#${id}"]`).forEach(
      (a) => (a.style.display = vis ? '' : 'none')
    );
  });
  // CSS personalizado
  let tag = $('#customCssTag');
  if (tag) tag.remove();
  if (s.customCss) {
    tag = document.createElement('style');
    tag.id = 'customCssTag';
    tag.textContent = s.customCss;
    document.head.appendChild(tag);
  }
  // Registro abierto
  const regOff = !s.registrationOpen;
  $('#btnRegister').style.display = regOff ? 'none' : '';
  $('#btnRegisterM').style.display = regOff ? 'none' : '';
  // Modo oscuro por defecto
  if (s.darkDefault && !localStorage.getItem('cds_theme')) setTheme('dark');
}
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  localStorage.setItem('cds_theme', t);
  if (typeof DB !== 'undefined' && DB.settings) syncThemeColors();
  const ic = t === 'dark' ? 'fa-sun' : 'fa-moon';
  $('#themeToggle').innerHTML = `<i class="fa-solid ${ic}"></i>`;
  const mt = $('#modTheme'),
    at = $('#adminTheme');
  if (mt) mt.innerHTML = `<i class="fa-solid ${ic}"></i>`;
  if (at) at.innerHTML = `<i class="fa-solid ${ic}"></i>`;
}
const preferredTheme =
  localStorage.getItem('cds_theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
setTheme(preferredTheme);
$('#themeToggle').addEventListener('click', () =>
  setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')
);
$('#modTheme')?.addEventListener('click', () =>
  setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')
);
$('#adminTheme')?.addEventListener('click', () =>
  setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')
);

/* ---------- Render público ---------- */
function renderServices() {
  const contactTel = String(DB.settings.phone || DB.settings.whatsapp || '').replace(/[^\d+]/g, '');
  $('#servicesGrid').innerHTML =
    DB.services
      .map((s) => {
        const imgSrc = safeUrl(s.img);
        const consultHref = contactTel ? `tel:${esc(contactTel)}` : '#contacto';
        const consultLabel = contactTel ? 'Consultar por teléfono' : 'Consultar información';
        return `
    <article class="card service-card reveal">
      ${imgSrc ? `<img class="sv-thumb" src="${esc(imgSrc)}" alt="${esc(s.name)}" loading="lazy">` : ''}
      <span class="sv-ic"><i class="fa-solid ${esc(s.icon || 'fa-tooth')}"></i></span>
      <h3>${esc(s.name)}</h3><p>${esc(s.desc)}</p>
      <div class="sv-meta"><span class="sv-price">${Number(s.price) > 0 ? `desde ${money(s.price)}` : 'Precio por confirmar'}</span>${Number(s.duration) > 0 ? `<span class="sv-dur"><i class="fa-regular fa-clock"></i> ${s.duration} min</span>` : ''}</div>
      ${
        s.bookable === false
          ? `<a class="btn btn-ghost btn-sm btn-block" href="${consultHref}"><i class="fa-solid fa-phone"></i> ${consultLabel}</a>`
          : `<button class="btn btn-outline btn-sm btn-block" onclick="openAppt('${esc(s.id)}')"><i class="fa-solid fa-calendar-plus"></i> Agendar</button>`
      }
    </article>`;
      })
      .join('') || `<div class="empty"><i class="fa-solid fa-tooth"></i>No hay servicios disponibles.</div>`;
  observeReveals();
}
function renderDoctors() {
  $('#doctorsGrid').innerHTML =
    DB.doctors
      .map(
        (d) => `
    <article class="card doctor-card reveal">
      <img src="${esc(safeUrl(d.img) || avatarFor({ name: d.name }))}" alt="${esc(d.name)}" loading="lazy">
      <div class="dc-body"><span class="spec">${esc(d.spec)}</span><h3 style="margin:6px 0 4px;">${esc(d.name)}</h3>
      <p style="color:var(--muted); font-size:.85rem; margin:0;"><i class="fa-regular fa-clock"></i> ${esc(d.hours)}</p></div>
    </article>`
      )
      .join('') || '<div class="empty" style="grid-column:1/-1;">El equipo del consultorio se publicará aquí.</div>';
  observeReveals();
}
let testiIdx = 0,
  testiTimer = null;
function renderTestimonials() {
  const list = DB.reviews
    .filter((r) => r.status === 'aprobada')
    .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || b.ts - a.ts);
  const track = $('#testiTrack');
  const pubOn = DB.settings.profile.publicProfiles !== false;
  track.innerHTML = list.length
    ? list
        .map((r) => {
          const canView = pubOn && r.userId && DB.users.some((u) => u.id === r.userId && u.prefs?.public);
          return `<div class="testi-slide"><div class="testi-card">
      ${r.featured ? '<div style="margin-bottom:10px;"><span class="chip"><i class="fa-solid fa-award"></i> Reseña destacada</span></div>' : ''}
      <img src="${esc(r.avatar || avatarFor({ name: r.name }))}" alt="${esc(r.name)}" ${canView ? `style="cursor:pointer;" onclick="openPublicProfile('${esc(r.userId)}')"` : ''}>
      ${starsHTML(r.stars)}
      <blockquote>“${esc(r.text)}”</blockquote>
      <b class="${canView ? 'clickable-user' : ''}" ${canView ? `onclick="openPublicProfile('${esc(r.userId)}')"` : ''}>${esc(r.name)}</b><br><small style="color:var(--muted);">Paciente verificado · ${fmtDateShort(formatLocalDate(new Date(r.ts)))}</small>
      ${r.reply ? `<div style="margin-top:16px; padding:12px 16px; border-radius:12px; background:var(--primary-soft); text-align:left; font-size:.88rem;"><b style="color:var(--primary-2);"><i class="fa-solid fa-tooth"></i> ${esc(DB.settings.name)}:</b> ${esc(r.reply)}</div>` : ''}
    </div></div>`;
        })
        .join('')
    : `<div class="testi-slide"><div class="testi-card"><i class="fa-solid fa-star" style="font-size:2rem; color:var(--border);"></i><p style="color:var(--muted); margin-top:12px;">Aún no hay testimonios publicados.</p></div></div>`;
  $('#testiDots').innerHTML = list
    .map((_, i) => `<button class="${i === 0 ? 'on' : ''}" data-i="${i}" aria-label="Testimonio ${i + 1}"></button>`)
    .join('');
  $$('#testiDots button').forEach((b) => b.addEventListener('click', () => goTesti(+b.dataset.i)));
  testiIdx = 0;
  goTesti(0);
  clearInterval(testiTimer);
  testiTimer = setInterval(() => goTesti(testiIdx + 1), 6000);
}
function goTesti(i) {
  const n = $$('#testiTrack .testi-slide').length;
  if (!n) return;
  testiIdx = ((i % n) + n) % n;
  $('#testiTrack').style.transform = `translateX(-${testiIdx * 100}%)`;
  $$('#testiDots button').forEach((b, j) => b.classList.toggle('on', j === testiIdx));
}
$('#testiPrev').addEventListener('click', () => goTesti(testiIdx - 1));
$('#testiNext').addEventListener('click', () => goTesti(testiIdx + 1));
function renderPromos() {
  $('#promosGrid').innerHTML =
    DB.promos
      .map(
        (p) => `
    <article class="card promo-card reveal">
      <span class="off">${esc(p.off)}</span>
      <h3 style="margin:10px 0 6px;">${esc(p.title)}</h3>
      <p style="color:var(--muted); font-size:.92rem;">${esc(p.desc)}</p>
      <div class="coupon-code"><span style="flex:1;">${esc(p.code)}</span><button class="mini-btn" data-copy="${esc(p.code)}" title="Copiar código"><i class="fa-solid fa-copy"></i></button></div>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:12px; flex-wrap:wrap;">
        <small style="color:var(--muted);"><i class="fa-regular fa-clock"></i> Hasta ${fmtDateShort(p.expires)}</small>
        <button class="btn btn-accent btn-sm" style="padding:6px 14px; font-size:.78rem;" data-promo="${esc(p.code)}"><i class="fa-solid fa-calendar-check"></i> Usar promo</button>
      </div>
    </article>`
      )
      .join('') || `<div class="empty"><i class="fa-solid fa-tag"></i>No hay promociones vigentes.</div>`;
  $('#conveniosList').innerHTML = DB.convenios
    .map(
      (c) =>
        `<span class="chip" style="font-size:.82rem; text-transform:none; letter-spacing:0; padding:8px 16px;"><i class="fa-solid fa-handshake"></i> ${esc(c)}</span>`
    )
    .join('');
  observeReveals();
}
function copyCode(c) {
  navigator.clipboard?.writeText(c);
  toast(`Código ${c} copiado.`, 'success');
}
/* Delegación de acciones de promoción, cupón y categorías (datos escapados en data-*). */
document.addEventListener('click', (e) => {
  const target = e.target;
  const copyBtn = target.closest('[data-copy], [data-copy-coupon]');
  if (copyBtn) {
    copyCode(copyBtn.dataset.copy || copyBtn.dataset.copyCoupon);
    return;
  }
  const promoBtn = target.closest('[data-promo]');
  if (promoBtn) {
    openAppt('', promoBtn.dataset.promo);
    return;
  }
  const blogCat = target.closest('[data-blog-cat]');
  if (blogCat) setBlogCat(blogCat.dataset.blogCat);
});
let activeBlogCat = 'Todas';
function renderBlog() {
  const today = dISO(0);
  const published = DB.blog.filter((b) => (b.scheduled || b.date) <= today);
  const cats = ['Todas', ...new Set(published.map((b) => b.cat).filter(Boolean))];
  if (!cats.includes(activeBlogCat)) activeBlogCat = 'Todas';
  if ($('#blogCats')) {
    $('#blogCats').innerHTML = cats
      .map((ct) => `<button class="${ct === activeBlogCat ? 'on' : ''}" data-blog-cat="${esc(ct)}">${esc(ct)}</button>`)
      .join('');
  }
  const list = activeBlogCat === 'Todas' ? published : published.filter((b) => b.cat === activeBlogCat);
  $('#blogGrid').innerHTML = list.length
    ? list
        .map(
          (b) => `
    <article class="card blog-card reveal">
      ${b.img ? `<img src="${esc(safeUrl(b.img))}" alt="${esc(b.title)}" loading="lazy">` : ''}
      <div class="bc-body"><span class="chip">${esc(b.cat)}</span>
        <h3 style="font-size:1.05rem; margin:12px 0 8px;">${esc(b.title)}</h3>
        <p style="color:var(--muted); font-size:.88rem; flex:1;">${esc(b.body.replace(/<[^>]+>/g, '').slice(0, 110))}…</p>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:12px;">
          <small style="color:var(--muted);"><i class="fa-regular fa-calendar"></i> ${fmtDateShort(b.date)}</small>
          <button class="btn btn-ghost btn-sm" onclick="openBlog('${b.id}')">Leer más</button>
        </div></div>
    </article>`
        )
        .join('')
    : `<div class="empty" style="grid-column:1/-1;"><i class="fa-solid fa-blog"></i>Aún no hay publicaciones en el blog.</div>`;
  observeReveals();
}
function setBlogCat(cat) {
  activeBlogCat = cat;
  renderBlog();
}
function openBlog(id) {
  const b = DB.blog.find((x) => x.id === id);
  if (!b) return;
  $('#blogModalTitle').textContent = b.title;
  const imgSrc = safeUrl(b.img);
  if (imgSrc) {
    $('#blogModalImg').src = imgSrc;
    $('#blogModalImg').style.display = '';
  } else {
    $('#blogModalImg').removeAttribute('src');
    $('#blogModalImg').style.display = 'none';
  }
  $('#blogModalImg').alt = b.title;
  $('#blogModalBody').innerHTML = esc(b.body);
  openModal('blogModal');
}
function renderFaqs() {
  $('#faqList').innerHTML =
    DB.faqs
      .map(
        (f) => `
    <div class="faq-item"><button class="faq-q" aria-expanded="false">${esc(f.q)} <i class="fa-solid fa-chevron-down"></i></button>
    <div class="faq-a"><div>${esc(f.a)}</div></div></div>`
      )
      .join('') || '<div class="empty">Próximamente se publicarán respuestas a preguntas frecuentes.</div>';
  $$('#faqList .faq-q').forEach((btn) =>
    btn.addEventListener('click', () => {
      const item = btn.parentElement,
        ans = item.querySelector('.faq-a'),
        open = item.classList.contains('open');
      $$('#faqList .faq-item').forEach((i) => {
        i.classList.remove('open');
        i.querySelector('.faq-a').style.maxHeight = '0';
        i.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
      });
      if (!open) {
        item.classList.add('open');
        ans.style.maxHeight = ans.scrollHeight + 'px';
        btn.setAttribute('aria-expanded', 'true');
      }
    })
  );
}
let activeBA = 0;
function selectBA(idx) {
  const list = DB.beforeAfter || [];
  if (!list.length) return;
  activeBA = Math.max(0, Math.min(idx, list.length - 1));
  const item = list[activeBA];
  $('#baBefore').src = safeUrl(item.before);
  $('#baAfter').src = safeUrl(item.after);
  $('#baBefore').alt = item.title + ' — antes';
  $('#baAfter').alt = item.title + ' — después';
  $('#baRange').value = 50;
  $('#baAfter').style.clipPath = 'inset(0 0 0 50%)';
  $('#baLine').style.left = '50%';
  $('#baHandle').style.left = '50%';
  $$('#baCases button').forEach((b, i) => b.classList.toggle('on', i === activeBA));
}
function renderGallery() {
  const list = DB.beforeAfter || [];
  if ($('#baWrap')) $('#baWrap').style.display = list.length ? '' : 'none';
  if ($('#baCases')) {
    $('#baCases').innerHTML =
      list.length > 1
        ? list
            .map(
              (b, i) =>
                `<button class="${i === activeBA ? 'on' : ''}" onclick="selectBA(${i})">${esc(b.title)}</button>`
            )
            .join('')
        : '';
    if (list[activeBA]) {
      $('#baBefore').src = safeUrl(list[activeBA].before);
      $('#baAfter').src = safeUrl(list[activeBA].after);
    }
  }
  $('#galleryGrid').innerHTML =
    DB.gallery
      .map(
        (g, i) =>
          `<img src="${esc(safeUrl(g))}" alt="Galería Colmenares Dental Studio ${i + 1}" loading="lazy" onclick="openGalleryByIdx(${i})">`
      )
      .join('') || '<div class="empty" style="grid-column:1/-1;">Aún no hay imágenes en la galería.</div>';
}
function openLightbox(src, cap) {
  const cleanSrc = safeUrl(src);
  if (!cleanSrc) return;
  $('#lbImg').src = cleanSrc;
  $('#lbCap').textContent = cap || '';
  const lb = $('#lightbox');
  lb.classList.add('open');
  lb.setAttribute('aria-hidden', 'false');
}
function closeLightbox() {
  const lb = $('#lightbox');
  lb.classList.remove('open');
  lb.setAttribute('aria-hidden', 'true');
}
$('#lbClose').addEventListener('click', closeLightbox);
$('#lightbox').addEventListener('click', (e) => {
  if (e.target.id === 'lightbox') closeLightbox();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeLightbox();
});

/* Comparador antes/después */
$('#baRange').addEventListener('input', (e) => {
  const v = e.target.value;
  $('#baAfter').style.clipPath = `inset(0 0 0 ${v}%)`;
  $('#baLine').style.left = v + '%';
  $('#baHandle').style.left = v + '%';
});

/* Contadores + reveal */
let _revealObs = null;
function observeReveals() {
  if (_revealObs) _revealObs.disconnect();
  _revealObs = new IntersectionObserver(
    (entries) =>
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('revealed');
          en.target.querySelectorAll('[data-count]').forEach(runCounter);
          if (en.target.dataset.count) runCounter(en.target);
          _revealObs.unobserve(en.target);
        }
      }),
    { threshold: 0.15 }
  );
  $$('.reveal:not(.revealed)').forEach((el) => _revealObs.observe(el));
}
function runCounter(el) {
  if (el.dataset.done) return;
  el.dataset.done = 1;
  const target = +el.dataset.count,
    t0 = performance.now();
  const step = (t) => {
    const p = Math.min(1, (t - t0) / 1600);
    el.textContent = Math.floor(target * (1 - Math.pow(1 - p, 3))).toLocaleString('es-MX');
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
observeReveals();

/* ---------- Cotizador ---------- */
function renderCotizador() {
  $('#cotService').innerHTML = DB.services
    .filter((service) => Number(service.price) > 0)
    .map((s) => `<option value="${s.id}">${esc(s.name)} — ${money(s.price)}</option>`)
    .join('');
  calcCot();
}
function calcCot() {
  const s = DB.services.find((x) => x.id === $('#cotService').value);
  if (!s) return;
  const qty = Math.max(1, +$('#cotQty').value || 1);
  const code = ($('#cotCoupon').value || '').trim().toUpperCase();
  const c = findValidCoupon(code);
  let total = s.price * qty,
    note = `${money(s.price)} — ${qty} (${s.name})`;
  if (code && !c) note += ' · ⚠️ cupón no válido, vencido o agotado';
  if (c) {
    total = applyDiscount(total, qty, c);
    note += ` · código ${c.code} (${c.fixedPrice !== undefined ? 'tarifa ' + money(c.fixedPrice) : c.pct === 100 ? 'GRATIS' : '−' + c.pct + '%'})`;
  }
  $('#cotTotal').textContent = money(total);
  $('#cotDetail').textContent = note;
}
['cotService', 'cotQty', 'cotCoupon'].forEach((id) => $('#' + id).addEventListener('input', calcCot));
$('#cotBtn').addEventListener('click', () =>
  openAppt($('#cotService').value, $('#cotCoupon').value.trim().toUpperCase())
);

/* ---------- Triage ---------- */
const triageAns = {};
$$('#triageBody .triage-opts').forEach((group) =>
  group.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    group.querySelectorAll('button').forEach((b) => b.classList.remove('sel'));
    btn.classList.add('sel');
    triageAns[group.dataset.q] = +btn.dataset.v;
  })
);
$('#btnTriage').addEventListener('click', () => openModal('triageModal'));
$('#btnTriageResult').addEventListener('click', () => {
  const score = Object.values(triageAns).reduce((a, b) => a + b, 0);
  const box = $('#triageResult');
  if (score >= 4) {
    const urgentTel = String(DB.settings.phone || DB.settings.whatsapp || '').replace(/[^\d+]/g, '');
    const urgentHref = urgentTel ? `tel:${esc(urgentTel)}` : '#contacto';
    box.innerHTML = `<div class="result-box red"><i class="fa-solid fa-triangle-exclamation" style="font-size:2rem;"></i><h3 style="margin:10px 0 6px;">Atención inmediata recomendada</h3><p>Tus síntomas pueden indicar una infección. Te recomendamos acudir hoy mismo o llamar ahora.</p><a class="btn" style="background:#b91c1c; color:#fff;" href="${urgentHref}"><i class="fa-solid fa-phone"></i> ${urgentTel ? 'Llamar ahora' : 'Ir a contacto'}</a></div>`;
  } else if (score >= 2)
    box.innerHTML = `<div class="result-box yellow"><i class="fa-solid fa-clock" style="font-size:2rem;"></i><h3 style="margin:10px 0 6px;">Cita pronto (en 1–3 días)</h3><p>Conviene revisar tu caso esta semana. Agenda tu cita en línea o por WhatsApp.</p><button class="btn" style="background:#92400e; color:#fff;" onclick="closeModal('triageModal'); openAppt()"><i class="fa-solid fa-calendar-check"></i> Agendar cita</button></div>`;
  else
    box.innerHTML = `<div class="result-box green"><i class="fa-solid fa-circle-check" style="font-size:2rem;"></i><h3 style="margin:10px 0 6px;">Cita normal</h3><p>No parece urgente. Agenda una revisión de rutina cuando te convenga.</p><button class="btn" style="background:#065f46; color:#fff;" onclick="closeModal('triageModal'); openAppt()"><i class="fa-solid fa-calendar-check"></i> Agendar cita</button></div>`;
});

/* ---------- Chatbot ---------- */
function chatAdd(text, me) {
  const d = document.createElement('div');
  d.className = 'chat-msg ' + (me ? 'me' : 'bot');
  if (me) {
    d.textContent = String(text ?? '');
  } else {
    // Las respuestas del bot se construyen con HTML controlado y datos escapados.
    d.innerHTML = String(text ?? '');
  }
  $('#chatBody').appendChild(d);
  $('#chatBody').scrollTop = $('#chatBody').scrollHeight;
}
function chatReply(q) {
  const t = (q || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const s = DB.settings;
  const bookCta = `<div style="margin-top:8px;"><button class="btn btn-accent btn-sm" style="padding:6px 14px; font-size:.78rem;" onclick="openAppt()"><i class="fa-solid fa-calendar-check"></i> Agendar cita ahora</button></div>`;
  const customRule = (DB.chatbotRules || []).find((r) =>
    (r.keywords || '')
      .toLowerCase()
      .split(/[\s,]+/)
      .some((k) => k && t.includes(k.normalize('NFD').replace(/[\u0300-\u036f]/g, '')))
  );
  if (customRule) return esc(customRule.reply) + (customRule.bookBtn ? bookCta : '');
  if (/cita|agendar|reservar/.test(t))
    return `¡Claro! Puedes agendar tu cita en línea aquí mismo o por WhatsApp al <b>${esc(s.phone)}</b>.` + bookCta;
  if (/horario|abierto|atienden|cuando/.test(t))
    return `Nuestro horario es:<br>${esc(s.hoursText).replace(/\n/g, '<br>')}` + bookCta;
  if (/precio|costo|cuesta|vale/.test(t)) {
    const clean = DB.services.find((service) => Number(service.price) > 0);
    return clean
      ? `El precio de ${esc(clean.name)} comienza en <b>${money(clean.price)}</b>.` + bookCta
      : 'Los precios están por configurarse. Contacta al consultorio para consultar tarifas.';
  }
  if (/donde|ubicacion|direccion|llegar|mapa/.test(t))
    return `Estamos en <b>${esc(s.address)}</b>. Puedes ver el mapa interactivo en la sección de Contacto.`;
  if (/urgencia|dolor|duele|emergencia/.test(t))
    return `Si tienes dolor intenso, llama al <b>${esc(s.phone)}</b>: reservamos espacios diarios para urgencias.<div style="margin-top:8px;"><button class="btn btn-accent btn-sm" style="padding:6px 14px; font-size:.78rem;" onclick="openModal('triageModal')">Evaluar urgencia</button></div>`;
  if (/hola|buenas|que tal/.test(t))
    return `¡Hola! 👋 Soy el asistente de <b>${esc(s.name)}</b>. Puedo ayudarte con citas, horarios, precios, formas de pago, ubicación y urgencias.`;
  if (/gracias/.test(t)) return `¡Con gusto! 😊 Si necesitas algo más, aquí estoy para ayudarte.`;
  const faq = DB.faqs.find((f) =>
    (f.kw || '')
      .toLowerCase()
      .split(/[\s,]+/)
      .some((k) => k && t.includes(k.normalize('NFD').replace(/[\u0300-\u036f]/g, '')))
  );
  if (faq) return esc(faq.a);
  return (
    `No estoy seguro de entender, pero puedo ayudarte con <b>citas</b>, <b>horarios</b>, <b>precios</b>, <b>pagos</b>, <b>ubicación</b> y <b>urgencias</b>. También puedes escribirnos por WhatsApp al <b>${esc(s.phone)}</b>.` +
    bookCta
  );
}
function renderChatQuick() {
  $('#chatQuick').innerHTML = ['Agendar cita', 'Horarios', 'Precios', 'Ubicación', 'Urgencias']
    .map((q) => `<button onclick="chatAsk('${q}')">${q}</button>`)
    .join('');
}
function chatAsk(q) {
  chatAdd(q, true);
  setTimeout(() => chatAdd(chatReply(q)), 450);
}
$('#chatBtn').addEventListener('click', () => {
  const p = $('#chatPanel');
  p.classList.toggle('open');
  if (p.classList.contains('open') && !$('#chatBody').children.length) {
    renderChatQuick();
    chatAdd(chatReply('hola'));
  }
});
$('#chatClose').addEventListener('click', () => $('#chatPanel').classList.remove('open'));
$('#chatSend').addEventListener('click', () => {
  const v = $('#chatInput').value.trim();
  if (!v) return;
  $('#chatInput').value = '';
  chatAsk(v);
});
$('#chatInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') $('#chatSend').click();
});

/* ---------- Autenticación ---------- */
function pwStrength(p) {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Z]/.test(p)) s++;
  if (/[0-9]/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return s; // 0-4
}
function pwMeter(bar, hint, p) {
  const s = pwStrength(p),
    colors = ['#e5484d', '#e5484d', '#e8a13a', '#7cb342', '#1f9d66'],
    labels = ['Muy débil', 'Débil', 'Regular', 'Buena', 'Fuerte'];
  bar.style.width = (s / 4) * 100 + '%';
  bar.style.background = colors[s];
  if (hint) hint.textContent = p ? `Fortaleza: ${labels[s]}` : 'Mínimo 8 caracteres, con mayúscula, número y símbolo.';
}
$('#regPass').addEventListener('input', (e) => {
  pwMeter($('#regPwBar'), $('#regPwHint'), e.target.value);
  if (e.target.value) fieldValid(e.target, pwStrength(e.target.value) >= 3);
  if ($('#regPass2').value) fieldValid($('#regPass2'), e.target.value === $('#regPass2').value);
});
$('#regName').addEventListener('input', (e) => fieldValid(e.target, e.target.value.trim().length >= 3));
$('#regEmail').addEventListener('input', (e) => fieldValid(e.target, emailOk(e.target.value.trim())));
$('#regPhone').addEventListener('input', (e) => fieldValid(e.target, phoneOk(e.target.value)));
$('#regBirth').addEventListener('change', (e) => fieldValid(e.target, !!e.target.value));
$('#regPass2').addEventListener('input', (e) =>
  fieldValid(e.target, e.target.value === $('#regPass').value && e.target.value.length > 0)
);
$('#loginEmail').addEventListener('blur', (e) => {
  if (e.target.value.trim()) fieldValid(e.target, emailOk(e.target.value.trim()));
});
$('#cfgNewPass')?.addEventListener('input', (e) => pwMeter($('#cfgPwBar'), null, e.target.value));
function fieldValid(input, ok) {
  input.classList.toggle('err', !ok);
  input.closest('.field')?.classList.toggle('invalid', !ok);
  return ok;
}
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const phoneOk = (v) => (v || '').replace(/\D/g, '').length === 10;

$('#initialAdminPass')?.addEventListener('input', (e) =>
  pwMeter($('#initialAdminPwBar'), $('#initialAdminPwHint'), e.target.value)
);
$('#initialAdminForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const error = $('#initialAdminError');
  error.hidden = true;
  const name = $('#initialAdminName').value.trim();
  const email = $('#initialAdminEmail').value.trim().toLowerCase();
  const password = $('#initialAdminPass').value;
  const showError = (message) => {
    error.textContent = message;
    error.hidden = false;
  };
  if (DB.users.some((user) => user.role === 'admin')) {
    showError('Ya existe una cuenta administradora. Recarga la página para iniciar sesión.');
    return;
  }
  if (name.length < 3 || !emailOk(email) || password.length < 8 || pwStrength(password) < 3) {
    showError('Revisa el nombre, el correo y la fortaleza de la contraseña.');
    return;
  }
  if (!passwordCryptoAvailable()) {
    showError('La configuración segura requiere HTTPS o localhost.');
    return;
  }
  if (DB.users.some((user) => user.email.toLowerCase() === email)) {
    showError('Ya existe una cuenta con ese correo.');
    return;
  }
  try {
    const admin = mkUser({ name, email, role: 'admin', pass: '' });
    await setUserPassword(admin, password);
    DB.users.push(admin);
    saveDB();
    completeLogin(admin);
  } catch (error) {
    showError('No se pudo crear el administrador. Verifica que el sitio use HTTPS o localhost.');
  }
});
$('#btnLogin').addEventListener('click', () => openModal('loginModal'));
$('#btnLoginM').addEventListener('click', () => {
  $('#mobileMenu').classList.remove('open');
  openModal('loginModal');
});
$('#btnRegister').addEventListener('click', () => openModal('registerModal'));
$('#btnRegisterM').addEventListener('click', () => {
  $('#mobileMenu').classList.remove('open');
  openModal('registerModal');
});
$('#linkToRegister').addEventListener('click', (e) => {
  e.preventDefault();
  closeModal('loginModal');
  openModal('registerModal');
});
$('#linkToLogin').addEventListener('click', (e) => {
  e.preventDefault();
  closeModal('registerModal');
  openModal('loginModal');
});
$('#linkForgot').addEventListener('click', (e) => {
  e.preventDefault();
  closeModal('loginModal');
  openModal('forgotModal');
});

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('#loginEmail').value.trim().toLowerCase(),
    pass = $('#loginPass').value;
  const err = $('#loginError');
  err.style.display = 'none';
  if (!fieldValid($('#loginEmail'), emailOk(email))) return;
  if (!fieldValid($('#loginPass'), pass.length > 0)) return;
  if (window.DATA_BACKEND === 'supabase') {
    if (!window.dataSupabase) {
      err.textContent = 'No se pudo inicializar la conexión segura. Recarga la página.';
      err.style.display = 'block';
      return;
    }
    try {
      const result = await window.dataSupabase.signInWithPassword(email, pass);
      let user = result?.user || result?.profile || null;
      const authUser = result?.authUser || result?.session?.user || null;
      if (!user && authUser) user = await window.dataSupabase.loadProfileById(authUser.id);
      if (!user) {
        await window.dataSupabase.signOut();
        err.textContent = 'No encontramos un perfil asociado a esta cuenta. Contacta al consultorio.';
        err.style.display = 'block';
        return;
      }
      if (user.suspended) {
        await window.dataSupabase.signOut();
        const untilTxt = user.suspendedUntil
          ? ` hasta el ${new Date(user.suspendedUntil).toLocaleDateString('es-MX')}`
          : '';
        err.textContent = `Tu cuenta está suspendida${untilTxt}. Contacta al consultorio.`;
        err.style.display = 'block';
        return;
      }
      const remember = !!$('#loginRemember').checked;
      closeModal('loginModal');
      completeLogin(user, remember);
    } catch (error) {
      err.textContent = error?.message || 'Correo o contraseña incorrectos.';
      err.style.display = 'block';
    }
    return;
  }
  if (!passwordCryptoAvailable()) {
    err.textContent = 'El inicio de sesión seguro requiere HTTPS o localhost. Abre el sitio con una conexión segura.';
    err.style.display = 'block';
    return;
  }
  const u = DB.users.find((x) => x.email.toLowerCase() === email);
  if (u && u.lockedUntil > Date.now()) {
    err.textContent = `Cuenta bloqueada temporalmente. Intenta de nuevo en ${Math.ceil((u.lockedUntil - Date.now()) / 60000)} min.`;
    err.style.display = 'block';
    return;
  }
  const passwordMatches = u ? await verifyUserPassword(u, pass) : false;
  if (!u || !passwordMatches) {
    if (u) {
      u.failed = (u.failed || 0) + 1;
      const max = DB.settings.security.maxAttempts;
      if (u.failed >= max) {
        u.lockedUntil = Date.now() + DB.settings.security.lockMinutes * 60000;
        u.failed = 0;
        err.textContent = `Demasiados intentos fallidos. Cuenta bloqueada por ${DB.settings.security.lockMinutes} minutos.`;
      } else err.textContent = `Correo o contraseña incorrectos. Intento ${u.failed} de ${max}.`;
    } else err.textContent = 'Correo o contraseña incorrectos.';
    saveDB();
    err.style.display = 'block';
    return;
  }
  if (u.suspended && u.suspendedUntil && u.suspendedUntil <= Date.now()) {
    u.suspended = false;
    u.suspendedUntil = 0;
    saveDB();
  }
  if (u.suspended) {
    const untilTxt = u.suspendedUntil ? ` hasta el ${new Date(u.suspendedUntil).toLocaleDateString('es-MX')}` : '';
    err.textContent = `Tu cuenta está suspendida${untilTxt}. Contacta al consultorio.`;
    err.style.display = 'block';
    return;
  }
  const remember = !!$('#loginRemember').checked;
  u.failed = 0;
  u.lastLogin = Date.now();
  saveDB();
  closeModal('loginModal');
  if (u.role === 'admin' && DB.settings.security.twoFactor) {
    pending2FA = {
      user: u,
      remember,
      code: randomCode(6),
      attempts: 0,
      expiresAt: Date.now() + 5 * 60 * 1000,
    };
    $('#twoFaInput').value = '';
    const codeEl = $('#twoFaCode');
    // Sin servidor de correo/SMS en esta instalación local, el código se muestra en pantalla.
    // En un despliegue con backend esto debe enviarse fuera de banda y no mostrarse.
    if (codeEl) codeEl.textContent = pending2FA.code;
    openModal('twoFaModal');
    return;
  }
  completeLogin(u, remember);
});
let pending2FA = null;
let pendingPasswordRecovery = false;
$('#btnTwoFaOk').addEventListener('click', () => {
  if (!pending2FA) return;
  if (Date.now() > pending2FA.expiresAt) {
    pending2FA = null;
    closeModal('twoFaModal');
    toast('El código de verificación expiró. Inicia sesión de nuevo.', 'warn');
    return;
  }
  if ($('#twoFaInput').value.trim() === pending2FA.code) {
    const { user, remember } = pending2FA;
    pending2FA = null;
    closeModal('twoFaModal');
    completeLogin(user, remember);
    return;
  }
  pending2FA.attempts += 1;
  if (pending2FA.attempts >= 3) {
    pending2FA = null;
    closeModal('twoFaModal');
    toast('Demasiados intentos fallidos. Inicia sesión de nuevo.', 'error');
    return;
  }
  toast('Código incorrecto. Inténtalo de nuevo.', 'error');
});
$('#btnTwoFaCancel').addEventListener('click', () => {
  pending2FA = null;
  closeModal('twoFaModal');
});

$('#registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('#regName').value.trim(),
    email = $('#regEmail').value.trim().toLowerCase(),
    phone = $('#regPhone').value.trim(),
    birth = $('#regBirth').value,
    p1 = $('#regPass').value,
    p2 = $('#regPass2').value,
    ref = $('#regRef').value.trim().toUpperCase();
  const err = $('#regError');
  err.style.display = 'none';
  let ok = true;
  ok = fieldValid($('#regName'), name.length >= 3) && ok;
  ok = fieldValid($('#regEmail'), emailOk(email)) && ok;
  ok = fieldValid($('#regPhone'), phoneOk(phone)) && ok;
  ok = fieldValid($('#regBirth'), !!birth) && ok;
  if (birth) {
    const birthDate = new Date(birth + 'T12:00:00');
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    if (
      today.getMonth() < birthDate.getMonth() ||
      (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())
    )
      age -= 1;
    ok = fieldValid($('#regBirth'), age >= 13) && ok;
  }
  ok = fieldValid($('#regPass'), pwStrength(p1) >= 3) && ok;
  ok = fieldValid($('#regPass2'), p1 === p2 && p2.length > 0) && ok;
  if (!ok) return;
  if (!$('#regPrivacy').checked) {
    err.textContent = 'Debes aceptar el aviso de privacidad.';
    err.style.display = 'block';
    return;
  }
  if (window.DATA_BACKEND === 'supabase') {
    if (!window.dataSupabase) {
      err.textContent = 'No se pudo inicializar la conexión segura. Recarga la página.';
      err.style.display = 'block';
      return;
    }
    try {
      const {
        user: authUser,
        session: authSession,
        needsEmailConfirmation,
      } = await window.dataSupabase.signUp({
        name,
        email,
        password: p1,
        phone,
        birth,
        referralCode: ref || null,
      });
      if (!authUser) {
        err.textContent = 'No se pudo crear la cuenta. Inténtalo de nuevo.';
        err.style.display = 'block';
        return;
      }
      if (needsEmailConfirmation || !authSession) {
        closeModal('registerModal');
        toast(
          '¡Cuenta creada! Revisa tu correo para confirmar el registro y luego inicia sesión.',
          'success',
          'fa-envelope'
        );
        return;
      }
      const { user } = await window.dataSupabase.completeRegistration(authUser.id, {
        name,
        phone,
        birth,
        referralCode: ref || null,
      });
      if (!user) {
        err.textContent = 'La cuenta se creó, pero no pudimos cargar tu perfil. Inicia sesión de nuevo.';
        err.style.display = 'block';
        return;
      }
      closeModal('registerModal');
      toast('¡Cuenta creada! Bienvenido(a) a Colmenares Dental Studio.', 'success');
      completeLogin(user);
    } catch (error) {
      err.textContent = error?.message || 'No se pudo completar el registro.';
      err.style.display = 'block';
    }
    return;
  }
  if (DB.users.some((u) => u.email.toLowerCase() === email)) {
    err.textContent = 'Ya existe una cuenta con ese correo.';
    err.style.display = 'block';
    return;
  }
  const u = mkUser({
    name,
    email,
    pass: '',
    phone,
    birth,
    referralCode:
      name
        .split(' ')[0]
        .toUpperCase()
        .replace(/[^A-Z]/g, '') + Math.floor(100 + Math.random() * 900),
  });
  await setUserPassword(u, p1);
  if (ref) {
    const refUser = DB.users.find((x) => x.referralCode === ref);
    if (refUser && refUser.id !== u.id) {
      refUser.referrals.push({ name, date: Date.now(), reward: DB.settings.referral.reward });
      u.coupons.push({ code: 'REFERIDO10', pct: 10, expires: dISO(60), used: false });
      notify(
        refUser.id,
        `¡Nuevo referido! ${name} se registró con tu código. Ganaste ${DB.settings.referral.reward}.`,
        'fa-user-group'
      );
    }
  }
  DB.users.push(u);
  saveDB();
  log('Nuevo registro: ' + name);
  closeModal('registerModal');
  toast('¡Cuenta creada! Bienvenido(a) a Colmenares Dental Studio.', 'success');
  completeLogin(u);
});

let forgotCode = null;
$('#forgotForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('#forgotEmail').value.trim().toLowerCase();
  if (!emailOk(email)) {
    toast('Ingresa un correo válido.', 'error');
    return;
  }
  if (window.DATA_BACKEND === 'supabase') {
    if (!window.dataSupabase?.resetPasswordForEmail) {
      toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
      return;
    }
    const submitBtn = e.target.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      await window.dataSupabase.resetPasswordForEmail(email);
      closeModal('forgotModal');
      toast(
        'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.',
        'success',
        'fa-envelope'
      );
    } catch (error) {
      toast(error?.message || 'No se pudo enviar el correo de recuperación.', 'error');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
    return;
  }
  const exists = DB.users.some((u) => u.email.toLowerCase() === email);
  // Respuesta uniforme para no revelar qué correos están registrados (enumeración de usuarios).
  if (!exists || !DEMO_MODE) {
    toast('Si el correo está registrado, recibirás instrucciones para restablecer tu contraseña.', 'info');
    return;
  }
  forgotCode = randomCode(6);
  $('#forgotCode').textContent = forgotCode;
  $('#forgotUsername').value = email;
  $('#forgotResetForm').style.display = 'block';
  toast('Modo demo: código de verificación generado en pantalla.', 'info');
});
$('#forgotResetForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const np = $('#forgotNewPass').value;
  if (pwStrength(np) < 3) {
    toast('La contraseña debe ser más fuerte.', 'error');
    return;
  }
  if (window.DATA_BACKEND === 'supabase') {
    if (!window.dataSupabase?.updatePassword) {
      toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
      return;
    }
    try {
      await window.dataSupabase.updatePassword(np);
      $('#forgotResetForm').reset();
      $('#forgotResetForm').style.display = 'none';
      closeModal('forgotModal');
      toast('Contraseña actualizada. Ya puedes iniciar sesión.', 'success');
    } catch (error) {
      toast(error?.message || 'No se pudo actualizar la contraseña.', 'error');
    }
    return;
  }
  if ($('#forgotCodeInput').value.trim() !== forgotCode) {
    toast('Código incorrecto.', 'error');
    return;
  }
  const u = DB.users.find((x) => x.email.toLowerCase() === $('#forgotEmail').value.trim().toLowerCase());
  if (!u) {
    toast('No encontramos una cuenta con ese correo.', 'error');
    return;
  }
  await setUserPassword(u, np);
  saveDB();
  forgotCode = null;
  $('#forgotResetForm').reset();
  $('#forgotResetForm').style.display = 'none';
  closeModal('forgotModal');
  toast('Contraseña actualizada. Ya puedes iniciar sesión.', 'success');
});

async function loadSupabaseNotifications() {
  if (window.DATA_BACKEND !== 'supabase' || !currentUser) return;
  if (!window.dataSupabase?.listMyNotifications) return;
  try {
    const rows = await window.dataSupabase.listMyNotifications(currentUser.id);
    if (currentUser && Array.isArray(rows)) {
      DB.notifications = rows;
      renderNotifs();
    }
  } catch (error) {
    console.warn('No se pudieron cargar las notificaciones de Supabase:', error);
  }
}
function completeLogin(u, remember = true) {
  setSession(u, remember);
  currentUser = u;
  supabaseApptsLoadedFor = null;
  supabaseMyReviewsLoadedFor = null;
  supabaseReviewsLoaded = false;
  updateNav();
  renderNotifs();
  loadSupabaseNotifications();
  log(`Inicio de sesión: ${u.name} (${u.role})`);
  toast(`Bienvenido(a), ${u.name.split(' ')[0]}.`, 'success');
  if (u.role === 'admin') {
    showView('admin');
    renderAdmin('dashboard');
  } else if (u.role === 'moderador') {
    showView('mod');
    renderMod('dashboard');
  } else {
    showView('patient');
    renderPatient();
    checkPendingSurvey();
  }
  checkReminders();
}
function requireRole(roles) {
  const allowed = Array.isArray(roles) ? roles : [roles];
  if (!currentUser || !allowed.includes(currentUser.role)) {
    toast('No tienes permiso para acceder a esta sección.', 'error');
    return false;
  }
  return true;
}
function guardRole(roles) {
  return requireRole(roles);
}
function ensureAdminAction() {
  if (currentUser?.role === 'admin') return true;
  toast('Esta acción es solo para administradores.', 'error');
  return false;
}
function ensureStaffAction() {
  if (['admin', 'moderador'].includes(currentUser?.role)) return true;
  toast('Esta acción es solo para el equipo de moderación.', 'error');
  return false;
}
function isSupabaseBackend() {
  return window.DATA_BACKEND === 'supabase';
}
function warnLocalOnly(featureName) {
  if (!isSupabaseBackend()) return false;
  toast(
    `${featureName || 'Esta acción'} todavía no se guarda en Supabase; los cambios solo aplican en este dispositivo y se perderán al recargar.`,
    'warn'
  );
  return true;
}
function checkPendingSurvey() {
  if (!currentUser || currentUser.role !== 'paciente') return;
  const pending = DB.appointments.find(
    (a) => a.userId === currentUser.id && a.status === 'completada' && !a.survey && !a.surveyDismissed
  );
  if (pending)
    setTimeout(() => {
      if (currentUser && !$('#surveyModal').classList.contains('open')) openSurvey(pending.id);
    }, 900);
}
function logout(expired) {
  if (window.DATA_BACKEND === 'supabase') {
    try {
      void Promise.resolve(window.dataSupabase?.signOut?.()).catch(() => {});
    } catch (e) {}
    DB.appointments = [];
    supabaseApptsLoadedFor = null;
    supabaseDayAppts = [];
    supabaseDayApptsKey = '';
    supabaseReviewsLoaded = false;
    supabaseMyReviewsLoadedFor = null;
    DB.reviews = [];
    DB.comments = [];
  }
  clearSession();
  currentUser = null;
  updateNav();
  showView('public');
  try {
    history.replaceState({ protected: false }, '', location.pathname + location.search);
  } catch (e) {}
  if (!expired) toast('Sesión cerrada. ¡Hasta pronto!', 'info');
}
$('#menuLogout').addEventListener('click', (e) => {
  e.preventDefault();
  logout();
});
function updateNav() {
  const u = currentUser;
  $('#navAuthArea').style.display = u ? 'none' : 'flex';
  $('#navUserArea').style.display = u ? '' : 'none';
  $('#notifWrap').style.display = u ? '' : 'none';
  if (u) {
    $('#userChipImg').src = avatarFor(u);
    $('#userChipName').textContent = u.name.split(' ')[0];
    $('#userChipRole').textContent =
      u.role === 'admin' ? 'Administrador' : u.role === 'moderador' ? 'Moderador' : 'Paciente';
    $('#menuPanel').style.display = u.role === 'paciente' ? 'none' : 'flex';
  }
}
$('#userChip').addEventListener('click', (e) => {
  e.stopPropagation();
  $('#userMenu').classList.toggle('open');
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('#navUserArea')) $('#userMenu').classList.remove('open');
  if (!e.target.closest('#notifWrap')) $('#notifPanel').classList.remove('open');
});
$('#menuProfile').addEventListener('click', (e) => {
  e.preventDefault();
  if (!currentUser) return;
  if (currentUser.role === 'paciente') {
    showView('patient');
    renderPatient();
  } else openPanel();
});
$('#menuAppointments').addEventListener('click', (e) => {
  e.preventDefault();
  if (!currentUser) return;
  if (currentUser.role === 'paciente') {
    showView('patient');
    renderPatient();
    switchPTab('citas');
  } else openPanel();
});
$('#menuSettings').addEventListener('click', (e) => {
  e.preventDefault();
  if (!currentUser) return;
  if (currentUser.role === 'paciente') {
    showView('patient');
    renderPatient();
    switchPTab('configuracion');
  } else openPanel();
});
$('#menuPanel').addEventListener('click', (e) => {
  e.preventDefault();
  openPanel();
});
function openPanel() {
  if (!currentUser) return;
  if (currentUser.role === 'admin') {
    showView('admin');
    renderAdmin('dashboard');
  } else if (currentUser.role === 'moderador') {
    showView('mod');
    renderMod('dashboard');
  }
}
$('#notifBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  renderNotifs();
  $('#notifPanel').classList.toggle('open');
});
function renderNotifs() {
  if (!currentUser) return;
  const list = DB.notifications.filter((n) => n.userId === currentUser.id).slice(0, 20);
  const unread = list.filter((n) => !n.read).length;
  const badge = $('#notifCount');
  badge.textContent = unread;
  badge.style.display = unread ? 'flex' : 'none';
  $('#notifPanel').innerHTML =
    `<div style="padding:10px 12px; font-weight:700; display:flex; justify-content:space-between; align-items:center;">Notificaciones <button class="mini-btn" id="notifAllRead" title="Marcar todas como leídas"><i class="fa-solid fa-check-double"></i></button></div>` +
    (list.length
      ? list
          .map((n) => {
            const ap = n.apptId ? DB.appointments.find((x) => x.id === n.apptId) : null;
            const canAct = ap && ['pendiente', 'confirmada'].includes(ap.status);
            const canConfirm = canAct && ap.status === 'pendiente' && window.DATA_BACKEND !== 'supabase';
            const canRescheduleNotif = canAct && (ap.status === 'pendiente' || window.DATA_BACKEND !== 'supabase');
            const waTxt = ap
              ? `Hola, soy ${ap.name}. Confirmo mi cita de ${ap.service} el ${fmtDate(ap.date)} a las ${ap.time} h.`
              : 'Hola, quiero confirmar/reprogramar mi cita';
            return `<div class="notif-item" style="${n.read ? 'opacity:.6' : ''}"><span class="ni-ic"><i class="fa-solid ${esc(n.icon)}"></i></span><div style="flex:1;">${esc(n.text)}<small>${timeAgo(n.ts)}</small>${canAct ? `<div style="margin-top:6px; display:flex; gap:5px; flex-wrap:wrap;">${canConfirm ? `<button class="btn btn-primary btn-sm" style="padding:4px 10px; font-size:.72rem;" data-appt-confirm="${esc(ap.id)}" data-notif-id="${esc(n.id)}">Confirmar</button>` : ''}${canRescheduleNotif ? `<button class="btn btn-ghost btn-sm" style="padding:4px 10px; font-size:.72rem;" data-appt-reschedule="${esc(ap.id)}">Reprogramar</button>` : ''}<a class="btn btn-sm" style="background:#25d366; color:#fff; padding:4px 10px; font-size:.72rem;" href="https://wa.me/${DB.settings.whatsapp}?text=${encodeURIComponent(waTxt)}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> WA</a></div>` : ''}</div></div>`;
          })
          .join('')
      : `<div class="empty" style="padding:24px;"><i class="fa-regular fa-bell"></i>No tienes notificaciones.</div>`);
  $('#notifAllRead')?.addEventListener('click', () => {
    const ids = DB.notifications.filter((n) => n.userId === currentUser.id && !n.read).map((n) => n.id);
    DB.notifications.forEach((n) => {
      if (n.userId === currentUser.id) n.read = true;
    });
    saveDB();
    renderNotifs();
    if (window.DATA_BACKEND === 'supabase' && ids.length && window.dataSupabase?.markNotificationsRead) {
      window.dataSupabase
        .markNotificationsRead(ids)
        .catch((error) => {
          console.warn('No se pudieron marcar las notificaciones como leídas:', error);
        });
    }
  });
}
function patientConfirmAppt(apptId, notifId) {
  if (window.DATA_BACKEND === 'supabase') {
    toast(
      'La confirmación de asistencia con Supabase la gestiona el consultorio; puedes usar WhatsApp para confirmar o reprogramar.',
      'info'
    );
    return;
  }
  const a = DB.appointments.find((x) => x.id === apptId);
  if (!a) return;
  a.status = 'confirmada';
  const n = DB.notifications.find((x) => x.id === notifId);
  if (n) n.read = true;
  saveDB();
  renderNotifs();
  if (currentUser?.role === 'paciente') renderPatient();
  else refreshApptViews();
  toast('¡Asistencia confirmada! Te esperamos.', 'success');
}
/* Delegación para las acciones de la campanita de notificaciones */
document.addEventListener('click', (e) => {
  const confirmBtn = e.target.closest('[data-appt-confirm]');
  if (confirmBtn) {
    patientConfirmAppt(confirmBtn.dataset.apptConfirm, confirmBtn.dataset.notifId);
    return;
  }
  const reschedBtn = e.target.closest('[data-appt-reschedule]');
  if (reschedBtn) {
    $('#notifPanel').classList.remove('open');
    rescheduleAppt(reschedBtn.dataset.apptReschedule);
  }
});

/* ---------- Router de vistas ---------- */
function showView(v) {
  if (
    (v === 'admin' || v === 'mod') &&
    (!currentUser ||
      (v === 'admin' && currentUser.role !== 'admin') ||
      (v === 'mod' && !['admin', 'moderador'].includes(currentUser.role)))
  ) {
    log('Bloqueado acceso directo a vista protegida');
    v = 'public';
  }
  const maint = v !== 'setup' && DB.settings.maintenance && (!currentUser || currentUser.role !== 'admin');
  $('#setupView').style.display = v === 'setup' ? '' : 'none';
  document.body.classList.toggle('first-run', v === 'setup');
  $('#maintenanceView').style.display = maint ? 'block' : 'none';
  $('#publicView').style.display = v === 'public' && !maint ? '' : 'none';
  $('#patientView').style.display = v === 'patient' && !maint ? '' : 'none';
  $('#visitorView').style.display = v === 'visitor' ? '' : 'none';
  $('#modView').style.display = v === 'mod' && !maint ? '' : 'none';
  $('#adminView').style.display = v === 'admin' && !maint ? '' : 'none';
  $('#footer').style.display = v === 'public' && !maint ? '' : 'none';
  $('#navbar').style.display = v === 'setup' ? 'none' : '';
  document.body.classList.toggle('panel-active', !maint && (v === 'admin' || v === 'mod'));
  // Evita IDs duplicados entre paneles al alternar entre moderación y administración
  if (v === 'mod' && currentUser?.role === 'admin') $('#adminContent').innerHTML = '';
  if (v === 'admin') $('#modContent').innerHTML = '';
  window.scrollTo({ top: 0 });
}
$('#logoLink').addEventListener('click', (e) => {
  e.preventDefault();
  showView('public');
  setTimeout(() => $('#inicio').scrollIntoView({ behavior: 'smooth' }), 50);
});
const mobileMenu = $('#mobileMenu'),
  hamburger = $('#hamburger');
function setMobileMenu(open) {
  mobileMenu.classList.toggle('open', open);
  mobileMenu.setAttribute('aria-hidden', String(!open));
  hamburger.setAttribute('aria-expanded', String(open));
  hamburger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
}
$$('#navLinks a, #mobileMenu a').forEach((a) =>
  a.addEventListener('click', (e) => {
    if (a.getAttribute('href')?.startsWith('#')) showView('public');
    setMobileMenu(false);
  })
);
hamburger.addEventListener('click', () => setMobileMenu(!mobileMenu.classList.contains('open')));
document.addEventListener('click', (e) => {
  if (!mobileMenu.contains(e.target) && !hamburger.contains(e.target)) setMobileMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') setMobileMenu(false);
});
$('#btnBookNav').addEventListener('click', () => openAppt());
$('#btnBookNavM').addEventListener('click', () => {
  setMobileMenu(false);
  openAppt();
});
$('#btnHeroBook').addEventListener('click', () => openAppt());
window.addEventListener('scroll', () => {
  $('#navbar').classList.toggle('scrolled', scrollY > 30);
  $('#topFloat').classList.toggle('show', scrollY > 600);
  if ($('#publicView').style.display !== 'none') {
    const pos = scrollY + 130;
    let activeId = 'inicio';
    ['inicio', 'servicios', 'nosotros', 'galeria', 'testimonios', 'blog', 'contacto'].forEach((id) => {
      const el = document.getElementById(id);
      if (el && el.style.display !== 'none' && el.offsetTop <= pos) activeId = id;
    });
    $$('#navLinks a').forEach((a) => a.classList.toggle('active', a.dataset.nav === activeId));
  }
});
$('#topFloat').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

/* ---------- Accesibilidad ---------- */
let fontSize = Math.min(22, Math.max(13, +(localStorage.getItem('cds_a11y_font') || DB.settings.fonts.size)));
const savedContrast = localStorage.getItem('cds_a11y_contrast') === '1';
const savedAnimation = localStorage.getItem('cds_a11y_animation') === '1';
document.documentElement.style.setProperty('--fs', fontSize + 'px');
document.body.classList.toggle('hc', savedContrast);
document.body.classList.toggle('no-anim', savedAnimation);
$('#a11yContrast').classList.toggle('active', savedContrast);
$('#a11yAnim').classList.toggle('active', savedAnimation);
function setA11yMenu(open) {
  $('#a11yBar').classList.toggle('open', open);
  $('#a11yToggle').classList.toggle('open', open);
  $('#a11yToggle').setAttribute('aria-expanded', open ? 'true' : 'false');
  localStorage.setItem('cds_a11y_open', open ? '1' : '0');
}
$('#a11yToggle').addEventListener('click', () => setA11yMenu(!$('#a11yBar').classList.contains('open')));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') setA11yMenu(false);
});
setA11yMenu(localStorage.getItem('cds_a11y_open') === '1');
$('#a11yFontPlus').addEventListener('click', () => {
  fontSize = Math.min(22, fontSize + 1);
  document.documentElement.style.setProperty('--fs', fontSize + 'px');
  localStorage.setItem('cds_a11y_font', String(fontSize));
});
$('#a11yFontMinus').addEventListener('click', () => {
  fontSize = Math.max(13, fontSize - 1);
  document.documentElement.style.setProperty('--fs', fontSize + 'px');
  localStorage.setItem('cds_a11y_font', String(fontSize));
});
$('#a11yContrast').addEventListener('click', (e) => {
  document.body.classList.toggle('hc');
  e.currentTarget.classList.toggle('active');
  localStorage.setItem('cds_a11y_contrast', document.body.classList.contains('hc') ? '1' : '0');
});
$('#a11yAnim').addEventListener('click', (e) => {
  document.body.classList.toggle('no-anim');
  e.currentTarget.classList.toggle('active');
  localStorage.setItem('cds_a11y_animation', document.body.classList.contains('no-anim') ? '1' : '0');
});
$('#a11yReset').addEventListener('click', () => {
  fontSize = DB.settings.fonts.size;
  document.documentElement.style.setProperty('--fs', fontSize + 'px');
  document.body.classList.remove('hc', 'no-anim');
  $('#a11yContrast').classList.remove('active');
  $('#a11yAnim').classList.remove('active');
  ['cds_a11y_font', 'cds_a11y_contrast', 'cds_a11y_animation'].forEach((key) => localStorage.removeItem(key));
  if (DB.settings.animations === false) document.body.classList.add('no-anim');
  toast('Accesibilidad restablecida.', 'success');
});
setInterval(() => {
  const c = $('#a11yClock');
  if (!c) return;
  try {
    c.textContent = new Date().toLocaleString('es-MX', {
      timeZone: DB.settings.timezone || 'America/Mexico_City',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch (e) {
    c.textContent = new Date().toLocaleString('es-MX', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}, 1000);

/* ---------- Cookies, contacto, legales ---------- */
function setCookiePreference(value) {
  try {
    localStorage.setItem('cds_cookies', value);
  } catch (e) {}
  const banner = $('#cookieBanner');
  if (banner) {
    banner.classList.remove('show');
    banner.setAttribute('aria-hidden', 'true');
  }
  document.body.classList.remove('banner-collapse');
}
if (!localStorage.getItem('cds_cookies')) {
  window.setTimeout(() => {
    const banner = $('#cookieBanner');
    if (!banner || localStorage.getItem('cds_cookies')) return;
    banner.classList.add('show');
    banner.setAttribute('aria-hidden', 'false');
    document.body.classList.add('banner-collapse');
  }, 2500);
} else {
  document.body.classList.remove('banner-collapse');
}
$('#cookieAccept').addEventListener('click', () => setCookiePreference('1'));
$('#cookieReject').addEventListener('click', () => setCookiePreference('0'));
$('#contactForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('#cfName').value.trim();
  const phone = $('#cfPhone').value.trim();
  const text = $('#cfMsg').value.trim();
  if (name.length < 2 || !phoneOk(phone) || text.length < 5) {
    toast('Completa tu nombre, un teléfono de 10 dígitos y un mensaje.', 'warn');
    return;
  }
  if (window.DATA_BACKEND === 'supabase') {
    if (!window.dataSupabase) {
      toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
      return;
    }
    try {
      await window.dataSupabase.insertContactMessage({
        name,
        phone,
        text,
        senderId: currentUser?.id || null,
      });
      e.target.reset();
      toast('Mensaje enviado. Te responderemos muy pronto.', 'success');
    } catch (error) {
      console.error('No se pudo enviar el mensaje:', error);
      toast(error?.message || 'No se pudo enviar el mensaje. Inténtalo de nuevo.', 'error');
    }
    return;
  }
  DB.messages.unshift({
    id: uid(),
    name: $('#cfName').value.trim(),
    phone: $('#cfPhone').value.trim(),
    text: $('#cfMsg').value.trim(),
    read: false,
    archived: false,
    ts: Date.now(),
  });
  saveDB();
  e.target.reset();
  toast('Mensaje enviado. Te responderemos muy pronto.', 'success');
});
function openLegal(kind) {
  $('#legalTitle').textContent = kind === 'privacy' ? 'Aviso de privacidad' : 'Términos y condiciones';
  $('#legalBody').textContent = DB.settings.legal[kind];
  openModal('legalModal');
}
$('#linkPrivacy').addEventListener('click', (e) => {
  e.preventDefault();
  openLegal('privacy');
});
$('#linkTerms').addEventListener('click', (e) => {
  e.preventDefault();
  openLegal('terms');
});
$('#cookiePrivacyLink').addEventListener('click', (e) => {
  e.preventDefault();
  openLegal('privacy');
});
$('#regPrivacyLink').addEventListener('click', (e) => {
  e.preventDefault();
  openLegal('privacy');
});
$('#yearNow').textContent = new Date().getFullYear();

/* ---------- Recordatorios 24 h antes ---------- */
function checkReminders() {
  if (!currentUser) return;
  const tomorrow = dISO(1);
  DB.appointments
    .filter((a) => a.userId === currentUser.id && a.date === tomorrow && ['pendiente', 'confirmada'].includes(a.status))
    .forEach((a) => {
      if (!DB.notifications.some((n) => n.apptId === a.id && n.text.includes('Recordatorio'))) {
        notify(
          currentUser.id,
          `Recordatorio: tienes cita de ${a.service} mañana a las ${a.time}. Confirma o reprograma por WhatsApp.`,
          'fa-calendar-clock',
          a.id
        );
      }
    });
}
setInterval(checkReminders, 5 * 60 * 1000);

/* ---------- Imágenes: compresión y recorte ---------- */
function compressImage(file, max = 960, q = 0.78) {
  const maxKB = DB?.settings?.profile?.maxImgKB || 500;
  return new Promise((res, rej) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, c.width, c.height);
      let quality = q,
        out = c.toDataURL('image/jpeg', quality);
      while ((out.length * 0.75) / 1024 > maxKB && quality > 0.32) {
        quality -= 0.1;
        out = c.toDataURL('image/jpeg', quality);
      }
      URL.revokeObjectURL(url);
      res(out);
    };
    img.onerror = rej;
    img.src = url;
  });
}
let filePurpose = null,
  fileCb = null;
function pickFile(purpose, cb) {
  filePurpose = purpose;
  fileCb = cb;
  $('#fileInput').value = '';
  $('#fileInput').click();
}
function uploadToInput(inputId, max = 1000) {
  pickFile('custom', async (data) => {
    const el = document.getElementById(inputId);
    if (!el) return;
    if (window.DATA_BACKEND === 'supabase') {
      if (!window.dataSupabase?.uploadGalleryImage) {
        toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
        return;
      }
      try {
        const uploaded = await window.dataSupabase.uploadGalleryImage(data, inputId);
        el.value = uploaded?.url || '';
        toast('Imagen subida al servidor.', 'success');
      } catch (error) {
        console.error('No se pudo subir la imagen a Supabase Storage:', error);
        toast('No se pudo subir la imagen: ' + (error?.message || 'inténtalo de nuevo.'), 'error');
      }
      return;
    }
    el.value = data;
    toast('Imagen cargada y comprimida.', 'success');
  });
}
$('#fileInput').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  if (!/^image\/(?:jpeg|png|webp|gif)$/.test(f.type)) {
    toast('Selecciona una imagen JPG, PNG, WebP o GIF válida.', 'error');
    e.target.value = '';
    return;
  }
  if (f.size > 10 * 1024 * 1024) {
    toast('La imagen es demasiado grande (máx. 10 MB antes de comprimir).', 'error');
    return;
  }
  try {
    const data = await compressImage(f, filePurpose === 'cover' ? 1600 : 1400);
    if (filePurpose === 'avatar' || filePurpose === 'cover') startCrop(filePurpose, data);
    else if (fileCb) fileCb(data);
  } catch (err) {
    toast('No se pudo procesar la imagen.', 'error');
  }
});
/* Recorte con arrastre, zoom y galería de predeterminadas */
let crop = { kind: null, scale: 1, base: 1, x: 0, y: 0, dragging: false, sx: 0, sy: 0 };
function cropBoxSize() {
  const box = $('#cropBox');
  return { box, bw: box.clientWidth, bh: box.clientHeight };
}
function clampCropPosition() {
  const img = $('#cropImg');
  const { bw, bh } = cropBoxSize();
  const iw = img.naturalWidth * crop.scale;
  const ih = img.naturalHeight * crop.scale;
  if (!iw || !ih) return;
  crop.x = Math.min(0, Math.max(bw - iw, crop.x));
  crop.y = Math.min(0, Math.max(bh - ih, crop.y));
}
function centerCrop() {
  const img = $('#cropImg');
  const { bw, bh } = cropBoxSize();
  crop.x = (bw - img.naturalWidth * crop.scale) / 2;
  crop.y = (bh - img.naturalHeight * crop.scale) / 2;
  positionCrop();
}
function startCrop(kind, dataUrl) {
  crop.kind = kind;
  crop.x = 0;
  crop.y = 0;
  crop.scale = 1;
  $('#cropZoom').value = 1;
  $('#cropTitle').textContent = kind === 'avatar' ? 'Cambiar foto de perfil' : 'Cambiar foto de portada';
  const box = $('#cropBox');
  box.classList.toggle('is-avatar', kind === 'avatar');
  box.classList.toggle('is-cover', kind === 'cover');
  $('#cropHint').textContent =
    kind === 'avatar'
      ? 'Arrastra y haz zoom para encuadrar tu foto dentro del círculo.'
      : 'Arrastra y haz zoom para encuadrar tu portada panorámica (16:9).';
  const list =
    kind === 'avatar'
      ? DB.settings.profile.presetAvatars || (DEMO_MODE ? DEFAULT_AVATARS : [])
      : DB.settings.profile.presetCovers || (DEMO_MODE ? DEFAULT_COVERS : []);
  const w = kind === 'avatar' ? '56px' : '92px';
  const br = kind === 'avatar' ? '50%' : '10px';
  $('#cropPresets').innerHTML = list.length
    ? `<p style="font-size:.82rem; color:var(--muted); margin:0 0 8px;">O elige una predeterminada del consultorio:</p><div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;">${list.map((p, i) => `<img src="${esc(p)}" alt="Predeterminada" data-preset-idx="${i}" style="width:${w}; height:56px; object-fit:cover; border-radius:${br}; cursor:pointer; border:2px solid var(--border); transition:.15s;">`).join('')}</div>`
    : '';
  const editorWrap = $('#cropEditorWrap');
  const preview = $('#cropResultPreview');
  if (preview) preview.hidden = true;
  const qualityWarning = $('#cropQualityWarning');
  if (qualityWarning) {
    qualityWarning.textContent = '';
    qualityWarning.hidden = true;
  }
  if (dataUrl) {
    editorWrap.style.display = 'block';
    const img = $('#cropImg');
    img.onload = () => {
      layoutCrop();
      centerCrop();
    };
    img.src = dataUrl;
    if (img.complete && img.naturalWidth)
      requestAnimationFrame(() => {
        layoutCrop();
        centerCrop();
      });
  } else {
    editorWrap.style.display = 'none';
  }
  openModal('cropModal');
}
document.addEventListener('click', (e) => {
  const preset = e.target.closest('#cropPresets [data-preset-idx]');
  if (preset)
    applyPreset(
      (crop.kind === 'avatar'
        ? DB.settings.profile.presetAvatars || (DEMO_MODE ? DEFAULT_AVATARS : [])
        : DB.settings.profile.presetCovers || (DEMO_MODE ? DEFAULT_COVERS : []))[+preset.dataset.presetIdx]
    );
});
$('#btnCropUpload').addEventListener('click', () => pickFile(crop.kind || 'avatar'));
function applyPreset(p) {
  if (!currentUser) return;
  const kind = crop.kind === 'avatar' ? 'avatar' : 'cover';
  const finish = (url) => {
    if (kind === 'avatar') currentUser.avatar = url;
    else currentUser.cover = url;
    saveDB();
    closeModal('cropModal');
    renderPatient();
    updateNav();
    toast('Imagen actualizada.', 'success');
  };
  if (window.DATA_BACKEND === 'supabase' && p) {
    if (!window.dataSupabase?.uploadProfileImage) {
      toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
      return;
    }
    window.dataSupabase
      .uploadProfileImage(kind, p, currentUser.id)
      .then((uploaded) => finish(uploaded?.url || p))
      .catch((error) => {
        console.error('No se pudo guardar la imagen predeterminada:', error);
        toast('No se pudo guardar la imagen: ' + (error?.message || 'inténtalo de nuevo.'), 'error');
      });
    return;
  }
  finish(p);
}
function layoutCrop() {
  const box = $('#cropBox'),
    img = $('#cropImg');
  if (!img.naturalWidth || !box.clientWidth) return;
  const bw = box.clientWidth,
    bh = box.clientHeight;
  const base = Math.max(bw / img.naturalWidth, bh / img.naturalHeight);
  crop.base = base;
  crop.scale = base * +$('#cropZoom').value;
  img.style.width = img.naturalWidth * crop.scale + 'px';
  img.style.height = img.naturalHeight * crop.scale + 'px';
  crop.x = (bw - img.naturalWidth * crop.scale) / 2;
  crop.y = (bh - img.naturalHeight * crop.scale) / 2;
  positionCrop();
}
function updateCropQualityWarning() {
  const warning = $('#cropQualityWarning');
  if (!warning) return;
  const img = $('#cropImg');
  const box = $('#cropBox');
  if (!img || !img.naturalWidth || !crop.scale || !box || !box.clientWidth) {
    warning.textContent = '';
    warning.hidden = true;
    return;
  }
  const outSize = crop.kind === 'cover' ? 1200 : 512;
  const sourceWidth = box.clientWidth / crop.scale;
  const sourceHeight = box.clientHeight / crop.scale;
  const sourcePx = Math.min(sourceWidth, sourceHeight);
  const zoom = +($('#cropZoom')?.value || 1);
  if (sourcePx < outSize * 0.75 || zoom >= 2.4) {
    warning.textContent =
      'La imagen original es pequeña o el zoom es muy alto; el resultado puede verse suave. Puedes continuar y guardarlo igualmente.';
    warning.hidden = false;
  } else {
    warning.textContent = '';
    warning.hidden = true;
  }
}
function positionCrop() {
  const img = $('#cropImg');
  img.style.left = crop.x + 'px';
  img.style.top = crop.y + 'px';
  updateCropQualityWarning();
  updateCropPreview();
}
function updateCropPreview() {
  const preview = $('#cropResultPreview');
  const out = $('#cropResultImg');
  if (!preview || !out) return;
  const img = $('#cropImg');
  if (!img.naturalWidth || !crop.scale) {
    preview.hidden = true;
    return;
  }
  const c = document.createElement('canvas');
  c.width = crop.kind === 'cover' ? 160 : 120;
  c.height = crop.kind === 'cover' ? 90 : 120;
  const sx = Math.max(0, -crop.x / crop.scale),
    sy = Math.max(0, -crop.y / crop.scale);
  const bw = Math.min(
      img.naturalWidth - sx,
      (($('#cropBox') && $('#cropBox').clientWidth) || img.naturalWidth) / crop.scale
    ),
    bh = Math.min(
      img.naturalHeight - sy,
      (($('#cropBox') && $('#cropBox').clientHeight) || img.naturalHeight) / crop.scale
    );
  if (bw <= 0 || bh <= 0) return;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, bw, bh, 0, 0, c.width, c.height);
  out.src = c.toDataURL('image/jpeg', 0.85);
  preview.hidden = false;
}
$('#cropZoom').addEventListener('input', () => {
  if (!$('#cropImg').naturalWidth) return;
  const box = $('#cropBox'),
    img = $('#cropImg');
  const cx = box.clientWidth / 2,
    cy = box.clientHeight / 2;
  const rx = (cx - crop.x) / (img.naturalWidth * crop.scale),
    ry = (cy - crop.y) / (img.naturalHeight * crop.scale);
  crop.scale = crop.base * +$('#cropZoom').value;
  img.style.width = img.naturalWidth * crop.scale + 'px';
  img.style.height = img.naturalHeight * crop.scale + 'px';
  crop.x = cx - rx * img.naturalWidth * crop.scale;
  crop.y = cy - ry * img.naturalHeight * crop.scale;
  clampCropPosition();
  positionCrop();
});
$('#cropBox').addEventListener('pointerdown', (e) => {
  if (!$('#cropImg').naturalWidth) return;
  crop.dragging = true;
  crop.sx = e.clientX - crop.x;
  crop.sy = e.clientY - crop.y;
  $('#cropBox').setPointerCapture(e.pointerId);
});
$('#cropBox').addEventListener('pointermove', (e) => {
  if (!crop.dragging) return;
  crop.x = e.clientX - crop.sx;
  crop.y = e.clientY - crop.sy;
  clampCropPosition();
  positionCrop();
});
$('#cropBox').addEventListener('pointerup', () => (crop.dragging = false));
$('#cropBox').addEventListener('pointercancel', () => (crop.dragging = false));
$('#btnCropSave').addEventListener('click', async () => {
  if (!currentUser) return;
  const box = $('#cropBox'),
    img = $('#cropImg');
  if (!img.naturalWidth) return;
  const saveBtn = $('#btnCropSave');
  const c = document.createElement('canvas');
  c.width = crop.kind === 'cover' ? 1200 : 512;
  c.height = crop.kind === 'cover' ? 675 : 512;
  clampCropPosition();
  const sx = Math.max(0, -crop.x / crop.scale),
    sy = Math.max(0, -crop.y / crop.scale);
  const sw = Math.min(img.naturalWidth - sx, box.clientWidth / crop.scale),
    sh = Math.min(img.naturalHeight - sy, box.clientHeight / crop.scale);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
  const out = c.toDataURL('image/jpeg', 0.92);
  const kind = crop.kind;
  if (window.DATA_BACKEND === 'supabase') {
    if (!window.dataSupabase?.uploadProfileImage) {
      toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
      return;
    }
    if (saveBtn) saveBtn.disabled = true;
    try {
      const uploaded = await window.dataSupabase.uploadProfileImage(kind, out, currentUser.id);
      const publicUrl = uploaded?.url || out;
      if (kind === 'avatar') currentUser.avatar = publicUrl;
      else currentUser.cover = publicUrl;
      saveDB();
      closeModal('cropModal');
      renderPatient();
      updateNav();
      toast(kind === 'avatar' ? 'Foto de perfil guardada.' : 'Portada guardada.', 'success');
    } catch (error) {
      console.error('No se pudo subir la imagen a Supabase:', error);
      toast('No se pudo guardar la imagen en el servidor: ' + (error?.message || 'inténtalo de nuevo.'), 'error');
    } finally {
      if (saveBtn) saveBtn.disabled = false;
    }
    return;
  }
  if (kind === 'avatar') currentUser.avatar = out;
  else currentUser.cover = out;
  saveDB();
  closeModal('cropModal');
  renderPatient();
  updateNav();
  toast('Imagen recortada y guardada.', 'success');
});

/* ---------- Perfil del paciente ---------- */
function handleOf(u) {
  return (
    '@' +
    (u.name || 'paciente')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '')
  );
}
function profileProgress(u) {
  const fields = [
    u.name,
    u.profile.lastName,
    u.birth,
    u.phone,
    u.email,
    u.profile.city,
    u.profile.job,
    u.profile.bio,
    u.profile.gender,
    u.emergency.name,
    u.medical.allergies,
    u.avatar,
  ];
  return Math.round((fields.filter(Boolean).length / fields.length) * 100);
}
function computeBadges(u) {
  const done = DB.appointments.filter((a) => a.userId === u.id && a.status === 'completada').length;
  const hasReview = DB.reviews.some((r) => r.userId === u.id && r.status === 'aprobada');
  const b = [{ icon: 'fa-seedling', label: 'Primer paciente' }];
  if (done >= 3) b.push({ icon: 'fa-crown', label: 'Paciente frecuente' });
  if (done >= 1) b.push({ icon: 'fa-face-smile', label: 'Sonrisa perfecta' });
  if (hasReview) b.push({ icon: 'fa-star', label: 'Reseña publicada' });
  if ((u.referrals || []).length >= 1) b.push({ icon: 'fa-user-group', label: 'Referidor' });
  if (profileProgress(u) >= 90) b.push({ icon: 'fa-circle-check', label: 'Perfil completo' });
  (DB.settings.profile.customBadges || []).forEach((cb) => {
    if (!cb.minAppts || done >= +cb.minAppts) b.push({ icon: cb.icon || 'fa-award', label: cb.label });
  });
  return b;
}
function renderPatient() {
  const u = currentUser;
  if (!u || u.role !== 'paciente') return;
  const pf = DB.settings.profile || {};
  const cover = safeUrl(u.cover || (pf.presetCovers && pf.presetCovers[0]) || (DEMO_MODE ? DEFAULT_COVERS[0] : ''));
  const coverEl = $('#pCover');
  if (cover) {
    coverEl.src = cover;
    coverEl.hidden = false;
    coverEl.closest('.profile-cover')?.classList.remove('is-empty');
  } else {
    coverEl.removeAttribute('src');
    coverEl.hidden = true;
    coverEl.closest('.profile-cover')?.classList.add('is-empty');
  }
  $('#pAvatar').src = avatarFor(u);
  $('#composerAvatar').src = avatarFor(u);
  $('#pName').textContent = u.name;
  $('#pHandle').textContent = handleOf(u);
  $('#pBio').textContent = u.bio || u.profile.bio || '¡Hola! Cuidando mi sonrisa en Colmenares Dental Studio.';
  $('#pSince').textContent =
    'Paciente desde ' + new Date(u.createdAt).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
  $('#pBadges').innerHTML = computeBadges(u)
    .map((b) => `<span class="badge-item"><i class="fa-solid ${esc(b.icon)}"></i> ${esc(b.label)}</span>`)
    .join('');
  // Aplicar interruptores de perfil configurados por el administrador
  $('.composer').style.display = pf.wall !== false && pf.posts !== false ? '' : 'none';
  $('#feedList').style.display = pf.wall !== false ? '' : 'none';
  $('#clinicWall').closest('.mini-card').style.display = pf.wall !== false ? '' : 'none';
  $('#photosPreview').closest('.mini-card').style.display = pf.photos !== false ? '' : 'none';
  const photoTabBtn = $('#pTabs [data-tab="fotos"]');
  if (photoTabBtn) photoTabBtn.style.display = pf.photos !== false ? '' : 'none';
  if (pf.photos === false && $('#tab-fotos')?.classList.contains('on')) switchPTab('publicaciones');
  $('#btnVisitorView').style.display = pf.publicProfiles !== false ? '' : 'none';
  $('#myReferralCode')?.closest('.mini-card') &&
    ($('#myReferralCode').closest('.mini-card').style.display = DB.settings.modules.referidos !== false ? '' : 'none');
  renderIntro(u);
  renderPhotosPreview(u);
  renderNextAppt(u);
  renderFeed(u);
  renderClinicWall();
  renderMyCoupons(u);
  renderInfo(u);
  renderPhotos(u);
  renderCitas(u);
  renderTimeline(u);
  renderMyReviews(u);
  renderConfig(u);
}
function switchPTab(name) {
  $$('#pTabs .tab-btn').forEach((b) => b.classList.toggle('on', b.dataset.tab === name));
  $$('.tab-panel').forEach((p) => p.classList.toggle('on', p.id === 'tab-' + name));
}
$$('#pTabs .tab-btn').forEach((b) => b.addEventListener('click', () => switchPTab(b.dataset.tab)));
$('#btnEditProfile').addEventListener('click', () => {
  const u = currentUser;
  $('#epName').value = u.name;
  $('#epBio').value = u.bio || u.profile.bio;
  $('#epCity').value = u.profile.city;
  $('#epJob').value = u.profile.job;
  openModal('editProfileModal');
});
$('#btnSaveProfile').addEventListener('click', async () => {
  const u = currentUser;
  if (!u) return;
  const name = $('#epName').value.trim() || u.name;
  const bio = $('#epBio').value.trim();
  const city = $('#epCity').value.trim();
  const job = $('#epJob').value.trim();
  if (window.DATA_BACKEND === 'supabase') {
    if (!window.dataSupabase?.updateProfileMine) {
      toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
      return;
    }
    try {
      await window.dataSupabase.updateProfileMine({ fullName: name });
      if (window.dataSupabase.updatePublicProfileMine) {
        await window.dataSupabase.updatePublicProfileMine({ bio, city, job });
      }
      u.name = name;
      u.bio = bio;
      u.profile.bio = bio;
      u.profile.city = city;
      u.profile.job = job;
      saveDB();
      closeModal('editProfileModal');
      renderPatient();
      updateNav();
      toast('Perfil actualizado.', 'success');
    } catch (error) {
      console.error('No se pudo guardar el perfil en Supabase:', error);
      toast('No se pudo guardar el perfil: ' + (error?.message || 'inténtalo de nuevo.'), 'error');
    }
    return;
  }
  u.name = name;
  u.bio = bio;
  u.profile.bio = bio;
  u.profile.city = city;
  u.profile.job = job;
  saveDB();
  closeModal('editProfileModal');
  renderPatient();
  updateNav();
  toast('Perfil actualizado.', 'success');
});
$('#btnBookProfile').addEventListener('click', () => openAppt());
$('#btnNewAppt').addEventListener('click', () => openAppt());
$('#btnChangeAvatar').addEventListener('click', () => startCrop('avatar', ''));
$('#btnChangeCover').addEventListener('click', () => startCrop('cover', ''));

/* --- Tarjetas laterales --- */
function renderIntro(u) {
  const rows = [];
  const add = (icon, label, val, priv) => {
    if (val)
      rows.push(
        `<div class="info-line"><i class="fa-solid ${icon}"></i><div style="flex:1;">${esc(val)}<span>${label}</span></div>${priv ? `<i class="fa-solid ${priv === 'publica' ? 'fa-globe' : 'fa-lock'}" style="color:var(--muted); font-size:.75rem;" title="${priv === 'publica' ? 'Público' : 'Solo yo'}"></i>` : ''}</div>`
      );
  };
  add('fa-quote-left', 'Biografía', u.bio || u.profile.bio, u.privacy.bio);
  add('fa-location-dot', 'Ciudad', u.profile.city, u.privacy.city);
  add('fa-briefcase', 'Ocupación', u.profile.job, u.privacy.job);
  add('fa-cake-candles', 'Cumpleaños', u.birth ? fmtDate(u.birth) : '', u.privacy.birth);
  add('fa-heart', 'Intereses', u.profile.interests, u.privacy.interests);
  $('#introCard').innerHTML =
    rows.join('') ||
    '<p style="color:var(--muted); font-size:.88rem;">Aún no agregaste información. Edita tu perfil para presentarte.</p>';
}
function renderPhotosPreview(u) {
  const list = DB.photos.filter((p) => p.userId === u.id).slice(0, 6);
  $('#photosPreview').innerHTML = list.length
    ? list
        .map(
          (p) =>
            `<img src="${esc(safeUrl(p.img))}" alt="${esc(p.desc || 'Foto')}" style="height:74px; width:100%; object-fit:cover; border-radius:9px; cursor:pointer;" onclick="openPhotoById('${p.id}')">`
        )
        .join('')
    : '<p style="color:var(--muted); font-size:.85rem; grid-column:1/-1;">Sin fotos aún.</p>';
}
let _nextApptTimer = null;
function renderNextAppt(u) {
  clearInterval(_nextApptTimer);
  const next = DB.appointments
    .filter((a) => a.userId === u.id && a.date >= dISO(0) && ['pendiente', 'confirmada'].includes(a.status))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  if (!next) {
    $('#nextApptCard').innerHTML =
      '<p style="color:var(--muted); font-size:.88rem;">No tienes citas próximas.</p><button class="btn btn-accent btn-sm btn-block" onclick="openAppt()"><i class="fa-solid fa-calendar-plus"></i> Agendar</button>';
    return;
  }
  const target = new Date(`${next.date}T${(next.time || '09:00').slice(0, 5)}:00`);
  const paint = () => {
    const el = $('#nextApptCountdown');
    if (!el) return;
    const ms = target - Date.now();
    if (ms <= 0) {
      el.innerHTML = '<b>¡Tu cita es hoy!</b>';
      return;
    }
    const d = Math.floor(ms / 864e5),
      h = Math.floor((ms % 864e5) / 36e5),
      m = Math.floor((ms % 36e5) / 6e4);
    el.innerHTML = `Faltan <b>${d}d ${h}h ${m}m</b>`;
  };
  $('#nextApptCard').innerHTML =
    `<b>${esc(next.service)}</b><br><small style="color:var(--muted);">${fmtDate(next.date)} · ${esc(next.time)} h · ${esc(next.doctor)}</small><br><span class="status-badge st-${next.status}" style="margin-top:8px;">${next.status}</span><p id="nextApptCountdown" style="font-size:.85rem; color:var(--primary); margin:10px 0 0;"></p>`;
  paint();
  _nextApptTimer = setInterval(paint, 60000);
}
function renderMyCoupons(u) {
  const list = (u.coupons || []).filter((c) => !c.used && c.expires >= dISO(0));
  $('#myCoupons').innerHTML = list.length
    ? list
        .map(
          (c) =>
            `<div class="coupon-code" style="margin-bottom:8px;"><span style="flex:1;">${esc(c.code)} · −${c.pct}%</span><button class="mini-btn" data-copy-coupon="${esc(c.code)}"><i class="fa-solid fa-copy"></i></button></div>`
        )
        .join('')
    : '<p style="color:var(--muted); font-size:.85rem;">No tienes cupones activos. ¡Regístrate con un código de referido para ganar uno!</p>';
}

/* --- Muro / publicaciones --- */
let composerImgData = '';
$('#btnComposerPhoto').addEventListener('click', () =>
  pickFile('photo', (data) => {
    composerImgData = data;
    $('#composerImg').src = data;
    $('#composerImgPreview').style.display = 'block';
  })
);
$('#btnComposerEmoji').addEventListener('click', () => {
  const em = ['😁', '😄', '🦷', '✨', '😊', '🤩', '💪', '❤️'];
  $('#composerText').value += ' ' + em[Math.floor(Math.random() * em.length)];
  $('#composerText').focus();
});
$('#btnPost').addEventListener('click', () => {
  const u = currentUser;
  const text = $('#composerText').value.trim();
  if (!text && !composerImgData) {
    toast('Escribe algo o adjunta una foto.', 'warn');
    return;
  }
  if (containsBanned(text)) {
    toast('Tu publicación contiene palabras no permitidas.', 'error');
    return;
  }
  const status = DB.settings.moderationRequired ? 'pendiente' : 'aprobada';
  DB.posts.unshift({
    id: uid(),
    userId: u.id,
    name: u.name,
    avatar: avatarFor(u),
    text,
    img: composerImgData,
    privacy: $('#composerPrivacy').value,
    status,
    likes: [],
    ts: Date.now(),
    clinic: false,
  });
  saveDB();
  $('#composerText').value = '';
  composerImgData = '';
  $('#composerImgPreview').style.display = 'none';
  renderFeed(u);
  toast(
    status === 'pendiente'
      ? 'Publicación enviada. Será visible tras la revisión del moderador.'
      : '¡Publicación creada!',
    'success'
  );
});
function visiblePosts(u) {
  return DB.posts
    .filter((p) => {
      if (p.clinic) return p.status === 'aprobada';
      if (p.userId === u.id) return true;
      return p.status === 'aprobada' && p.privacy === 'publica' && DB.settings.profile.publicProfiles;
    })
    .sort((a, b) => b.ts - a.ts);
}
function renderFeed(u) {
  const list = visiblePosts(u);
  $('#feedList').innerHTML = list.length
    ? list.map((p) => postHTML(p, u)).join('')
    : `<div class="empty"><i class="fa-solid fa-newspaper"></i><b>Tu muro está vacío</b><br>Publica tu primera actualización y comparte cómo va tu sonrisa.</div>`;
  bindPostActions(u);
}
function postHTML(p, u) {
  const liked = (p.likes || []).includes(u.id);
  const comments = DB.comments.filter((c) => c.postId === p.id && (c.status === 'aprobada' || c.userId === u.id));
  const own = p.userId === u.id;
  return `<article class="post-card" data-post="${p.id}">
    <div class="post-head"><img src="${esc(p.avatar || avatarFor({ name: p.name }))}" alt="${esc(p.name)}" ${!p.clinic ? `style="cursor:pointer;" onclick="openPublicProfile('${esc(p.userId)}')"` : ''}>
      <div style="flex:1;"><span class="ph-name ${!p.clinic ? 'clickable-user' : ''}" ${!p.clinic ? `onclick="openPublicProfile('${esc(p.userId)}')"` : ''}>${esc(p.name)}</span> ${p.clinic ? '<span class="chip" style="font-size:.62rem;">Consultorio</span>' : ''}<br><span class="ph-time">${timeAgo(p.ts)} · ${p.privacy === 'publica' ? '🌐 Público' : '🔒 Solo yo'}</span></div>
      ${p.status === 'pendiente' ? '<span class="status-badge st-pendiente">En revisión</span>' : ''}
      ${own ? `<button class="mini-btn" onclick="editPost('${p.id}')" title="Editar"><i class="fa-solid fa-pen"></i></button><button class="mini-btn danger" onclick="deletePost('${p.id}')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>` : DB.settings.profile.comments ? `<button class="mini-btn" onclick="openReport('publicacion','${p.id}')" title="Reportar"><i class="fa-solid fa-flag"></i></button>` : ''}
    </div>
    <p style="margin:0;">${esc(p.text)}</p>
    ${p.img ? `<img class="post-img" src="${esc(safeUrl(p.img))}" alt="Foto de la publicación" style="cursor:pointer;" onclick="openLightbox(this.src,'')">` : ''}
    <div class="post-actions">
      <button class="${liked ? 'liked' : ''}" onclick="toggleLike('${p.id}')"><i class="fa-${liked ? 'solid' : 'regular'} fa-heart"></i> ${(p.likes || []).length} Me gusta</button>
      <button onclick="focusComment('${p.id}')"><i class="fa-regular fa-comment"></i> ${comments.length} Comentarios</button>
    </div>
    <div>${comments.map((c) => `<div class="comment"><img src="${esc(c.avatar || avatarFor({ name: c.name }))}" alt="${esc(c.name)}"><div style="flex:1;"><b>${esc(c.name)}</b> ${c.status === 'pendiente' ? '<span class="status-badge st-pendiente">En revisión</span>' : ''}<br>${esc(c.text)}<br><small style="color:var(--muted);">${timeAgo(c.ts)}</small></div>${c.userId === u.id ? `<button class="mini-btn danger" onclick="deleteComment('${c.id}')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>` : ''}</div>`).join('')}</div>
    ${DB.settings.profile.comments ? `<div class="comment-box"><input id="ci-${p.id}" aria-label="Escribe un comentario para esta publicación" placeholder="Escribe un comentario..." maxlength="300"><button class="btn btn-primary btn-sm" onclick="addComment('${p.id}')"><i class="fa-solid fa-paper-plane"></i></button></div>` : ''}
  </article>`;
}
function bindPostActions(u) {
  /* acciones vía onclick global */
}
function toggleLike(id) {
  const p = DB.posts.find((x) => x.id === id);
  if (!p) return;
  p.likes = p.likes || [];
  const i = p.likes.indexOf(currentUser.id);
  i >= 0 ? p.likes.splice(i, 1) : p.likes.push(currentUser.id);
  saveDB();
  renderFeed(currentUser);
}
function focusComment(id) {
  $('#ci-' + id)?.focus();
}
function addComment(postId) {
  const inp = $('#ci-' + postId);
  const text = inp.value.trim();
  if (!text) return;
  if (containsBanned(text)) {
    toast('Tu comentario contiene palabras no permitidas.', 'error');
    return;
  }
  const status = DB.settings.moderationRequired ? 'pendiente' : 'aprobada';
  DB.comments.unshift({
    id: uid(),
    postId,
    userId: currentUser.id,
    name: currentUser.name,
    avatar: avatarFor(currentUser),
    text,
    status,
    ts: Date.now(),
  });
  saveDB();
  renderFeed(currentUser);
  toast(status === 'pendiente' ? 'Comentario enviado a revisión.' : 'Comentario publicado.', 'success');
}
function deleteComment(id) {
  confirmAction('Eliminar comentario', '¿Seguro que quieres eliminar este comentario?', () => {
    DB.comments = DB.comments.filter((c) => c.id !== id);
    saveDB();
    renderFeed(currentUser);
  });
}
function editPost(id) {
  const p = DB.posts.find((x) => x.id === id);
  if (!p) return;
  openEditorModal(
    'Editar publicación',
    `
    <div class="field"><label for="ed_post_txt">Texto</label><textarea class="textarea" id="ed_post_txt" rows="4" maxlength="600">${esc(p.text)}</textarea></div>
    <div class="field"><label for="ed_post_priv">Privacidad</label><select class="select" id="ed_post_priv"><option value="publica" ${p.privacy === 'publica' ? 'selected' : ''}>🌐 Público</option><option value="privada" ${p.privacy === 'privada' ? 'selected' : ''}>🔒 Solo yo</option></select></div>`,
    () => {
      const t = $('#ed_post_txt').value.trim();
      if (!t && !p.img) {
        toast('Escribe algo o conserva una foto.', 'warn');
        return false;
      }
      if (containsBanned(t)) {
        toast('Contiene palabras no permitidas.', 'error');
        return false;
      }
      p.text = t;
      p.privacy = $('#ed_post_priv').value;
      saveDB();
      renderFeed(currentUser);
      toast('Publicación actualizada.', 'success');
    }
  );
}
function deletePost(id) {
  confirmAction('Eliminar publicación', 'Esta acción no se puede deshacer.', () => {
    DB.posts = DB.posts.filter((p) => p.id !== id);
    DB.comments = DB.comments.filter((c) => c.postId !== id);
    saveDB();
    renderFeed(currentUser);
    toast('Publicación eliminada.', 'success');
  });
}
let reportTarget = null;
function openReport(type, id) {
  reportTarget = { type, id };
  openModal('reportModal');
}
$('#btnSendReport').addEventListener('click', () => {
  if (!reportTarget) return;
  DB.reports.unshift({
    id: uid(),
    fromId: currentUser.id,
    fromName: currentUser.name,
    targetType: reportTarget.type,
    targetId: reportTarget.id,
    reason: $('#reportReason').value,
    status: 'pendiente',
    ts: Date.now(),
  });
  saveDB();
  closeModal('reportModal');
  toast('Reporte enviado. Nuestro equipo lo revisará.', 'success');
});
function renderClinicWall() {
  const list = DB.posts.filter((p) => p.clinic && p.status === 'aprobada').slice(0, 4);
  $('#clinicWall').innerHTML = list.length
    ? list
        .map(
          (p) =>
            `<div style="border-bottom:1px solid var(--border); padding:10px 0;"><b style="font-size:.88rem;">${esc(p.name)}</b><p style="font-size:.85rem; color:var(--muted); margin:4px 0;">${esc(p.text)}</p><small style="color:var(--muted);">${timeAgo(p.ts)}</small></div>`
        )
        .join('')
    : '<p style="color:var(--muted); font-size:.85rem;">Sin avisos por el momento.</p>';
}

/* --- Información (ficha) --- */
const INFO_SECTIONS = [
  {
    id: 'basic',
    title: 'Datos básicos',
    icon: 'fa-id-card',
    fields: [
      { k: 'name', label: 'Nombre', get: (u) => u.name, set: (u, v) => (u.name = v) },
      { k: 'lastName', label: 'Apellidos', get: (u) => u.profile.lastName, set: (u, v) => (u.profile.lastName = v) },
      { k: 'nickname', label: 'Apodo', get: (u) => u.profile.nickname, set: (u, v) => (u.profile.nickname = v) },
      {
        k: 'birth',
        label: 'Fecha de nacimiento',
        type: 'date',
        get: (u) => u.birth,
        set: (u, v) => (u.birth = v),
        priv: 'birth',
      },
      {
        k: 'gender',
        label: 'Género',
        type: 'select',
        opts: ['Femenino', 'Masculino', 'Otro', 'Prefiero no decir'],
        get: (u) => u.profile.gender,
        set: (u, v) => (u.profile.gender = v),
        priv: 'gender',
      },
      { k: 'phone', label: 'Teléfono', get: (u) => u.phone, set: (u, v) => (u.phone = v), priv: 'phone' },
      { k: 'email', label: 'Correo', get: (u) => u.email, set: (u, v) => (u.email = v), priv: 'email' },
      { k: 'city', label: 'Ciudad', get: (u) => u.profile.city, set: (u, v) => (u.profile.city = v), priv: 'city' },
      { k: 'colony', label: 'Colonia', get: (u) => u.profile.colony, set: (u, v) => (u.profile.colony = v) },
      { k: 'job', label: 'Ocupación', get: (u) => u.profile.job, set: (u, v) => (u.profile.job = v), priv: 'job' },
      { k: 'language', label: 'Idioma', get: (u) => u.profile.language, set: (u, v) => (u.profile.language = v) },
      { k: 'bio', label: 'Biografía', get: (u) => u.profile.bio, set: (u, v) => (u.profile.bio = v), priv: 'bio' },
    ],
  },
  {
    id: 'emergency',
    title: 'Contacto de emergencia',
    icon: 'fa-truck-medical',
    fields: [
      { k: 'emName', label: 'Nombre', get: (u) => u.emergency.name, set: (u, v) => (u.emergency.name = v) },
      { k: 'emRel', label: 'Parentesco', get: (u) => u.emergency.relation, set: (u, v) => (u.emergency.relation = v) },
      { k: 'emPhone', label: 'Teléfono', get: (u) => u.emergency.phone, set: (u, v) => (u.emergency.phone = v) },
    ],
  },
  {
    id: 'medical',
    title: 'Ficha dental (privada)',
    icon: 'fa-file-medical',
    note: '🔒 Solo tú, el moderador y el administrador pueden ver esta información.',
    fields: [
      { k: 'allergies', label: 'Alergias', get: (u) => u.medical.allergies, set: (u, v) => (u.medical.allergies = v) },
      { k: 'meds', label: 'Medicamentos actuales', get: (u) => u.medical.meds, set: (u, v) => (u.medical.meds = v) },
      {
        k: 'diseases',
        label: 'Enfermedades (diabetes, hipertensión, etc.)',
        get: (u) => u.medical.diseases,
        set: (u, v) => (u.medical.diseases = v),
      },
      {
        k: 'pregnant',
        label: '¿Embarazo?',
        type: 'select',
        opts: ['no', 'sí'],
        get: (u) => u.medical.pregnant,
        set: (u, v) => (u.medical.pregnant = v),
      },
      { k: 'reason', label: 'Motivo de consulta', get: (u) => u.medical.reason, set: (u, v) => (u.medical.reason = v) },
      { k: 'notes', label: 'Notas', get: (u) => u.medical.notes, set: (u, v) => (u.medical.notes = v) },
    ],
  },
];
function getInfoSections() {
  const extras = (DB.settings.profile.extraMedicalFields || []).map((label) => {
    const key = 'extra_' + label.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    return {
      k: key,
      label,
      get: (u) => (u.medical.extra && u.medical.extra[key]) || '',
      set: (u, v) => {
        u.medical.extra = u.medical.extra || {};
        u.medical.extra[key] = v;
      },
    };
  });
  return INFO_SECTIONS.map((s) => (s.id === 'medical' ? { ...s, fields: [...s.fields, ...extras] } : s));
}
function renderInfo(u) {
  const pct = profileProgress(u);
  $('#profilePct').textContent = pct + '%';
  $('#profileBar').style.width = pct + '%';
  $('#infoSections').innerHTML = getInfoSections()
    .map(
      (sec) => `
    <div class="mini-card" data-sec="${sec.id}">
      <h4><i class="fa-solid ${sec.icon}"></i> ${sec.title} <button class="mini-btn" style="margin-left:auto;" onclick="editSection('${sec.id}')" title="Editar"><i class="fa-solid fa-pen"></i></button></h4>
      ${sec.note ? `<p style="font-size:.8rem; color:var(--muted);">${sec.note}</p>` : ''}
      <div class="sec-body">${sec.fields
        .map((f) => {
          const val = f.get(u);
          const privBtn = f.priv
            ? `<button class="mini-btn" onclick="togglePrivacy('${f.priv}')" title="Privacidad: ${u.privacy[f.priv] === 'publica' ? 'Público' : 'Solo yo'}"><i class="fa-solid ${u.privacy[f.priv] === 'publica' ? 'fa-globe' : 'fa-lock'}"></i></button>`
            : '';
          return `<div class="info-line" data-field="${f.k}"><i class="fa-solid fa-circle-dot" style="font-size:.5rem;"></i><div style="flex:1;"><span style="color:var(--muted); font-size:.78rem; display:block;">${f.label}</span><b>${esc(val || '—')}</b></div>${privBtn}</div>`;
        })
        .join('')}</div>
      <div class="sec-edit" style="display:none;">
        ${sec.fields.map((f) => `<div class="field"><label>${f.label}</label>${f.type === 'select' ? `<select class="select" data-k="${f.k}">${f.opts.map((o) => `<option ${f.get(u) === o ? 'selected' : ''}>${o}</option>`).join('')}</select>` : `<input class="input" data-k="${f.k}" type="${f.type || 'text'}" value="${esc(f.get(u) || '')}">`}</div>`).join('')}
        <div style="display:flex; gap:9px;"><button class="btn btn-primary btn-sm" onclick="saveSection('${sec.id}')"><i class="fa-solid fa-floppy-disk"></i> Guardar</button><button class="btn btn-ghost btn-sm" onclick="cancelEdit('${sec.id}')">Cancelar</button></div>
      </div>
    </div>`
    )
    .join('');
}
function editSection(id) {
  const c = $(`[data-sec="${id}"]`);
  c.querySelector('.sec-body').style.display = 'none';
  c.querySelector('.sec-edit').style.display = 'block';
}
function cancelEdit(id) {
  renderInfo(currentUser);
}
function buildPatientProfilePayload(sectionId) {
  const u = currentUser;
  if (!u) return null;
  if (sectionId === 'basic') {
    return {
      profile: {
        full_name: u.name || '',
        phone: u.phone || '',
        birth_date: u.birth || null,
      },
      publicProfile: {
        bio: u.profile.bio || '',
        city: u.profile.city || '',
        job: u.profile.job || '',
        nickname: u.profile.nickname || '',
        interests: u.profile.interests || '',
        visibility: {
          bio: u.privacy?.bio === 'publica' ? 'publica' : 'privada',
          city: u.privacy?.city === 'publica' ? 'publica' : 'privada',
          job: u.privacy?.job === 'publica' ? 'publica' : 'privada',
          interests: u.privacy?.interests === 'publica' ? 'publica' : 'privada',
        },
      },
      privateDetails: {
        last_name: u.profile.lastName || '',
        gender: u.profile.gender || '',
        colony: u.profile.colony || '',
        language: u.profile.language || 'Español',
      },
    };
  }
  if (sectionId === 'emergency') {
    return {
      privateDetails: {
        emergency_name: u.emergency?.name || '',
        emergency_relation: u.emergency?.relation || '',
        emergency_phone: u.emergency?.phone || '',
      },
    };
  }
  if (sectionId === 'medical') {
    const extra = {};
    Object.entries(u.medical?.extra || {}).forEach(([k, v]) => {
      if (k.startsWith('extra_')) extra[k] = v;
    });
    return {
      medical: {
        allergies: u.medical?.allergies || '',
        medications: u.medical?.meds || '',
        diseases: u.medical?.diseases || '',
        pregnant: u.medical?.pregnant || 'no',
        reason_for_visit: u.medical?.reason || '',
        notes: u.medical?.notes || '',
      },
      privateDetails: Object.keys(extra).length ? { private_data: { extra } } : {},
    };
  }
  return null;
}
async function persistPatientSection(sectionId, successMsg) {
  if (!isSupabaseBackend()) {
    toast(successMsg || 'Información guardada.', 'success');
    return true;
  }
  if (!window.dataSupabase?.savePatientProfile) {
    toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
    return false;
  }
  const payload = buildPatientProfilePayload(sectionId);
  if (!payload) return false;
  try {
    await window.dataSupabase.savePatientProfile(payload);
    toast(successMsg || 'Información guardada.', 'success');
    return true;
  } catch (error) {
    console.error('No se pudo guardar la ficha del paciente en Supabase:', error);
    toast('No se pudo guardar en el servidor: ' + (error?.message || 'inténtalo de nuevo.'), 'error');
    return false;
  }
}
async function saveSection(id) {
  const sec = getInfoSections().find((s) => s.id === id);
  const c = $(`[data-sec="${id}"]`);
  if (!sec || !c) return;
  c.querySelectorAll('[data-k]').forEach((inp) => {
    const f = sec.fields.find((x) => x.k === inp.dataset.k);
    if (f) f.set(currentUser, inp.value.trim());
  });
  saveDB();
  renderPatient();
  updateNav();
  await persistPatientSection(id, 'Información guardada.');
}
async function togglePrivacy(k) {
  const u = currentUser;
  if (!u) return;
  u.privacy[k] = u.privacy[k] === 'publica' ? 'privada' : 'publica';
  saveDB();
  renderInfo(u);
  renderIntro(u);
  if (isSupabaseBackend() && window.dataSupabase?.savePatientProfile) {
    try {
      await window.dataSupabase.savePatientProfile({
        publicProfile: {
          visibility: {
            bio: u.privacy?.bio === 'publica' ? 'publica' : 'privada',
            city: u.privacy?.city === 'publica' ? 'publica' : 'privada',
            job: u.privacy?.job === 'publica' ? 'publica' : 'privada',
            interests: u.privacy?.interests === 'publica' ? 'publica' : 'privada',
          },
        },
      });
    } catch (error) {
      console.error('No se pudo guardar la visibilidad del perfil:', error);
      toast('Privacidad cambiada en pantalla, pero no se pudo guardar en el servidor.', 'warn');
      return;
    }
  }
  toast(`Privacidad: ${u.privacy[k] === 'publica' ? 'Público' : 'Solo yo'}.`, 'info');
}

/* --- Fotos --- */
let currentAlbum = 'sonrisa';
$$('#albumTabs button').forEach((b) =>
  b.addEventListener('click', () => {
    $$('#albumTabs button').forEach((x) => x.classList.remove('on'));
    b.classList.add('on');
    currentAlbum = b.dataset.album;
    renderPhotos(currentUser);
  })
);
$('#btnUploadPhoto').addEventListener('click', () =>
  pickFile('photo', (data) => {
    DB.photos.unshift({
      id: uid(),
      userId: currentUser.id,
      album: currentAlbum,
      img: data,
      desc: '',
      privacy: 'privada',
      ts: Date.now(),
    });
    saveDB();
    renderPhotos(currentUser);
    renderPhotosPreview(currentUser);
    toast('Foto subida.', 'success');
  })
);
function renderPhotos(u) {
  const list =
    currentAlbum === 'consultorio'
      ? DB.photos.filter((p) => p.album === 'consultorio' && (!p.userId || p.userId === u.id))
      : DB.photos.filter((p) => p.userId === u.id && p.album === currentAlbum);
  $('#btnUploadPhoto').style.display = currentAlbum === 'consultorio' ? 'none' : '';
  const cmp = $('#smileCompareWrap');
  if (cmp) {
    if (currentAlbum === 'sonrisa' && list.length >= 2) {
      const b0 = list[list.length - 1],
        a0 = list[0];
      const opts = (selId) =>
        list
          .map(
            (p, idx) =>
              `<option value="${p.id}" ${p.id === selId ? 'selected' : ''}>${esc(p.desc || 'Foto #' + (idx + 1))}</option>`
          )
          .join('');
      cmp.innerHTML = `<div class="mini-card" style="margin-bottom:20px;">
        <h4><i class="fa-solid fa-sliders"></i> Mi comparador personal (Antes y Después)</h4>
        <div class="form-row" style="margin-bottom:10px;">
          <div class="field" style="margin-bottom:0;"><label>Antes</label><select class="select" id="myBaBeforeSel" aria-label="Imagen de antes" onchange="updatePersonalBA()">${opts(b0.id)}</select></div>
          <div class="field" style="margin-bottom:0;"><label>Después</label><select class="select" id="myBaAfterSel" aria-label="Imagen de después" onchange="updatePersonalBA()">${opts(a0.id)}</select></div>
        </div>
        <div class="ba-wrap" style="max-height:360px;">
          <img id="myBaBeforeImg" src="${esc(safeUrl(b0.img))}" alt="Antes">
          <img id="myBaAfterImg" class="ba-after" src="${esc(safeUrl(a0.img))}" alt="Después">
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
  $('#photosGrid').innerHTML = list.length
    ? list
        .map(
          (p) => `
    <figure onclick="openPhotoById('${p.id}')">
      <img src="${esc(safeUrl(p.img))}" alt="${esc(p.desc || 'Foto')}" loading="lazy">
      <figcaption>${esc(p.desc || 'Sin descripción')} · ${p.privacy === 'publica' ? '🌐' : '🔒'}</figcaption>
      ${
        currentAlbum !== 'consultorio'
          ? `<div style="position:absolute; top:8px; right:8px; display:flex; gap:6px;">
        <button class="mini-btn" title="Privacidad" onclick="event.stopPropagation(); togglePhotoPrivacy('${p.id}')"><i class="fa-solid ${p.privacy === 'publica' ? 'fa-globe' : 'fa-lock'}"></i></button>
        <button class="mini-btn" title="Descripción" onclick="event.stopPropagation(); editPhotoDesc('${p.id}')"><i class="fa-solid fa-pen"></i></button>
        <button class="mini-btn danger" title="Eliminar" onclick="event.stopPropagation(); deletePhoto('${p.id}')"><i class="fa-solid fa-trash"></i></button></div>`
          : ''
      }
    </figure>`
        )
        .join('')
    : `<div class="empty" style="grid-column:1/-1;"><i class="fa-solid fa-images"></i>No hay fotos en este álbum todavía.</div>`;
}
function updatePersonalBA() {
  const b = DB.photos.find((x) => x.id === $('#myBaBeforeSel')?.value);
  const a = DB.photos.find((x) => x.id === $('#myBaAfterSel')?.value);
  if (b && $('#myBaBeforeImg')) $('#myBaBeforeImg').src = safeUrl(b.img);
  if (a && $('#myBaAfterImg')) $('#myBaAfterImg').src = safeUrl(a.img);
}
function slidePersonalBA(v) {
  if ($('#myBaAfterImg')) $('#myBaAfterImg').style.clipPath = `inset(0 0 0 ${v}%)`;
  if ($('#myBaLine')) $('#myBaLine').style.left = v + '%';
  if ($('#myBaHandle')) $('#myBaHandle').style.left = v + '%';
}
function togglePhotoPrivacy(id) {
  const p = DB.photos.find((x) => x.id === id);
  if (!p) return;
  p.privacy = p.privacy === 'publica' ? 'privada' : 'publica';
  saveDB();
  renderPhotos(currentUser);
}
function editPhotoDesc(id) {
  const p = DB.photos.find((x) => x.id === id);
  if (!p) return;
  openEditorModal(
    'Editar descripción de la foto',
    `<div class="field"><label for="ed_ph_desc">Descripción</label><input class="input" id="ed_ph_desc" value="${esc(p.desc || '')}" placeholder="Ej. Avance después de limpieza"></div>`,
    () => {
      p.desc = $('#ed_ph_desc').value.trim();
      saveDB();
      renderPhotos(currentUser);
      toast('Descripción actualizada.', 'success');
    }
  );
}
function deletePhoto(id) {
  confirmAction('Eliminar foto', '¿Seguro que quieres eliminar esta foto?', () => {
    DB.photos = DB.photos.filter((p) => p.id !== id);
    saveDB();
    renderPhotos(currentUser);
    renderPhotosPreview(currentUser);
  });
}

/* --- Citas --- */
let apptTime = null,
  editingApptId = null;
let supabaseDayAppts = [];
let supabaseDayApptsKey = '';
let supabaseDayApptsPromise = null;
let supabaseApptsLoadedFor = null;
let supabaseApptsLoading = false;

async function loadSupabasePatientAppointments() {
  if (window.DATA_BACKEND !== 'supabase' || !currentUser) return;
  if (!window.dataSupabase?.listMyAppointments) return;
  supabaseApptsLoading = true;
  const uid = currentUser.id;
  try {
    const rows = await window.dataSupabase.listMyAppointments(uid);
    DB.appointments = Array.isArray(rows) ? rows : [];
    supabaseApptsLoadedFor = uid;
  } catch (error) {
    console.warn('No se pudieron cargar las citas del paciente:', error);
  } finally {
    supabaseApptsLoading = false;
  }
}
let supabaseMyReviewsLoadedFor = null;
let supabaseMyReviewsLoading = false;
async function loadSupabaseMyReviews() {
  if (window.DATA_BACKEND !== 'supabase' || !currentUser) return;
  if (!window.dataSupabase?.listMyReviews) return;
  supabaseMyReviewsLoading = true;
  const uid = currentUser.id;
  try {
    const rows = await window.dataSupabase.listMyReviews(uid);
    if (currentUser && currentUser.id === uid && Array.isArray(rows)) {
      const others = DB.reviews.filter((r) => r.userId !== uid);
      DB.reviews = [...rows, ...others];
      supabaseMyReviewsLoadedFor = uid;
    }
  } catch (error) {
    console.warn('No se pudieron cargar tus reseñas:', error);
  } finally {
    supabaseMyReviewsLoading = false;
  }
}

function openAppt(serviceId, coupon, prefill) {
  editingApptId = prefill?.id || null;
  apptTime = prefill?.time || null;
  $('#apptForm').style.display = '';
  $('#apptSuccess').style.display = 'none';
  const bookableSvcs = DB.services.filter((s) => s.bookable !== false || (prefill && prefill.serviceId === s.id));
  $('#apService').innerHTML = (bookableSvcs.length ? bookableSvcs : DB.services)
    .map(
      (s) =>
        `<option value="${s.id}">${esc(s.name)} — ${Number(s.price) > 0 ? money(s.price) : 'Precio por confirmar'}</option>`
    )
    .join('');
  $('#apDoctor').innerHTML =
    `<option value="">Sin preferencia</option>` +
    DB.doctors.map((d) => `<option value="${d.id}">${esc(d.name)} (${esc(d.hours)})</option>`).join('');
  const u = currentUser;
  $('#apName').value = prefill?.name || (u ? u.name : '');
  $('#apPhone').value = prefill?.phone || (u ? u.phone : '');
  $('#apEmail').value = prefill?.email || (u ? u.email : '');
  $('#apService').value = prefill?.serviceId || serviceId || '';
  if ($('#apService').selectedIndex < 0 && $('#apService').options.length) $('#apService').selectedIndex = 0;
  $('#apDoctor').value = prefill?.doctorId || '';
  $('#apCoupon').value = prefill?.coupon || coupon || '';
  $('#apNotes').value = prefill?.notes || '';
  const di = $('#apDate');
  di.min = dISO(0);
  di.value = prefill?.date || '';
  $('#apError').style.display = 'none';
  $$('#apptForm .field').forEach((f) => f.classList.remove('invalid'));
  $$('#apptForm .err').forEach((el) => el.classList.remove('err'));
  renderSlots();
  openModal('apptModal');
}
$('#apDate').addEventListener('change', renderSlots);
$('#apDoctor').addEventListener('change', renderSlots);

function slotCapacityFor(docId) {
  const maxPerHour = Math.max(1, +(DB.settings.maxPerHour || 1));
  return docId ? maxPerHour : maxPerHour * Math.max(1, DB.doctors.length || 1);
}

function countBookedForSlot(date, time, docId, list, ignoreId) {
  return (list || []).filter(
    (a) =>
      a.date === date &&
      a.time === time &&
      a.status !== 'cancelada' &&
      a.id !== ignoreId &&
      (!docId || !a.doctorId || a.doctorId === docId)
  ).length;
}

function paintSlots(date, docId, prevTime) {
  const grid = $('#apSlots');
  if (!grid) return;
  const dow = new Date(date + 'T12:00:00').getDay();
  const wh = DB.settings.workHours[dow];
  if (!wh || DB.settings.holidays.includes(date)) {
    grid.innerHTML =
      '<p style="grid-column:1/-1; color:var(--danger); font-size:.9rem; margin:0;">Cerrado este día (domingo o día no laborable).</p>';
    $('#apSlotsHint').textContent = '';
    $('#btnWaitlist').style.display = DB.settings.modules.waitlist ? '' : 'none';
    return;
  }
  const toMin = (str) => {
    const [h, m] = (str || '09:00').split(':').map(Number);
    return h * 60 + (m || 0);
  };
  let startM = toMin(wh[0]),
    endM = toMin(wh[1]);
  const docObj = docId ? DB.doctors.find((d) => d.id === docId) : null;
  if (docObj && docObj.schedule) {
    const docRange = dow === 6 ? docObj.schedule.sat : docObj.schedule.wd;
    if (!docRange || !docRange[0] || !docRange[1]) {
      grid.innerHTML = `<p style="grid-column:1/-1; color:var(--danger); font-size:.9rem; margin:0;">${esc(docObj.name)} no atiende este día. Elige otra fecha u otro doctor.</p>`;
      $('#apSlotsHint').textContent = '';
      $('#btnWaitlist').style.display = DB.settings.modules.waitlist ? '' : 'none';
      return;
    }
    startM = Math.max(startM, toMin(docRange[0]));
    endM = Math.min(endM, toMin(docRange[1]));
  }
  const block = DB.settings.blockMinutes || 60,
    slots = [];
  for (let m = startM; m + block <= endM; m += block)
    slots.push(String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'));
  const capacity = slotCapacityFor(docId);
  const isSupabase = window.DATA_BACKEND === 'supabase';
  const dayAppts = isSupabase
    ? supabaseDayAppts.filter((a) => a.date === date && a.id !== editingApptId)
    : DB.appointments.filter(
        (a) =>
          a.date === date &&
          a.status !== 'cancelada' &&
          a.id !== editingApptId &&
          (!docId || a.doctorId === docId || !a.doctorId)
      );
  let anyFree = false;
  grid.innerHTML = slots
    .map((t) => {
      const count = countBookedForSlot(date, t, docId, dayAppts, editingApptId);
      const free = count < capacity;
      if (free) anyFree = true;
      return `<button type="button" class="slot" data-t="${t}" ${free ? '' : 'disabled'}>${t}</button>`;
    })
    .join('');
  grid.querySelectorAll('.slot:not(:disabled)').forEach((b) =>
    b.addEventListener('click', () => {
      grid.querySelectorAll('.slot').forEach((x) => x.classList.remove('sel'));
      b.classList.add('sel');
      apptTime = b.dataset.t;
    })
  );
  if (prevTime) {
    const b = grid.querySelector(`.slot[data-t="${prevTime}"]:not(:disabled)`);
    if (b) {
      b.classList.add('sel');
      apptTime = prevTime;
    }
  }
  $('#apSlotsHint').textContent = anyFree
    ? `Horarios disponibles (bloques de ${block} min).`
    : 'No hay horarios disponibles este día. Puedes apuntarte a la lista de espera.';
  $('#btnWaitlist').style.display = !anyFree && DB.settings.modules.waitlist ? '' : 'none';
}

function renderSlots() {
  const date = $('#apDate').value,
    docId = $('#apDoctor').value,
    grid = $('#apSlots');
  const prevTime = apptTime;
  apptTime = null;
  grid.innerHTML = '';
  if (!date) {
    $('#apSlotsHint').textContent = 'Selecciona una fecha para ver los horarios.';
    $('#btnWaitlist').style.display = 'none';
    return;
  }
  if (window.DATA_BACKEND === 'supabase') {
    const key = `${date}|${docId}`;
    if (supabaseDayApptsKey !== key) {
      supabaseDayAppts = [];
      supabaseDayApptsKey = key;
      supabaseDayApptsPromise = null;
    }
    if (!supabaseDayApptsPromise) {
      supabaseDayApptsPromise = window.dataSupabase
        .listAppointmentsByDate(date)
        .then((rows) => {
          if (supabaseDayApptsKey === key) supabaseDayAppts = rows || [];
        })
        .catch((error) => {
          console.warn('No se pudo consultar la disponibilidad de citas:', error);
        })
        .finally(() => {
          supabaseDayApptsPromise = null;
        });
    }
    grid.innerHTML =
      '<p style="grid-column:1/-1; color:var(--muted); font-size:.88rem; margin:0;">Consultando horarios disponibles…</p>';
    $('#apSlotsHint').textContent = '';
    $('#btnWaitlist').style.display = 'none';
    const currentDate = date;
    const currentDoc = docId;
    supabaseDayApptsPromise.then(() => {
      if ($('#apDate').value !== currentDate || $('#apDoctor').value !== currentDoc) return;
      paintSlots(currentDate, currentDoc, prevTime);
    });
    return;
  }
  paintSlots(date, docId, prevTime);
}
function notifyWaitlistForSlot(appt) {
  if (!appt || !DB.waitlist.length) return;
  const matches = DB.waitlist.filter((w) => w.date === appt.date);
  if (!matches.length) return;
  matches.forEach((w) => {
    if (w.userId)
      notify(
        w.userId,
        `¡Se liberó un horario! ${fmtDate(appt.date)} a las ${appt.time} h. Agenda antes de que se ocupe.`,
        'fa-hourglass-end'
      );
  });
  if (currentUser && ['admin', 'moderador'].includes(currentUser.role)) {
    toast(
      `Hay ${matches.length} paciente(s) en lista de espera para el ${fmtDateShort(appt.date)}. Se les notificó internamente.`,
      'info'
    );
  }
}
$('#btnWaitlist').addEventListener('click', async () => {
  const name = $('#apName').value.trim(),
    phone = $('#apPhone').value.trim(),
    date = $('#apDate').value;
  if (!name || !phoneOk(phone) || !date) {
    toast('Completa nombre, teléfono y fecha para unirte a la lista de espera.', 'warn');
    return;
  }
  const svc = DB.services.find((s) => s.id === $('#apService').value);
  if (window.DATA_BACKEND === 'supabase') {
    if (!currentUser) {
      toast('Inicia sesión como paciente para unirte a la lista de espera.', 'warn');
      return;
    }
    if (!window.dataSupabase?.createWaitlistEntry) {
      toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
      return;
    }
    try {
      const entry = await window.dataSupabase.createWaitlistEntry({
        name,
        phone,
        serviceId: svc?.id || null,
        date,
      });
      if (!entry) {
        toast('No se pudo registrar tu solicitud en la lista de espera. Inténtalo de nuevo.', 'error');
        return;
      }
      closeModal('apptModal');
      toast('Te unimos a la lista de espera. Te avisaremos cuando se libere un horario.', 'success');
    } catch (error) {
      toast(error?.message || 'No se pudo unir a la lista de espera. Inténtalo de nuevo.', 'error');
    }
    return;
  }
  DB.waitlist.unshift({
    id: uid(),
    userId: currentUser?.id || null,
    name,
    phone,
    serviceId: svc?.id,
    service: svc?.name || 'General',
    date,
    ts: Date.now(),
  });
  saveDB();
  closeModal('apptModal');
  toast('Te unimos a la lista de espera. Te avisaremos cuando se libere un horario.', 'success');
});
$('#apptForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#apError');
  err.style.display = 'none';
  const name = $('#apName').value.trim(),
    phone = $('#apPhone').value.trim(),
    email = $('#apEmail').value.trim().toLowerCase(),
    date = $('#apDate').value,
    coupon = $('#apCoupon').value.trim().toUpperCase(),
    notes = $('#apNotes').value.trim();
  let ok = true;
  ok = fieldValid($('#apName'), name.length >= 3) && ok;
  ok = fieldValid($('#apPhone'), phoneOk(phone)) && ok;
  ok = fieldValid($('#apEmail'), emailOk(email)) && ok;
  ok = fieldValid($('#apDate'), !!date && date >= dISO(0)) && ok;
  if (!ok) {
    if (date && date < dISO(0)) {
      err.textContent = 'Selecciona una fecha de hoy en adelante.';
      err.style.display = 'block';
    }
    return;
  }
  const dow = new Date(date + 'T12:00:00').getDay();
  if (!DB.settings.workHours[dow] || DB.settings.holidays.includes(date)) {
    err.textContent = 'No atendemos en domingo ni en días no laborables. Elige otra fecha.';
    err.style.display = 'block';
    return;
  }
  if (!apptTime) {
    err.textContent = 'Selecciona un horario disponible.';
    err.style.display = 'block';
    return;
  }
  const validCoupon = coupon ? findValidCoupon(coupon) : null;
  if (coupon && !validCoupon) {
    err.textContent = 'El cupón ingresado no es válido, está vencido o alcanzó su límite de usos.';
    err.style.display = 'block';
    return;
  }
  const svc = DB.services.find((s) => s.id === $('#apService').value);
  const doc = DB.doctors.find((d) => d.id === $('#apDoctor').value);
  const estPrice = svc ? applyDiscount(svc.price, 1, validCoupon) : 0;
  const data = {
    userId: currentUser?.id || null,
    name,
    phone,
    email,
    serviceId: svc?.id,
    service: svc?.name || 'General',
    doctorId: doc?.id || '',
    doctor: doc?.name || 'Por asignar',
    date,
    time: apptTime,
    notes,
    coupon: validCoupon ? validCoupon.code : '',
    discountPct: validCoupon ? validCoupon.pct : 0,
    status: 'pendiente',
  };
  const wasEdit = !!editingApptId;
  if (window.DATA_BACKEND === 'supabase') {
    if (!window.dataSupabase?.createAppointment) {
      err.textContent = 'No se pudo inicializar la conexión segura. Recarga la página.';
      err.style.display = 'block';
      return;
    }
    if (!currentUser) {
      err.textContent = 'Inicia sesión como paciente para agendar una cita en línea.';
      err.style.display = 'block';
      return;
    }
    const submitBtn = e.target.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      const svcId = $('#apService').value || null;
      const docId = $('#apDoctor').value || null;
      if (wasEdit) {
        const updated = await window.dataSupabase.rescheduleAppointment(editingApptId, {
          date,
          time: apptTime,
          notes,
          serviceId: svcId,
          doctorId: docId,
        });
        if (!updated) {
          err.textContent = 'No se pudo reprogramar la cita. Inténtalo de nuevo.';
          err.style.display = 'block';
          return;
        }
        const prevId = updated.previousAppointmentId || editingApptId;
        DB.appointments = DB.appointments.filter((a) => a.id !== prevId);
        const { previousAppointmentId: _prev, ...fresh } = updated;
        void _prev;
        DB.appointments.unshift(fresh);
      } else {
        const created = await window.dataSupabase.createAppointment({
          serviceId: svcId,
          doctorId: docId,
          date,
          time: apptTime,
          notes,
          couponCode: validCoupon ? validCoupon.code : null,
          priceAtBooking: Number(svc?.price) > 0 ? estPrice : null,
        });
        if (!created) {
          err.textContent = 'No se pudo registrar la cita. Inténtalo de nuevo.';
          err.style.display = 'block';
          return;
        }
        DB.appointments.unshift(created);
      }
      supabaseDayApptsKey = '';
      supabaseDayAppts = [];
      editingApptId = null;
      $('#apptForm').style.display = 'none';
      $('#apptSuccess').style.display = 'block';
      $('#apptSummary').innerHTML = `
        <div class="summary-row"><span>Paciente</span><b>${esc(name)}</b></div>
        <div class="summary-row"><span>Servicio</span><b>${esc(data.service)}</b></div>
        <div class="summary-row"><span>Doctor(a)</span><b>${esc(data.doctor)}</b></div>
        <div class="summary-row"><span>Fecha y hora</span><b>${fmtDate(date)} · ${esc(apptTime)} h</b></div>
        ${validCoupon ? `<div class="summary-row"><span>Cupón / Promo</span><b>${esc(validCoupon.code)} (${validCoupon.fixedPrice !== undefined ? 'tarifa ' + money(validCoupon.fixedPrice) : validCoupon.pct === 100 ? 'GRATIS' : '−' + validCoupon.pct + '%'})</b></div>` : ''}
        ${estPrice ? `<div class="summary-row"><span>Costo estimado</span><b>${money(estPrice)}</b></div>` : ''}
        <div class="summary-row" style="border:none;"><span>Estado</span><span class="status-badge st-pendiente">Pendiente de confirmación</span></div>`;
      $('#apptWaBtn').href =
        `https://wa.me/${DB.settings.whatsapp}?text=${encodeURIComponent(`Hola, soy ${name}. Acabo de ${wasEdit ? 'reprogramar' : 'agendar'} una cita de ${data.service} para el ${fmtDate(date)} a las ${apptTime} h.${validCoupon ? ' Cupón: ' + validCoupon.code + '.' : ''} Mi teléfono es ${phone}.`)}`;
      if (currentUser?.role === 'paciente') {
        await loadSupabasePatientAppointments();
        renderPatient();
      }
      toast(wasEdit ? 'Cita reprogramada.' : 'Cita agendada. Te confirmaremos en breve.', 'success');
    } catch (error) {
      err.textContent = error?.message || 'No se pudo guardar la cita. Inténtalo de nuevo.';
      err.style.display = 'block';
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
    return;
  }
  let appt = editingApptId ? DB.appointments.find((a) => a.id === editingApptId) : null;
  if (appt) {
    data.userId = appt.userId || currentUser?.id || null;
    Object.assign(appt, data);
    appt.status = 'pendiente';
    toast('Cita reprogramada.', 'success');
  } else {
    appt = { id: uid(), createdAt: Date.now(), ...data };
    DB.appointments.unshift(appt);
    DB.users
      .filter((x) => ['admin', 'moderador'].includes(x.role))
      .forEach((x) =>
        notify(
          x.id,
          `Nueva cita: ${name} · ${data.service} · ${fmtDateShort(date)} ${apptTime} h`,
          'fa-calendar-check',
          appt.id
        )
      );
    if (currentUser)
      notify(
        currentUser.id,
        `Tu cita de ${data.service} fue registrada para el ${fmtDateShort(date)} a las ${apptTime} h. Está pendiente de confirmación.`,
        'fa-calendar-check',
        appt.id
      );
  }
  if (validCoupon && !wasEdit) {
    if (validCoupon.scope === 'global') {
      const gc = DB.coupons.find((c) => c.code.toUpperCase() === validCoupon.code.toUpperCase());
      if (gc) gc.used = (gc.used || 0) + 1;
    } else if (currentUser) {
      const uc = (currentUser.coupons || []).find((c) => c.code.toUpperCase() === validCoupon.code.toUpperCase());
      if (uc) uc.used = true;
    }
  }
  saveDB();
  log(`Cita ${wasEdit ? 'reprogramada' : 'agendada'}: ${name} (${data.service})`);
  editingApptId = null;
  $('#apptForm').style.display = 'none';
  $('#apptSuccess').style.display = 'block';
  $('#apptSummary').innerHTML = `
    <div class="summary-row"><span>Paciente</span><b>${esc(name)}</b></div>
    <div class="summary-row"><span>Servicio</span><b>${esc(data.service)}</b></div>
    <div class="summary-row"><span>Doctor(a)</span><b>${esc(data.doctor)}</b></div>
    <div class="summary-row"><span>Fecha y hora</span><b>${fmtDate(date)} · ${esc(apptTime)} h</b></div>
    ${validCoupon ? `<div class="summary-row"><span>Cupón / Promo</span><b>${esc(validCoupon.code)} (${validCoupon.fixedPrice !== undefined ? 'tarifa ' + money(validCoupon.fixedPrice) : validCoupon.pct === 100 ? 'GRATIS' : '−' + validCoupon.pct + '%'})</b></div>` : ''}
    ${estPrice ? `<div class="summary-row"><span>Costo estimado</span><b>${money(estPrice)}</b></div>` : ''}
    <div class="summary-row" style="border:none;"><span>Estado</span><span class="status-badge st-pendiente">Pendiente de confirmación</span></div>`;
  $('#apptWaBtn').href =
    `https://wa.me/${DB.settings.whatsapp}?text=${encodeURIComponent(`Hola, soy ${name}. Acabo de agendar una cita de ${data.service} para el ${fmtDate(date)} a las ${apptTime} h.${validCoupon ? ' Cupón: ' + validCoupon.code + '.' : ''} Mi teléfono es ${phone}.`)}`;
  if (currentUser?.role === 'paciente') renderPatient();
  else if (currentUser) refreshApptViews();
});
$('#apptDoneBtn').addEventListener('click', () => closeModal('apptModal'));
function renderCitas(u) {
  const mine = DB.appointments
    .filter((a) => a.userId === u.id)
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  if (window.DATA_BACKEND === 'supabase' && supabaseApptsLoadedFor !== u.id && !supabaseApptsLoading) {
    $('#citasList').innerHTML =
      '<div class="empty"><i class="fa-solid fa-spinner fa-spin"></i><b>Cargando tus citas…</b></div>';
    loadSupabasePatientAppointments().then(() => {
      if (currentUser && currentUser.role === 'paciente') renderPatient();
    });
    return;
  }
  const upcoming = mine.filter((a) => a.date >= dISO(0) && ['pendiente', 'confirmada'].includes(a.status));
  const past = mine.filter((a) => !upcoming.includes(a));
  // Recordatorio limpieza 6 meses
  const cleanSvc = DB.services.find((s) => s.id === 's1' || s.id === 'service_1' || /limpieza/i.test(s.name));
  const lastClean = mine
    .filter(
      (a) =>
        ((cleanSvc && a.serviceId === cleanSvc.id) || /limpieza/i.test(a.service || '')) && a.status === 'completada'
    )
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const needClean = !lastClean || Date.now() - new Date(lastClean.date + 'T12:00:00') > 180 * 864e5;
  const card = (a) => {
    const svc = DB.services.find((s) => s.id === a.serviceId);
    const supa = window.DATA_BACKEND === 'supabase';
    const canModifyOwn = !supa || a.status === 'pendiente';
    const canReschedule = a.status === 'pendiente' || (!supa && a.status === 'confirmada');
    const canCancel = canModifyOwn && ['pendiente', 'confirmada'].includes(a.status);
    return `<div class="mini-card" style="display:flex; gap:16px; align-items:center; flex-wrap:wrap;">
      <span class="fc-ic" style="width:52px;height:52px;border-radius:15px;background:var(--primary-soft);color:var(--primary);display:flex;align-items:center;justify-content:center;font-size:1.2rem;"><i class="fa-solid ${esc(svc?.icon || 'fa-tooth')}"></i></span>
      <div style="flex:1; min-width:200px;"><b>${esc(a.service)}</b> · ${esc(a.doctor)}<br><small style="color:var(--muted);">${fmtDate(a.date)} · ${esc(a.time)} h</small></div>
      <span class="status-badge st-${a.status}">${a.status}</span>
      <div style="display:flex; gap:7px; flex-wrap:wrap;">
        ${canReschedule ? `<button class="btn btn-ghost btn-sm" onclick="rescheduleAppt('${a.id}')"><i class="fa-solid fa-calendar-days"></i> Reprogramar</button>` : ''}
        ${canCancel ? `<button class="btn btn-sm" style="background:#fde2e2; color:#b91c1c;" onclick="cancelAppt('${a.id}')"><i class="fa-solid fa-xmark"></i> Cancelar</button>` : ''}
        ${supa && a.status === 'confirmada' ? `<a class="btn btn-sm" style="background:#25d366; color:#fff;" href="https://wa.me/${esc(String(DB.settings.whatsapp || '').replace(/\D/g, ''))}?text=${encodeURIComponent('Hola, necesito cambiar o cancelar mi cita de ' + a.service + ' del ' + fmtDate(a.date) + ' a las ' + a.time + ' h.')}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> Cambiar por WhatsApp</a>` : ''}
        ${a.status === 'completada' ? `<button class="btn btn-accent btn-sm" onclick="openSurvey('${a.id}')"><i class="fa-solid fa-star"></i> Dejar reseña</button>` : ''}
      </div>
      ${a.status === 'completada' && svc?.postCare ? `<div style="flex-basis:100%; background:var(--primary-soft); border-radius:12px; padding:12px 16px; font-size:.88rem;"><b><i class="fa-solid fa-heart-pulse"></i> Cuidados postratamiento:</b> ${esc(svc.postCare)}</div>` : ''}
    </div>`;
  };
  $('#citasList').innerHTML =
    (needClean
      ? `<div class="mini-card" style="border-left:5px solid var(--accent);"><b><i class="fa-solid fa-bell" style="color:var(--accent-2);"></i> Recordatorio:</b> han pasado más de 6 meses desde tu última limpieza. ¡Agenda tu revisión de rutina! <button class="btn btn-accent btn-sm" style="margin-left:8px;" onclick="openAppt('${esc(cleanSvc?.id || '')}')">Agendar limpieza</button></div>`
      : '') +
    (upcoming.length ? `<h4 style="margin:18px 0 12px;">Próximas</h4>` + upcoming.map(card).join('') : '') +
    (past.length ? `<h4 style="margin:18px 0 12px;">Pasadas</h4>` + past.map(card).join('') : '') +
    (!mine.length
      ? `<div class="empty"><i class="fa-solid fa-calendar-xmark"></i><b>Aún no tienes citas</b><br>Agenda tu primera cita y empieza a cuidar tu sonrisa.</div>`
      : '');
}
function cancelAppt(id) {
  confirmAction('Cancelar cita', '¿Seguro que quieres cancelar esta cita?', async () => {
    const a = DB.appointments.find((x) => x.id === id);
    if (!a) return;
    if (window.DATA_BACKEND === 'supabase') {
      if (!window.dataSupabase?.cancelAppointment) {
        toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
        return;
      }
      try {
        const updated = await window.dataSupabase.cancelAppointment(id);
        if (!updated) {
          toast('No se pudo cancelar la cita. Inténtalo de nuevo.', 'error');
          return;
        }
        a.status = 'cancelada';
        supabaseDayApptsKey = '';
        supabaseDayAppts = [];
        renderPatient();
        toast('Cita cancelada.', 'info');
      } catch (error) {
        toast(error?.message || 'No se pudo cancelar la cita. Inténtalo de nuevo.', 'error');
      }
      return;
    }
    a.status = 'cancelada';
    saveDB();
    DB.users
      .filter((x) => ['admin', 'moderador'].includes(x.role))
      .forEach((x) =>
        notify(x.id, `Cita cancelada: ${a.name} · ${a.service} · ${fmtDateShort(a.date)}`, 'fa-calendar-xmark', a.id)
      );
    notifyWaitlistForSlot(a);
    renderPatient();
    toast('Cita cancelada.', 'info');
  });
}
function rescheduleAppt(id) {
  const a = DB.appointments.find((x) => x.id === id);
  if (a) openAppt(a.serviceId, a.coupon, a);
}
function renderTimeline(u) {
  const done = DB.appointments
    .filter((a) => a.userId === u.id && a.status === 'completada')
    .sort((a, b) => b.date.localeCompare(a.date));
  $('#timelineList').innerHTML = done.length
    ? done
        .map(
          (a) =>
            `<div class="tl-item"><b>${esc(a.service)}</b> · ${esc(a.doctor)}<br><small>${fmtDate(a.date)}</small></div>`
        )
        .join('')
    : '<p style="color:var(--muted);">Aún no tienes tratamientos completados.</p>';
}

/* --- Reseñas --- */
let reviewStars = 0,
  surveyStars = 0,
  surveyApptId = null,
  editingReviewId = null;
function starWidget(el, cb) {
  el.innerHTML = [1, 2, 3, 4, 5]
    .map(
      (i) =>
        `<i class="fa-solid fa-star" role="radio" aria-label="${i} estrellas" aria-checked="false" aria-posinset="${i}" aria-setsize="5" tabindex="${i === 1 ? '0' : '-1'}" data-i="${i}" style="transition:.15s;"></i>`
    )
    .join('');
  const stars = [...el.querySelectorAll('[role="radio"]')];
  stars.forEach((st) => {
    st.addEventListener('click', () => cb(+st.dataset.i));
    st.addEventListener('keydown', (e) => {
      const index = stars.indexOf(st);
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        const delta = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : -1;
        const next = stars[(index + delta + stars.length) % stars.length];
        cb(+next.dataset.i);
        next.focus();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        cb(+st.dataset.i);
      }
    });
  });
}
function paintStars(el, n) {
  if (!el) return;
  const stars = [...el.querySelectorAll('[role="radio"]')];
  stars.forEach((st) => {
    const value = +st.dataset.i;
    st.style.color = value <= n ? '#f5b301' : 'var(--border)';
    st.setAttribute('aria-checked', String(value === n));
    st.tabIndex = value === (n || 1) ? 0 : -1;
  });
}
starWidget($('#reviewStars'), (n) => {
  reviewStars = n;
  paintStars($('#reviewStars'), n);
});
starWidget($('#surveyStars'), (n) => {
  surveyStars = n;
  paintStars($('#surveyStars'), n);
});
$('#btnSubmitReview').addEventListener('click', async () => {
  const u = currentUser;
  if (!u) {
    toast('Inicia sesión para enviar una reseña.', 'warn');
    return;
  }
  const text = $('#reviewText').value.trim();
  if (!reviewStars) {
    toast('Selecciona una calificación.', 'warn');
    return;
  }
  if (text.length < 5) {
    toast('Escribe un comentario breve.', 'warn');
    return;
  }
  if (containsBanned(text)) {
    toast('Tu reseña contiene palabras no permitidas.', 'error');
    return;
  }
  const existing = editingReviewId ? DB.reviews.find((r) => r.id === editingReviewId && r.userId === u.id) : null;
  const status = DB.settings.moderationRequired ? 'pendiente' : 'aprobada';
  if (isSupabaseBackend()) {
    if (!window.dataSupabase?.createReview) {
      toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
      return;
    }
    const submitBtn = $('#btnSubmitReview');
    if (submitBtn) submitBtn.disabled = true;
    try {
      let saved;
      if (existing) {
        saved = await window.dataSupabase.updateMyReview(existing.id, { rating: reviewStars, body: text });
      } else {
        const apptId =
          surveyApptId && DB.appointments.some((a) => a.id === surveyApptId) ? surveyApptId : null;
        saved = await window.dataSupabase.createReview({ rating: reviewStars, body: text, appointmentId: apptId });
      }
      if (!saved) throw new Error('No se pudo guardar la reseña.');
      const idx = DB.reviews.findIndex((r) => r.id === saved.id);
      if (idx >= 0) DB.reviews[idx] = saved;
      else DB.reviews.unshift(saved);
      editingReviewId = null;
      supabaseReviewsLoaded = false;
      saveDB();
      $('#reviewText').value = '';
      reviewStars = 0;
      paintStars($('#reviewStars'), 0);
      renderMyReviews(u);
      renderTestimonials();
      toast(
        saved.status === 'pendiente'
          ? 'Reseña enviada. Se publicará tras la aprobación del moderador.'
          : '¡Gracias por tu reseña!',
        'success'
      );
    } catch (error) {
      console.error('No se pudo enviar la reseña a Supabase:', error);
      toast('No se pudo enviar tu reseña: ' + (error?.message || 'inténtalo de nuevo.'), 'error');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
    return;
  }
  if (existing) {
    existing.stars = reviewStars;
    existing.text = text;
    existing.status = status;
    existing.ts = Date.now();
  } else {
    DB.reviews.unshift({
      id: uid(),
      userId: u.id,
      name: u.name,
      avatar: avatarFor(u),
      stars: reviewStars,
      text,
      status,
      ts: Date.now(),
      featured: false,
    });
  }
  editingReviewId = null;
  saveDB();
  $('#reviewText').value = '';
  reviewStars = 0;
  paintStars($('#reviewStars'), 0);
  renderMyReviews(u);
  renderTestimonials();
  toast(
    status === 'pendiente'
      ? 'Reseña enviada. Se publicará tras la aprobación del moderador.'
      : '¡Gracias por tu reseña!',
    'success'
  );
});
function renderMyReviews(u) {
  if (isSupabaseBackend() && supabaseMyReviewsLoadedFor !== u.id && !supabaseMyReviewsLoading) {
    $('#reviewsList').innerHTML =
      '<div class="empty"><i class="fa-solid fa-spinner fa-spin"></i><b>Cargando tus reseñas…</b></div>';
    loadSupabaseMyReviews().then(() => {
      if (currentUser && currentUser.id === u.id) renderMyReviews(currentUser);
    });
    return;
  }
  const list = DB.reviews.filter((r) => r.userId === u.id).sort((a, b) => b.ts - a.ts);
  $('#reviewsList').innerHTML = list.length
    ? list
        .map(
          (r) => `
    <div class="mini-card"><div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">${starsHTML(r.stars)}<span class="status-badge st-${r.status}">${r.status}</span></div>
    <p style="margin:10px 0;">${esc(r.text)}</p><small style="color:var(--muted);">${timeAgo(r.ts)}</small>
    <div style="display:flex; gap:7px; margin-top:10px;"><button class="btn btn-ghost btn-sm" onclick="editReview('${r.id}')"><i class="fa-solid fa-pen"></i> Editar</button><button class="btn btn-sm" style="background:#fde2e2; color:#b91c1c;" onclick="deleteReview('${r.id}')"><i class="fa-solid fa-trash"></i> Eliminar</button></div></div>`
        )
        .join('')
    : `<div class="empty"><i class="fa-solid fa-star"></i><b>Aún no hay reseñas</b><br>Cuando compartas tu experiencia, aparecerá aquí.</div>`;
}
function editReview(id) {
  const r = DB.reviews.find((x) => x.id === id);
  if (!r) return;
  editingReviewId = r.id;
  $('#reviewText').value = r.text;
  reviewStars = r.stars;
  paintStars($('#reviewStars'), r.stars);
  switchPTab('resenas');
  $('#reviewText').focus();
  toast('Edita tu reseña y presiona Enviar reseña para guardar.', 'info');
}
function deleteReview(id) {
  confirmAction('Eliminar reseña', '¿Seguro que quieres eliminar esta reseña?', async () => {
    if (editingReviewId === id) editingReviewId = null;
    if (isSupabaseBackend()) {
      if (!window.dataSupabase?.deleteMyReview) {
        toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
        return;
      }
      try {
        await window.dataSupabase.deleteMyReview(id);
        DB.reviews = DB.reviews.filter((r) => r.id !== id);
        saveDB();
        renderMyReviews(currentUser);
        renderTestimonials();
        toast('Reseña eliminada.', 'success');
      } catch (error) {
        console.error('No se pudo eliminar la reseña en Supabase:', error);
        toast('No se pudo eliminar la reseña: ' + (error?.message || 'inténtalo de nuevo.'), 'error');
      }
      return;
    }
    DB.reviews = DB.reviews.filter((r) => r.id !== id);
    saveDB();
    renderMyReviews(currentUser);
    renderTestimonials();
  });
}
function openSurvey(apptId) {
  surveyApptId = apptId;
  surveyStars = 0;
  paintStars($('#surveyStars'), 0);
  $('#surveyText').value = '';
  openModal('surveyModal');
}
$('#btnSurveySend').addEventListener('click', () => {
  if (!surveyStars) {
    toast('Selecciona una calificación.', 'warn');
    return;
  }
  const a = DB.appointments.find((x) => x.id === surveyApptId);
  if (a) {
    a.survey = { stars: surveyStars, text: $('#surveyText').value.trim(), ts: Date.now() };
    saveDB();
  }
  closeModal('surveyModal');
  toast('¡Gracias por tu respuesta!', 'success');
});
$('#btnSurveyReview').addEventListener('click', async () => {
  if (!surveyStars) {
    toast('Selecciona una calificación.', 'warn');
    return;
  }
  if (!currentUser) {
    toast('Inicia sesión para publicar una reseña.', 'warn');
    return;
  }
  const text = $('#surveyText').value.trim() || 'Buena experiencia en Colmenares Dental Studio.';
  const a = DB.appointments.find((x) => x.id === surveyApptId);
  if (a) a.survey = { stars: surveyStars, text, ts: Date.now() };
  if (isSupabaseBackend()) {
    if (!window.dataSupabase?.createReview) {
      toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
      return;
    }
    const reviewBtn = $('#btnSurveyReview');
    if (reviewBtn) reviewBtn.disabled = true;
    try {
      const saved = await window.dataSupabase.createReview({
        rating: surveyStars,
        body: text,
        appointmentId: surveyApptId,
      });
      if (!saved) throw new Error('No se pudo guardar la reseña.');
      DB.reviews.unshift(saved);
      supabaseReviewsLoaded = false;
      saveDB();
      closeModal('surveyModal');
      renderMyReviews(currentUser);
      renderTestimonials();
      toast('Reseña enviada. ¡Gracias por compartir tu experiencia!', 'success');
    } catch (error) {
      console.error('No se pudo enviar la reseña del cuestionario a Supabase:', error);
      toast('No se pudo enviar tu reseña: ' + (error?.message || 'inténtalo de nuevo.'), 'error');
    } finally {
      if (reviewBtn) reviewBtn.disabled = false;
    }
    return;
  }
  DB.reviews.unshift({
    id: uid(),
    userId: currentUser.id,
    name: currentUser.name,
    avatar: avatarFor(currentUser),
    stars: surveyStars,
    text,
    status: DB.settings.moderationRequired ? 'pendiente' : 'aprobada',
    ts: Date.now(),
    featured: false,
  });
  saveDB();
  closeModal('surveyModal');
  renderMyReviews(currentUser);
  renderTestimonials();
  toast('Reseña enviada. ¡Gracias por compartir tu experiencia!', 'success');
});
function dismissSurveyIfPending() {
  if (!surveyApptId) return;
  const a = DB.appointments.find((x) => x.id === surveyApptId);
  if (a && !a.survey) {
    a.surveyDismissed = true;
    saveDB();
  }
}
$('#surveyModal [data-close="surveyModal"]')?.addEventListener('click', dismissSurveyIfPending);
$('#surveyModal').addEventListener('click', (e) => {
  if (e.target.id === 'surveyModal') dismissSurveyIfPending();
});

/* --- Configuración del paciente --- */
function renderConfig(u) {
  $('#cfgNewEmail').value = u.email;
  $('#cfgUsername').value = u.email;
  const coupons = u.coupons || [];
  $('#configCoupons').innerHTML = coupons.length
    ? coupons
        .map(
          (c) =>
            `<div class="coupon-code" style="margin-bottom:8px; ${c.used ? 'opacity:.55;' : ''}"><span style="flex:1;">${esc(c.code)} · −${c.pct}%</span><span class="status-badge ${c.used ? 'st-cancelada' : c.expires >= dISO(0) ? 'st-aprobada' : 'st-pendiente'}">${c.used ? 'Usado' : c.expires >= dISO(0) ? 'Activo' : 'Vencido'}</span></div>`
        )
        .join('')
    : '<p style="color:var(--muted); font-size:.85rem;">No tienes cupones. Regístrate con un código de referido o aprovecha las promociones vigentes.</p>';
  $('#prefWa').checked = !!u.prefs.wa;
  $('#prefEmail').checked = !!u.prefs.email;
  $('#prefPromo').checked = !!u.prefs.promo;
  $('#prefPublic').checked = !!u.prefs.public;
  $('#myReferralCode').textContent = u.referralCode || '—';
  $('#referralRewardTxt').textContent = DB.settings.referral.reward || 'un beneficio especial';
  $('#referralsList').innerHTML = (u.referrals || []).length
    ? `<b>Amigos referidos (${u.referrals.length}):</b>` +
      u.referrals
        .map(
          (r) =>
            `<div style="padding:7px 0; border-bottom:1px solid var(--border);">👤 ${esc(r.name)} · <small style="color:var(--muted);">${timeAgo(r.date)}</small> · <span style="color:var(--success); font-weight:700;">+${esc(r.reward)}</span></div>`
        )
        .join('')
    : '<p style="color:var(--muted);">Aún no tienes referidos. ¡Comparte tu código!</p>';
}
$('#securitySettingsForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const u = currentUser;
  const np = $('#cfgNewPass').value,
    ne = $('#cfgNewEmail').value.trim().toLowerCase();
  if (np && pwStrength(np) < 3) {
    toast('La contraseña debe ser más fuerte.', 'error');
    return;
  }
  if (ne && !emailOk(ne)) {
    toast('Correo no válido.', 'error');
    return;
  }
  if (window.DATA_BACKEND === 'supabase') {
    try {
      if (np) await window.dataSupabase.updatePassword(np);
      if (ne && ne !== String(u.email || '').toLowerCase()) await window.dataSupabase.updateEmail(ne);
      $('#cfgNewPass').value = '';
      $('#cfgUsername').value = ne || u.email;
      toast(
        ne && ne !== String(u.email || '').toLowerCase()
          ? 'Revisa tu correo para confirmar el nuevo correo electrónico.'
          : 'Datos de seguridad actualizados.',
        'success'
      );
    } catch (error) {
      toast(error?.message || 'No se pudieron guardar los cambios de seguridad.', 'error');
    }
    return;
  }
  if (ne && DB.users.some((x) => x.id !== u.id && x.email.toLowerCase() === ne)) {
    toast('Ese correo ya está en uso.', 'error');
    return;
  }
  if (np) await setUserPassword(u, np);
  if (ne) u.email = ne;
  saveDB();
  $('#cfgNewPass').value = '';
  $('#cfgUsername').value = u.email;
  toast('Datos de seguridad actualizados.', 'success');
});
['prefWa', 'prefEmail', 'prefPromo', 'prefPublic'].forEach((id) =>
  $('#' + id).addEventListener('change', (e) => {
    if (!currentUser) return;
    const map = { prefWa: 'wa', prefEmail: 'email', prefPromo: 'promo', prefPublic: 'public' };
    currentUser.prefs[map[id]] = e.target.checked;
    saveDB();
    if (window.DATA_BACKEND === 'supabase') {
      toast('Preferencia aplicada en este dispositivo.', 'info');
      if (window.dataSupabase?.updatePreferencesMine) {
        window.dataSupabase
          .updatePreferencesMine(currentUser.prefs)
          .then(() => toast('Preferencia guardada en tu cuenta.', 'success'))
          .catch((error) =>
            toast('No se pudo guardar la preferencia: ' + (error?.message || 'inténtalo de nuevo.'), 'error')
          );
      }
    } else {
      toast('Preferencia guardada.', 'success');
    }
  })
);
$('#btnCopyRef').addEventListener('click', () => {
  const code = currentUser?.referralCode || '';
  if (!code) {
    toast('Aún no tienes un código de referido disponible.', 'warn');
    return;
  }
  if (navigator.clipboard?.writeText) {
    navigator.clipboard
      .writeText(code)
      .then(() => toast('Código de referido copiado.', 'success'))
      .catch(() => toast('No se pudo copiar automáticamente. Código: ' + code, 'warn'));
  } else {
    toast('No se pudo copiar automáticamente. Código: ' + code, 'warn');
  }
});
$('#btnDownloadData').addEventListener('click', () => {
  const u = currentUser;
  download(
    'mis-datos-colmenares.json',
    JSON.stringify(
      {
        perfil: { nombre: u.name, correo: u.email, teléfono: u.phone, nacimiento: u.birth, ...u.profile },
        fichaDental: u.medical,
        citas: DB.appointments.filter((a) => a.userId === u.id),
        resenas: DB.reviews.filter((r) => r.userId === u.id),
        publicaciones: DB.posts.filter((p) => p.userId === u.id),
        pagos: DB.payments.filter((p) => p.userId === u.id),
      },
      null,
      2
    )
  );
  toast('Tus datos se descargaron.', 'success');
});
$('#btnDeleteAccount').addEventListener('click', () => {
  if (!currentUser) return;
  if (window.DATA_BACKEND === 'supabase') {
    confirmAction(
      'Eliminar mi cuenta',
      'Por seguridad, la eliminación de cuentas con Supabase se gestiona desde el consultorio. ¿Quieres cerrar sesión y solicitar la eliminación por WhatsApp?',
      () => {
        const wa = String(DB.settings.whatsapp || '').replace(/\D/g, '');
        if (wa) {
          window.open(
            `https://wa.me/${wa}?text=${encodeURIComponent('Hola, solicito la eliminación de mi cuenta y datos personales.')}`,
            '_blank',
            'noopener'
          );
        } else {
          toast('Contacta al consultorio para solicitar la eliminación de tu cuenta.', 'info');
        }
      }
    );
    return;
  }
  confirmAction(
    'Eliminar mi cuenta',
    'Se eliminarán tu perfil, citas y publicaciones. Esta acción no se puede deshacer.',
    () => {
      const uidToDelete = currentUser.id;
      DB.users = DB.users.filter((x) => x.id !== uidToDelete);
      DB.appointments = DB.appointments.filter((a) => a.userId !== uidToDelete);
      DB.posts = DB.posts.filter((p) => p.userId !== uidToDelete);
      DB.reviews = DB.reviews.filter((r) => r.userId !== uidToDelete);
      DB.comments = DB.comments.filter((c) => c.userId !== uidToDelete);
      DB.photos = DB.photos.filter((p) => p.userId !== uidToDelete);
      DB.notifications = DB.notifications.filter((n) => n.userId !== uidToDelete);
      delete DB.records[uidToDelete];
      saveDB();
      logout();
      toast('Cuenta eliminada.', 'info');
    }
  );
});

/* --- Vista de visitante / perfil público (propio o de otro paciente) --- */
let prevViewBeforeVisitor = 'public';
async function openPublicProfile(userId) {
  if (window.DATA_BACKEND === 'supabase') {
    prevViewBeforeVisitor =
      $('#patientView').style.display !== 'none'
        ? 'patient'
        : $('#modView').style.display !== 'none'
          ? 'mod'
          : $('#adminView').style.display !== 'none'
            ? 'admin'
            : 'public';
    try {
      const profile = await window.dataSupabase.getPublicProfile(userId);
      if (!profile) {
        toast('Este perfil no está disponible públicamente.', 'warn');
        return;
      }
      const cover = safeUrl(profile.cover);
      const vCover = $('#vCover');
      if (cover) {
        vCover.src = cover;
        vCover.hidden = false;
        vCover.closest('.profile-cover')?.classList.remove('is-empty');
      } else {
        vCover.removeAttribute('src');
        vCover.hidden = true;
        vCover.closest('.profile-cover')?.classList.add('is-empty');
      }
      $('#vAvatar').src = safeUrl(profile.avatar) || avatarFor({ name: profile.name });
      $('#vName').textContent = profile.name;
      $('#vHandle').textContent = handleOf({ name: profile.name });
      $('#vBio').textContent = profile.bio || '';
      $('#vBadges').innerHTML = '';
      $('#vPublicInfo').innerHTML = '';
      $('#vPosts').innerHTML = '<p style="color:var(--muted);">Sin publicaciones públicas.</p>';
      $('#vReviews').innerHTML = '<p style="color:var(--muted);">Sin reseñas publicadas.</p>';
      showView('visitor');
    } catch (error) {
      console.error('No se pudo cargar el perfil público:', error);
      toast('No se pudo cargar el perfil público.', 'error');
    }
    return;
  }
  const u = DB.users.find((x) => x.id === userId);
  if (!u) return;
  prevViewBeforeVisitor =
    $('#patientView').style.display !== 'none'
      ? 'patient'
      : $('#modView').style.display !== 'none'
        ? 'mod'
        : $('#adminView').style.display !== 'none'
          ? 'admin'
          : 'public';
  if (!u.prefs?.public || DB.settings.profile.publicProfiles === false) {
    toast(
      currentUser?.id === u.id ? 'Tu perfil público está desactivado en Configuración.' : 'Este perfil es privado.',
      'warn'
    );
    return;
  }
  const pr = u.privacy || {};
  const cover = safeUrl(u.cover, DEMO_MODE ? DEFAULT_COVERS[0] : '');
  const vCover = $('#vCover');
  if (cover) {
    vCover.src = cover;
    vCover.hidden = false;
    vCover.closest('.profile-cover')?.classList.remove('is-empty');
  } else {
    vCover.removeAttribute('src');
    vCover.hidden = true;
    vCover.closest('.profile-cover')?.classList.add('is-empty');
  }
  const avatarSrc = safeUrl(u.avatar) || avatarFor({ name: u.name });
  $('#vAvatar').src = avatarSrc;
  $('#vName').textContent = u.name;
  $('#vHandle').textContent = handleOf(u);
  $('#vBio').textContent = pr.bio === 'publica' ? u.bio || u.profile.bio || '' : '';
  $('#vBadges').innerHTML = computeBadges(u)
    .map((b) => `<span class="badge-item"><i class="fa-solid ${esc(b.icon)}"></i> ${esc(b.label)}</span>`)
    .join('');
  // Solo campos explícitamente públicos — NUNCA teléfono, correo, citas ni ficha médica
  const pubItems = [];
  if (pr.city === 'publica' && u.profile.city)
    pubItems.push(
      `<span><i class="fa-solid fa-location-dot" style="color:var(--primary);"></i> ${esc(u.profile.city)}</span>`
    );
  if (pr.job === 'publica' && u.profile.job)
    pubItems.push(
      `<span><i class="fa-solid fa-briefcase" style="color:var(--primary);"></i> ${esc(u.profile.job)}</span>`
    );
  if (pr.interests === 'publica' && u.profile.interests)
    pubItems.push(
      `<span><i class="fa-solid fa-heart" style="color:var(--primary);"></i> ${esc(u.profile.interests)}</span>`
    );
  if (pr.gender === 'publica' && u.profile.gender)
    pubItems.push(
      `<span><i class="fa-solid fa-user" style="color:var(--primary);"></i> ${esc(u.profile.gender)}</span>`
    );
  if (pr.birth === 'publica' && u.birth)
    pubItems.push(
      `<span><i class="fa-solid fa-cake-candles" style="color:var(--primary);"></i> ${fmtDate(u.birth)}</span>`
    );
  pubItems.push(
    `<span><i class="fa-solid fa-calendar-days" style="color:var(--primary);"></i> Paciente desde ${new Date(u.createdAt).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}</span>`
  );
  if ($('#vPublicInfo')) $('#vPublicInfo').innerHTML = pubItems.join('');
  const posts = DB.posts.filter((p) => p.userId === u.id && p.privacy === 'publica' && p.status === 'aprobada');
  $('#vPosts').innerHTML = posts.length
    ? posts
        .map(
          (p) =>
            `<div style="border-bottom:1px solid var(--border); padding:12px 0;"><p style="margin:0;">${esc(p.text)}</p>${p.img ? `<img src="${esc(safeUrl(p.img))}" alt="" style="max-height:200px; border-radius:10px; margin-top:8px;">` : ''}<small style="color:var(--muted); display:block; margin-top:4px;">${timeAgo(p.ts)}</small></div>`
        )
        .join('')
    : '<p style="color:var(--muted);">Sin publicaciones públicas.</p>';
  const revs = DB.reviews.filter((r) => r.userId === u.id && r.status === 'aprobada');
  $('#vReviews').innerHTML = revs.length
    ? revs
        .map(
          (r) =>
            `<div style="border-bottom:1px solid var(--border); padding:12px 0;">${starsHTML(r.stars)}<p style="margin:6px 0;">${esc(r.text)}</p><small style="color:var(--muted);">${timeAgo(r.ts)}</small></div>`
        )
        .join('')
    : '<p style="color:var(--muted);">Sin reseñas publicadas.</p>';
  showView('visitor');
}
$('#btnVisitorView').addEventListener('click', () => {
  if (currentUser) openPublicProfile(currentUser.id);
});
$('#btnBackFromVisitor').addEventListener('click', () => {
  if (prevViewBeforeVisitor === 'patient' && currentUser?.role === 'paciente') {
    showView('patient');
    renderPatient();
  } else if (prevViewBeforeVisitor === 'mod' && ['moderador', 'admin'].includes(currentUser?.role)) {
    showView('mod');
    renderMod(currentModSection);
  } else if (prevViewBeforeVisitor === 'admin' && currentUser?.role === 'admin') {
    showView('admin');
    renderAdmin(currentAdminSection);
  } else showView('public');
});

/* ---------- Paneles: navegación ---------- */
$$('#modSidebar .side-link[data-mod]').forEach((b) =>
  b.addEventListener('click', () => {
    $$('#modSidebar .side-link').forEach((x) => x.classList.remove('on'));
    b.classList.add('on');
    renderMod(b.dataset.mod);
    $('#modSidebar').classList.remove('open');
  })
);
$$('#adminSidebar .side-link[data-admin]').forEach((b) =>
  b.addEventListener('click', () => {
    $$('#adminSidebar .side-link').forEach((x) => x.classList.remove('on'));
    b.classList.add('on');
    renderAdmin(b.dataset.admin);
    $('#adminSidebar').classList.remove('open');
  })
);
$('#modExit').addEventListener('click', () => showView('public'));
$('#adminExit').addEventListener('click', () => showView('public'));
$('#adminModLink').addEventListener('click', () => {
  if (!guardRole(['admin'])) return;
  showView('mod');
  renderMod('dashboard');
});
$('#modBackAdmin').addEventListener('click', () => {
  if (!guardRole(['admin'])) return;
  showView('admin');
  renderAdmin('dashboard');
});
$('#modLogout').addEventListener('click', () => logout());
$('#adminLogout').addEventListener('click', () => logout());
$('#modSideToggle').addEventListener('click', () => $('#modSidebar').classList.toggle('open'));
$('#adminSideToggle').addEventListener('click', () => $('#adminSidebar').classList.toggle('open'));
function panelCounts() {
  const pr =
    DB.reviews.filter((r) => r.status === 'pendiente').length +
    DB.comments.filter((c) => c.status === 'pendiente').length;
  const rp = DB.reports.filter((r) => r.status === 'pendiente').length;
  const ms = DB.messages.filter((m) => !m.read && !m.archived).length;
  const set = (id, n) => {
    const el = $(id);
    el.textContent = n;
    el.style.display = n ? '' : 'none';
  };
  set('#modCntReviews', pr);
  set('#modCntReports', rp);
  set('#modCntMsg', ms);
}
function statCard(icon, color, val, label) {
  return `<div class="stat-card"><span class="st-ic" style="background:${color}22; color:${color};"><i class="fa-solid ${icon}"></i></span><div><b>${val}</b><span>${label}</span></div></div>`;
}
function apptStatusBadge(s) {
  return `<span class="status-badge st-${s}">${s}</span>`;
}
function reviewStatusBadge(s) {
  return `<span class="status-badge st-${s}">${s}</span>`;
}

/* ---------- MODERADOR ---------- */
let currentModSection = 'dashboard',
  currentAdminSection = 'dashboard',
  revFilter = 'pendiente',
  msgFilter = 'activos',
  supabaseReviewsLoaded = false,
  supabaseReviewsLoading = false;
async function loadSupabaseModerationReviews() {
  if (!isSupabaseBackend() || supabaseReviewsLoading) return;
  if (!window.dataSupabase?.listReviewsForModeration) return;
  supabaseReviewsLoading = true;
  try {
    const [reviews, comments] = await Promise.all([
      window.dataSupabase.listReviewsForModeration(),
      window.dataSupabase.listCommentsForModeration ? window.dataSupabase.listCommentsForModeration() : Promise.resolve([]),
    ]);
    DB.reviews = Array.isArray(reviews) ? reviews : [];
    DB.comments = Array.isArray(comments) ? comments : [];
    supabaseReviewsLoaded = true;
  } catch (error) {
    console.error('No se pudieron cargar las reseñas/comentarios de Supabase:', error);
    toast('No se pudieron cargar las reseñas y comentarios: ' + (error?.message || 'inténtalo de nuevo.'), 'error');
  } finally {
    supabaseReviewsLoading = false;
  }
}
function renderMod(section) {
  if (!requireRole(['moderador', 'admin'])) return;
  currentModSection = section;
  $$('#modSidebar .side-link[data-mod]').forEach((x) => x.classList.toggle('on', x.dataset.mod === section));
  const titles = {
    dashboard: 'Resumen',
    reviews: 'Reseñas y comentarios',
    posts: 'Publicaciones',
    media: 'Fotos y perfiles',
    reports: 'Reportes',
    appointments: 'Citas',
    waitlist: 'Lista de espera',
    patients: 'Pacientes',
    clinical: 'Funciones clínicas',
    messages: 'Mensajes',
    wall: 'Muro del consultorio',
    words: 'Palabras prohibidas',
    logs: 'Bitácora',
  };
  $('#modTitle').textContent = titles[section] || 'Panel';
  const asAdmin = currentUser.role === 'admin';
  $('#modUserChip').textContent = currentUser.name + ' · ' + (asAdmin ? 'Administrador' : 'Moderador');
  $('#modBackAdmin').style.display = asAdmin ? '' : 'none';
  $('#modSidebar .logo small').textContent = asAdmin ? 'Moderación (admin)' : 'Panel Moderador';
  if (isSupabaseBackend() && !supabaseReviewsLoaded && !supabaseReviewsLoading) {
    loadSupabaseModerationReviews().then(() => {
      if (!$('#modView') || $('#modView').style.display === 'none') return;
      if (currentModSection === 'reviews') renderMod('reviews');
      else panelCounts();
    });
  }
  panelCounts();
  const c = $('#modContent');
  if (section === 'dashboard') {
    const today = dISO(0);
    c.innerHTML = `<div class="stat-grid">
      ${statCard('fa-star', '#f5b301', DB.reviews.filter((r) => r.status === 'pendiente').length, 'Reseñas pendientes')}
      ${statCard('fa-flag', '#e5484d', DB.reports.filter((r) => r.status === 'pendiente').length, 'Reportes pendientes')}
      ${statCard('fa-calendar-check', '#0F8B8D', DB.appointments.filter((a) => a.date === today && a.status !== 'cancelada').length, 'Citas de hoy')}
      ${statCard('fa-envelope', '#7c5cd6', DB.messages.filter((m) => !m.read && !m.archived).length, 'Mensajes sin leer')}
    </div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th>Actividad reciente</th><th>Usuario</th><th>Fecha</th></tr></thead><tbody>
    ${
      DB.logs
        .slice(0, 8)
        .map(
          (l) =>
            `<tr><td>${esc(l.action)}</td><td>${esc(l.user)}</td><td>${new Date(l.ts).toLocaleString('es-MX')}</td></tr>`
        )
        .join('') || '<tr><td colspan="3">Sin actividad.</td></tr>'
    }
    </tbody></table></div>`;
  } else if (section === 'reviews') {
    if (isSupabaseBackend() && !supabaseReviewsLoaded && !supabaseReviewsLoading) {
      c.innerHTML =
        '<div class="empty"><i class="fa-solid fa-spinner fa-spin"></i><b>Cargando reseñas y comentarios…</b></div>';
      loadSupabaseModerationReviews().then(() => {
        if (currentUser && $('#modView').style.display !== 'none' && currentModSection === 'reviews') {
          renderMod('reviews');
        }
      });
      return;
    }
    c.innerHTML = `<div class="filter-bar"><div class="pill-tabs" id="revFilter">
      ${['pendiente', 'aprobada', 'rechazada', 'todas'].map((f) => `<button class="${revFilter === f ? 'on' : ''}" data-f="${f}">${f[0].toUpperCase() + f.slice(1)}</button>`).join('')}
    </div></div><div id="revList"></div><h3 style="margin:28px 0 14px;">Comentarios en publicaciones</h3><div id="comList"></div>`;
    const draw = (f) => {
      revFilter = f;
      const list = DB.reviews.filter((r) => f === 'todas' || r.status === f);
      $('#revList').innerHTML = list.length
        ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Paciente</th><th>Calificación</th><th>Comentario</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
      ${list
        .map(
          (
            r
          ) => `<tr><td><img class="avatar-sm" src="${esc(r.avatar || avatarFor({ name: r.name }))}" alt=""> ${esc(r.name)}<br><small style="color:var(--muted);">${timeAgo(r.ts)}</small></td><td>${starsHTML(r.stars)}</td><td style="max-width:320px;">${esc(r.text)}${r.reply ? `<div style="background:var(--primary-soft); border-radius:8px; padding:8px 10px; margin-top:6px; font-size:.82rem;"><b>Respuesta del consultorio:</b> ${esc(r.reply)}</div>` : ''}</td><td>${reviewStatusBadge(r.status)}</td>
      <td><div class="tbl-actions">
        <button class="mini-btn ok" title="Aprobar" onclick="modReview('${r.id}','aprobada')"><i class="fa-solid fa-check"></i></button>
        <button class="mini-btn" title="Rechazar" onclick="modReview('${r.id}','rechazada')"><i class="fa-solid fa-xmark"></i></button>
        <button class="mini-btn" title="${r.featured ? 'Quitar destacado' : 'Destacar'}" style="${r.featured ? 'color:#f5b301; border-color:#f5b301;' : ''}" onclick="modFeature('${r.id}')"><i class="fa-solid fa-star"></i></button>
        <button class="mini-btn" title="Responder" onclick="modReply('${r.id}')"><i class="fa-solid fa-reply"></i></button>
        <button class="mini-btn" title="Editar" onclick="modEditReview('${r.id}')"><i class="fa-solid fa-pen"></i></button>
        <button class="mini-btn danger" title="Eliminar" onclick="modDeleteReview('${r.id}')"><i class="fa-solid fa-trash"></i></button>
      </div></td></tr>`
        )
        .join('')}</tbody></table></div>`
        : '<div class="empty"><i class="fa-solid fa-star"></i>Sin reseñas en este filtro.</div>';
      const cl = DB.comments.filter((cm) => f === 'todas' || cm.status === f);
      $('#comList').innerHTML = cl.length
        ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Usuario</th><th>Comentario</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
      ${cl
        .map(
          (
            cm
          ) => `<tr><td>${esc(cm.name)}</td><td style="max-width:340px;">${esc(cm.text)}</td><td>${reviewStatusBadge(cm.status)}</td><td><div class="tbl-actions">
        <button class="mini-btn ok" onclick="modComment('${cm.id}','aprobada')"><i class="fa-solid fa-check"></i></button>
        <button class="mini-btn" onclick="modComment('${cm.id}','rechazada')"><i class="fa-solid fa-xmark"></i></button>
        <button class="mini-btn danger" onclick="modDeleteComment('${cm.id}')"><i class="fa-solid fa-trash"></i></button></div></td></tr>`
        )
        .join('')}</tbody></table></div>`
        : '<div class="empty"><i class="fa-regular fa-comment"></i>Sin comentarios en este filtro.</div>';
    };
    draw(revFilter);
    $$('#revFilter button').forEach((b) =>
      b.addEventListener('click', () => {
        $$('#revFilter button').forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        draw(b.dataset.f);
      })
    );
  } else if (section === 'posts') {
    c.innerHTML = `<div class="table-wrap"><table class="tbl"><thead><tr><th>Autor</th><th>Publicación</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
    ${
      DB.posts
        .map(
          (
            p
          ) => `<tr><td>${esc(p.name)}${p.clinic ? ' <span class="chip" style="font-size:.6rem;">Consultorio</span>' : ''}<br><small style="color:var(--muted);">${timeAgo(p.ts)}</small></td><td style="max-width:340px;">${esc(p.text)}</td><td>${reviewStatusBadge(p.status)}</td>
    <td><div class="tbl-actions"><button class="mini-btn ok" onclick="modPost('${p.id}','aprobada')"><i class="fa-solid fa-check"></i></button><button class="mini-btn" onclick="modPost('${p.id}','rechazada')"><i class="fa-solid fa-xmark"></i></button><button class="mini-btn danger" onclick="modDeletePost('${p.id}')"><i class="fa-solid fa-trash"></i></button></div></td></tr>`
        )
        .join('') || '<tr><td colspan="4">Sin publicaciones.</td></tr>'
    }
    </tbody></table></div>`;
  } else if (section === 'media') {
    const patients = DB.users.filter((u) => u.role === 'paciente');
    const customAvatars = patients.filter((u) => u.avatar);
    const customCovers = patients.filter((u) => u.cover);
    const photos = DB.photos.slice();
    c.innerHTML = `<h3 style="margin-bottom:14px;">Fotos de perfil y portadas (${customAvatars.length + customCovers.length})</h3>
      <div class="media-mod-grid" style="margin-bottom:28px;">
        ${customAvatars.map((u) => `<div class="media-mod-card"><img src="${esc(u.avatar)}" alt="Avatar de ${esc(u.name)}" onclick="openLightbox(this.src,this.alt)"><div class="mm-body"><div><b>${esc(u.name)}</b> <span class="chip" style="font-size:.6rem;">Avatar</span></div><div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:auto;"><button class="mini-btn danger" title="Quitar foto de perfil" onclick="clearUserMedia('${u.id}','avatar')"><i class="fa-solid fa-trash"></i></button><button class="mini-btn" title="Advertir" onclick="warnUser('${u.id}')"><i class="fa-solid fa-triangle-exclamation"></i></button><button class="mini-btn danger" title="Suspender temporalmente" onclick="suspendTemp('${u.id}')"><i class="fa-solid fa-ban"></i></button></div></div></div>`).join('')}
        ${customCovers.map((u) => `<div class="media-mod-card"><img src="${esc(u.cover)}" alt="Portada de ${esc(u.name)}" onclick="openLightbox(this.src,this.alt)"><div class="mm-body"><div><b>${esc(u.name)}</b> <span class="chip" style="font-size:.6rem;">Portada</span></div><div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:auto;"><button class="mini-btn danger" title="Restablecer portada" onclick="clearUserMedia('${u.id}','cover')"><i class="fa-solid fa-trash"></i></button><button class="mini-btn" title="Advertir" onclick="warnUser('${u.id}')"><i class="fa-solid fa-triangle-exclamation"></i></button></div></div></div>`).join('')}
      </div>
      <h3 style="margin-bottom:14px;">Fotos en álbumes de pacientes (${photos.length})</h3>
      ${
        photos.length
          ? `<div class="media-mod-grid">${photos
              .map((ph) => {
                const owner = DB.users.find((u) => u.id === ph.userId);
                return `<div class="media-mod-card"><img src="${esc(ph.img)}" alt="${esc(ph.desc || 'Foto')}" onclick="openPhotoById('${ph.id}')"><div class="mm-body"><div><b>${esc(owner ? owner.name : 'Consultorio')}</b><br><small style="color:var(--muted);">Álbum: ${esc(ph.album)} · ${ph.privacy === 'publica' ? '🌐 Pública' : '🔒 Privada'}</small><div>${esc(ph.desc || '')}</div></div><div style="display:flex; gap:6px; margin-top:auto;"><button class="mini-btn danger" title="Eliminar foto" onclick="modDeletePhoto('${ph.id}')"><i class="fa-solid fa-trash"></i></button>${owner ? `<button class="mini-btn" title="Advertir" onclick="warnUser('${owner.id}')"><i class="fa-solid fa-triangle-exclamation"></i></button>` : ''}</div></div></div>`;
              })
              .join('')}</div>`
          : '<div class="empty"><i class="fa-solid fa-images"></i>Sin fotos subidas por pacientes.</div>'
      }`;
  } else if (section === 'reports') {
    c.innerHTML = DB.reports.length
      ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Reportado por</th><th>Tipo</th><th>Motivo</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
    ${DB.reports
      .map(
        (
          r
        ) => `<tr><td>${esc(r.fromName)}<br><small style="color:var(--muted);">${timeAgo(r.ts)}</small></td><td>${esc(r.targetType)}</td><td>${esc(r.reason)}</td><td>${reviewStatusBadge(r.status)}</td>
    <td><div class="tbl-actions"><button class="mini-btn danger" title="Eliminar contenido" onclick="resolveReport('${r.id}',true)"><i class="fa-solid fa-trash"></i></button><button class="mini-btn ok" title="Descartar" onclick="resolveReport('${r.id}',false)"><i class="fa-solid fa-check"></i></button></div></td></tr>`
      )
      .join('')}
    </tbody></table></div>`
      : '<div class="empty"><i class="fa-solid fa-flag"></i>No hay reportes.</div>';
  } else if (section === 'appointments') {
    renderApptSection(c);
  } else if (section === 'waitlist') {
    c.innerHTML = DB.waitlist.length
      ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Nombre</th><th>Teléfono</th><th>Servicio</th><th>Fecha deseada</th><th>Acciones</th></tr></thead><tbody>
    ${DB.waitlist.map((w) => `<tr><td>${esc(w.name)}</td><td>${esc(w.phone)}</td><td>${esc(w.service)}</td><td>${fmtDate(w.date)}</td><td><div class="tbl-actions"><a class="mini-btn" title="Avisar por WhatsApp" href="https://wa.me/${esc(w.phone.replace(/\D/g, ''))}?text=${encodeURIComponent('Hola ' + w.name + ', se liberó un horario para tu cita de ' + w.service + '. ¿Te interesa?')}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i></a><button class="mini-btn danger" onclick="removeWaitlist('${w.id}')"><i class="fa-solid fa-trash"></i></button></div></td></tr>`).join('')}
    </tbody></table></div>`
      : '<div class="empty"><i class="fa-solid fa-hourglass-half"></i>La lista de espera está vacía.</div>';
  } else if (section === 'patients') {
    c.innerHTML = `<div class="filter-bar"><input class="input" id="patSearch" aria-label="Buscar pacientes" placeholder="Buscar paciente..." style="flex:1; min-width:220px;"></div><div id="patList"></div>`;
    const draw = (q) => {
      const list = DB.users.filter(
        (u) => u.role === 'paciente' && (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
      );
      $('#patList').innerHTML = list.length
        ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Paciente</th><th>Contacto</th><th>Citas</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
      ${list
        .map(
          (
            u
          ) => `<tr><td><img class="avatar-sm" src="${esc(avatarFor(u))}" alt=""> ${esc(u.name)}${u.suspended ? ' <span class="status-badge st-cancelada">Suspendido</span>' : ''}</td><td>${esc(u.phone)}<br><small style="color:var(--muted);">${esc(u.email)}</small></td><td>${DB.appointments.filter((a) => a.userId === u.id).length}</td><td>${u.suspended ? 'Suspendido' : 'Activo'}</td>
      <td><div class="tbl-actions"><button class="mini-btn" title="Ver perfil y ficha" onclick="viewPatient('${u.id}')"><i class="fa-solid fa-eye"></i></button><button class="mini-btn" title="Advertir paciente (${u.warnings || 0})" onclick="warnUser('${u.id}')"><i class="fa-solid fa-triangle-exclamation"></i></button>${u.suspended ? `<button class="mini-btn ok" title="Reactivar" onclick="toggleSuspend('${u.id}')"><i class="fa-solid fa-check"></i></button>` : `<button class="mini-btn danger" title="Suspender temporalmente" onclick="suspendTemp('${u.id}')"><i class="fa-solid fa-ban"></i></button>`}</div></td></tr>`
        )
        .join('')}
      </tbody></table></div>`
        : '<div class="empty"><i class="fa-solid fa-users"></i>Sin resultados.</div>';
    };
    draw('');
    $('#patSearch').addEventListener('input', (e) => draw(e.target.value.toLowerCase()));
  } else if (section === 'clinical') {
    renderClinical(c);
  } else if (section === 'messages') {
    const filtered = DB.messages.filter((m) =>
      msgFilter === 'archivados' ? m.archived : msgFilter === 'noleidos' ? !m.read && !m.archived : !m.archived
    );
    c.innerHTML =
      `<div class="filter-bar"><div class="pill-tabs">
      ${[
        ['activos', 'Activos'],
        ['noleidos', 'No leídos'],
        ['archivados', 'Archivados'],
      ]
        .map(
          ([k, l]) =>
            `<button class="${msgFilter === k ? 'on' : ''}" onclick="msgFilter='${k}'; renderMod('messages')">${l}</button>`
        )
        .join('')}
    </div></div>` +
      (filtered.length
        ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Remitente</th><th>Mensaje</th><th>Fecha</th><th>Acciones</th></tr></thead><tbody>
    ${filtered
      .map(
        (
          m
        ) => `<tr style="${m.read ? '' : 'background:var(--primary-soft);'}"><td><b>${esc(m.name)}</b><br><small style="color:var(--muted);">${esc(m.phone)}</small></td><td style="max-width:340px;">${esc(m.text)}${m.reply ? `<div style="margin-top:6px; padding:6px 10px; border-radius:8px; background:var(--surface-2); font-size:.8rem;"><b>Respuesta:</b> ${esc(m.reply)}</div>` : ''}</td><td>${timeAgo(m.ts)}</td>
    <td><div class="tbl-actions">
      <button class="mini-btn" title="${m.read ? 'Marcar no leído' : 'Marcar leído'}" onclick="msgRead('${m.id}')"><i class="fa-solid fa-envelope${m.read ? '' : '-open'}"></i></button>
      <button class="mini-btn" title="Registrar respuesta" onclick="msgReply('${m.id}')"><i class="fa-solid fa-reply"></i></button>
      <a class="mini-btn" title="Responder por WhatsApp" href="https://wa.me/${esc(m.phone.replace(/\D/g, ''))}?text=${encodeURIComponent('Hola ' + m.name + ', te respondemos desde ' + DB.settings.name + ': ' + (m.reply || ''))}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i></a>
      <button class="mini-btn" title="${m.archived ? 'Desarchivar' : 'Archivar'}" onclick="msgArchive('${m.id}')"><i class="fa-solid fa-box-archive"></i></button>
      <button class="mini-btn danger" title="Eliminar" onclick="msgDelete('${m.id}')"><i class="fa-solid fa-trash"></i></button>
    </div></td></tr>`
      )
      .join('')}
    </tbody></table></div>`
        : '<div class="empty"><i class="fa-solid fa-envelope"></i>No hay mensajes en esta bandeja.</div>');
  } else if (section === 'wall') {
    c.innerHTML = `<div class="mini-card" style="max-width:640px;"><h4><i class="fa-solid fa-bullhorn"></i> Publicar aviso en el muro del consultorio</h4>
      <div class="field"><label for="wallText">Texto del aviso</label><textarea class="textarea" id="wallText" rows="3" placeholder="Ej. Jornada de salud bucal el sábado..."></textarea></div>
      <div class="field"><label for="wallImg">Imagen (URL o subir archivo, opcional)</label><div class="input-group"><input class="input" id="wallImg" placeholder="https://..."><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('wallImg')"><i class="fa-solid fa-upload"></i></button></div></div>
      <button class="btn btn-primary" onclick="publishWall()"><i class="fa-solid fa-paper-plane"></i> Publicar aviso</button></div>
      <h3 style="margin:24px 0 12px;">Avisos publicados</h3>
      ${DB.posts
        .filter((p) => p.clinic)
        .map(
          (p) =>
            `<div class="mini-card" style="max-width:640px;">${esc(p.text)}<br><small style="color:var(--muted);">${timeAgo(p.ts)}</small> <button class="mini-btn danger" style="float:right;" onclick="modDeletePost('${p.id}')"><i class="fa-solid fa-trash"></i></button></div>`
        )
        .join('')}`;
  } else if (section === 'words') {
    c.innerHTML = `<div class="mini-card" style="max-width:640px;"><h4><i class="fa-solid fa-ban"></i> Palabras prohibidas</h4>
      <p style="color:var(--muted); font-size:.88rem;">Las publicaciones, comentarios y reseñas que contengan estas palabras serán bloqueadas automáticamente.</p>
      <div style="display:flex; gap:8px; margin:14px 0;"><input class="input" id="newBanned" aria-label="Nueva palabra o frase prohibida" placeholder="Nueva palabra o frase"><button class="btn btn-primary btn-sm" onclick="addBanned()">Agregar</button></div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;" id="bannedWordsWrap">${DB.bannedWords.map((w) => `<span class="chip" style="background:#fde2e2; color:#b91c1c;">${esc(w)} <button style="background:none;border:none;color:inherit;cursor:pointer;" data-remove-banned="${esc(w)}"><i class="fa-solid fa-xmark"></i></button></span>`).join('')}</div></div>`;
    $('#bannedWordsWrap')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-remove-banned]');
      if (btn) removeBanned(btn.dataset.removeBanned);
    });
  } else if (section === 'logs') {
    renderLogsView(c, false);
  }
}
function renderLogsView(c, isAdmin) {
  const users = [...new Set(DB.logs.map((l) => l.user).filter(Boolean))];
  c.innerHTML = `<div class="filter-bar">
    <input class="input" id="logSearch" aria-label="Buscar acción o usuario en la bitácora" placeholder="Buscar acción o usuario..." style="flex:1; min-width:220px;">
    <select class="select" id="logUser" aria-label="Filtrar bitácora por usuario"><option value="">Todos los usuarios</option>${users.map((u) => `<option>${esc(u)}</option>`).join('')}</select>
    ${isAdmin ? `<button class="btn btn-ghost btn-sm" onclick="exportCSV('bitacora')"><i class="fa-solid fa-file-csv"></i> Exportar CSV</button>` : ''}
  </div><div id="logTableWrap"></div>`;
  const draw = () => {
    const q = ($('#logSearch')?.value || '').toLowerCase(),
      uf = $('#logUser')?.value || '';
    const rows = DB.logs.filter(
      (l) => (!q || l.action.toLowerCase().includes(q) || l.user.toLowerCase().includes(q)) && (!uf || l.user === uf)
    );
    $('#logTableWrap').innerHTML =
      `<div class="table-wrap"><table class="tbl"><thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th></tr></thead><tbody>
    ${rows.map((l) => `<tr><td>${new Date(l.ts).toLocaleString('es-MX')}</td><td><b>${esc(l.user)}</b></td><td>${esc(l.action)}</td></tr>`).join('') || '<tr><td colspan="3" style="text-align:center; color:var(--muted);">Sin registros que coincidan.</td></tr>'}
    </tbody></table></div>`;
  };
  draw();
  $('#logSearch').addEventListener('input', draw);
  $('#logUser').addEventListener('change', draw);
}
async function modReview(id, st) {
  if (!ensureStaffAction()) return;
  const r = DB.reviews.find((x) => x.id === id);
  if (!r) return;
  if (isSupabaseBackend()) {
    if (!window.dataSupabase?.setReviewModeration) {
      toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
      return;
    }
    try {
      const updated = await window.dataSupabase.setReviewModeration(id, { status: st });
      if (!updated) throw new Error('La reseña no se pudo actualizar.');
      Object.assign(r, updated);
      saveDB();
      log(`Reseña ${st}: ${r.name}`);
      renderMod('reviews');
      renderTestimonials();
      panelCounts();
      toast('Reseña ' + st + '.', 'success');
    } catch (error) {
      console.error('No se pudo moderar la reseña en Supabase:', error);
      toast('No se pudo actualizar la reseña: ' + (error?.message || 'inténtalo de nuevo.'), 'error');
    }
    return;
  }
  r.status = st;
  saveDB();
  log(`Reseña ${st}: ${r.name}`);
  if (st === 'aprobada' && r.userId) notify(r.userId, '¡Tu reseña fue aprobada y ya es visible!', 'fa-star');
  renderMod('reviews');
  renderTestimonials();
  toast('Reseña ' + st + '.', 'success');
}
async function modFeature(id) {
  if (!ensureStaffAction()) return;
  const r = DB.reviews.find((x) => x.id === id);
  if (!r) return;
  const next = !r.featured;
  if (isSupabaseBackend()) {
    if (!window.dataSupabase?.setReviewModeration) {
      toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
      return;
    }
    try {
      const updated = await window.dataSupabase.setReviewModeration(id, { featured: next });
      if (!updated) throw new Error('La reseña no se pudo actualizar.');
      Object.assign(r, updated);
      saveDB();
      log(`Reseña ${next ? 'destacada' : 'sin destacar'}: ${r.name}`);
      renderMod('reviews');
      renderTestimonials();
      toast(next ? 'Marcada como destacada.' : 'Destacado removido.', 'info');
    } catch (error) {
      console.error('No se pudo destacar la reseña en Supabase:', error);
      toast('No se pudo actualizar la reseña: ' + (error?.message || 'inténtalo de nuevo.'), 'error');
    }
    return;
  }
  r.featured = next;
  saveDB();
  log(`Reseña ${r.featured ? 'destacada' : 'sin destacar'}: ${r.name}`);
  renderMod('reviews');
  renderTestimonials();
  toast(r.featured ? 'Marcada como destacada.' : 'Destacado removido.', 'info');
}
function modReply(id) {
  if (!ensureStaffAction()) return;
  const r = DB.reviews.find((x) => x.id === id);
  if (!r) return;
  openEditorModal(
    `Responder reseña de ${r.name}`,
    `<div class="field"><label for="ed_reply">Respuesta pública del consultorio</label><textarea class="textarea" id="ed_reply" rows="3" placeholder="Gracias por tu confianza...">${esc(r.reply || '')}</textarea></div>`,
    async () => {
      const reply = $('#ed_reply').value.trim();
      if (isSupabaseBackend()) {
        if (!window.dataSupabase?.setReviewModeration) {
          toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
          return false;
        }
        try {
          const updated = await window.dataSupabase.setReviewModeration(id, { reply });
          if (!updated) throw new Error('La reseña no se pudo actualizar.');
          Object.assign(r, updated);
          saveDB();
          log(`Respuesta pública a reseña de ${r.name}`);
          renderMod('reviews');
          renderTestimonials();
          toast('Respuesta pública guardada.', 'success');
          return true;
        } catch (error) {
          console.error('No se pudo guardar la respuesta en Supabase:', error);
          toast('No se pudo guardar la respuesta: ' + (error?.message || 'inténtalo de nuevo.'), 'error');
          return false;
        }
      }
      r.reply = reply;
      saveDB();
      log(`Respuesta pública a reseña de ${r.name}`);
      if (r.userId && r.reply) notify(r.userId, `${DB.settings.name} respondió a tu reseña.`, 'fa-reply');
      renderMod('reviews');
      renderTestimonials();
      toast('Respuesta pública guardada.', 'success');
    }
  );
}
function modEditReview(id) {
  if (!ensureStaffAction()) return;
  const r = DB.reviews.find((x) => x.id === id);
  if (!r) return;
  openEditorModal(
    `Editar reseña de ${r.name}`,
    `<div class="field"><label for="ed_rev">Comentario</label><textarea class="textarea" id="ed_rev" rows="3">${esc(r.text)}</textarea></div>`,
    async () => {
      const t = $('#ed_rev').value.trim();
      if (!t) {
        toast('La reseña no puede quedar vacía.', 'warn');
        return false;
      }
      if (isSupabaseBackend()) {
        if (!window.dataSupabase?.setReviewModeration) {
          toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
          return false;
        }
        try {
          const updated = await window.dataSupabase.setReviewModeration(id, { text: t });
          if (!updated) throw new Error('La reseña no se pudo actualizar.');
          Object.assign(r, updated);
          saveDB();
          log(`Reseña editada: ${r.name}`);
          renderMod('reviews');
          renderTestimonials();
          toast('Reseña actualizada.', 'success');
          return true;
        } catch (error) {
          console.error('No se pudo editar la reseña en Supabase:', error);
          toast('No se pudo actualizar la reseña: ' + (error?.message || 'inténtalo de nuevo.'), 'error');
          return false;
        }
      }
      r.text = t;
      saveDB();
      log(`Reseña editada: ${r.name}`);
      renderMod('reviews');
      renderTestimonials();
      toast('Reseña actualizada.', 'success');
    }
  );
}
function modDeleteReview(id) {
  if (!ensureStaffAction()) return;
  confirmAction('Eliminar reseña', '¿Eliminar esta reseña definitivamente?', async () => {
    if (isSupabaseBackend()) {
      if (!window.dataSupabase?.deleteReviewForModeration) {
        toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
        return;
      }
      try {
        await window.dataSupabase.deleteReviewForModeration(id);
        DB.reviews = DB.reviews.filter((r) => r.id !== id);
        saveDB();
        log('Reseña eliminada');
        renderMod('reviews');
        renderTestimonials();
        panelCounts();
        toast('Reseña eliminada.', 'success');
      } catch (error) {
        console.error('No se pudo eliminar la reseña en Supabase:', error);
        toast('No se pudo eliminar la reseña: ' + (error?.message || 'inténtalo de nuevo.'), 'error');
      }
      return;
    }
    DB.reviews = DB.reviews.filter((r) => r.id !== id);
    saveDB();
    renderMod('reviews');
    renderTestimonials();
    toast('Reseña eliminada.', 'success');
  });
}
async function modComment(id, st) {
  if (!ensureStaffAction()) return;
  const cm = DB.comments.find((x) => x.id === id);
  if (!cm) return;
  if (isSupabaseBackend()) {
    if (!window.dataSupabase?.setCommentModeration) {
      toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
      return;
    }
    try {
      const updated = await window.dataSupabase.setCommentModeration(id, st);
      if (!updated) throw new Error('El comentario no se pudo actualizar.');
      Object.assign(cm, updated);
      saveDB();
      log(`Comentario ${st}`);
      renderMod('reviews');
      panelCounts();
      toast('Comentario ' + st + '.', 'success');
    } catch (error) {
      console.error('No se pudo moderar el comentario en Supabase:', error);
      toast('No se pudo actualizar el comentario: ' + (error?.message || 'inténtalo de nuevo.'), 'error');
    }
    return;
  }
  cm.status = st;
  saveDB();
  log(`Comentario ${st}`);
  renderMod('reviews');
  toast('Comentario ' + st + '.', 'success');
}
function modDeleteComment(id) {
  if (!ensureStaffAction()) return;
  confirmAction('Eliminar comentario', '¿Eliminar este comentario?', async () => {
    if (isSupabaseBackend()) {
      if (!window.dataSupabase?.deleteCommentForModeration) {
        toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
        return;
      }
      try {
        await window.dataSupabase.deleteCommentForModeration(id);
        DB.comments = DB.comments.filter((c) => c.id !== id);
        saveDB();
        log('Comentario eliminado');
        renderMod('reviews');
        panelCounts();
        toast('Comentario eliminado.', 'success');
      } catch (error) {
        console.error('No se pudo eliminar el comentario en Supabase:', error);
        toast('No se pudo eliminar el comentario: ' + (error?.message || 'inténtalo de nuevo.'), 'error');
      }
      return;
    }
    DB.comments = DB.comments.filter((c) => c.id !== id);
    saveDB();
    renderMod('reviews');
    toast('Comentario eliminado.', 'success');
  });
}
function modPost(id, st) {
  if (!ensureStaffAction()) return;
  const p = DB.posts.find((x) => x.id === id);
  if (!p) return;
  p.status = st;
  saveDB();
  log(`Publicación ${st}`);
  renderMod('posts');
  warnLocalOnly('La moderación de publicaciones');
}
function modDeletePost(id) {
  if (!ensureStaffAction()) return;
  confirmAction('Eliminar publicación', '¿Eliminar esta publicación?', () => {
    DB.posts = DB.posts.filter((p) => p.id !== id);
    DB.comments = DB.comments.filter((c) => c.postId !== id);
    saveDB();
    log('Publicación eliminada');
    renderMod(currentModSection === 'wall' ? 'wall' : 'posts');
    toast('Publicación eliminada.', 'info');
    warnLocalOnly('Eliminar publicaciones');
  });
}
function clearUserMedia(uidv, kind) {
  if (!ensureStaffAction()) return;
  const u = DB.users.find((x) => x.id === uidv);
  if (!u) return;
  confirmAction(
    kind === 'avatar' ? 'Quitar foto de perfil' : 'Restablecer portada',
    `Se retirará la imagen de ${u.name} y se le enviará un aviso.`,
    () => {
      if (kind === 'avatar') u.avatar = '';
      else u.cover = '';
      saveDB();
      notify(
        u.id,
        `Nuestro equipo de moderación retiró tu ${kind === 'avatar' ? 'foto de perfil' : 'portada'} por no cumplir las normas de la comunidad.`,
        'fa-shield-halved'
      );
      log(`Moderación: ${kind} retirado de ${u.name}`);
      renderMod('media');
      toast('Imagen retirada.', 'success');
    }
  );
}
function modDeletePhoto(photoId) {
  if (!ensureStaffAction()) return;
  const ph = DB.photos.find((x) => x.id === photoId);
  if (!ph) return;
  confirmAction('Eliminar foto', '¿Eliminar esta foto del álbum del paciente?', () => {
    DB.photos = DB.photos.filter((x) => x.id !== photoId);
    saveDB();
    if (ph.userId) notify(ph.userId, 'Una de tus fotos fue retirada por moderación.', 'fa-shield-halved');
    log('Moderación: foto de álbum eliminada');
    renderMod('media');
    toast('Foto eliminada.', 'info');
  });
}
function warnUser(uidv) {
  if (!ensureStaffAction()) return;
  const u = DB.users.find((x) => x.id === uidv);
  if (!u) return;
  openEditorModal(
    `Enviar advertencia a ${u.name}`,
    `<div class="field"><label for="ed_warn">Motivo de la advertencia</label><textarea class="textarea" id="ed_warn" rows="3">Incumplimiento de las normas de la comunidad.</textarea></div>`,
    () => {
      const reason = $('#ed_warn').value.trim();
      if (!reason) {
        toast('Escribe un motivo.', 'warn');
        return false;
      }
      u.warnings = (u.warnings || 0) + 1;
      u.warningLog = u.warningLog || [];
      u.warningLog.unshift({ reason, by: currentUser.name, ts: Date.now() });
      notify(u.id, `⚠️ Advertencia del equipo de moderación (#${u.warnings}): ${reason}`, 'fa-triangle-exclamation');
      saveDB();
      log(`Advertencia #${u.warnings} a ${u.name}: ${reason}`);
      toast(`Advertencia enviada a ${esc(u.name)}.`, 'warn');
      if (['patients', 'media'].includes(currentModSection) && $('#modView').style.display !== 'none')
        renderMod(currentModSection);
    }
  );
}
function suspendTemp(uidv) {
  if (!ensureStaffAction()) return;
  const u = DB.users.find((x) => x.id === uidv);
  if (!u) return;
  if (isSupabaseBackend()) {
    toast('La suspensión de cuentas en Supabase todavía no se sincroniza; no se aplicó ningún cambio.', 'warn');
    return;
  }
  openEditorModal(
    `Suspender a ${u.name}`,
    `
    <div class="field"><label for="ed_susp_days">Duración en días (0 = indefinida)</label><input class="input" type="number" id="ed_susp_days" value="7" min="0" max="365"></div>
    <p style="font-size:.82rem; color:var(--muted);">Si indicas días, la cuenta se reactivará automáticamente al vencer el plazo.</p>`,
    () => {
      const days = Math.max(0, parseInt($('#ed_susp_days').value, 10) || 0);
      u.suspended = true;
      u.suspendedUntil = days > 0 ? Date.now() + days * 864e5 : 0;
      saveDB();
      log(`Suspendido ${days > 0 ? days + ' días' : 'indefinidamente'}: ${u.name}`);
      toast(`${esc(u.name)} suspendido${days > 0 ? ' por ' + days + ' días' : ''}.`, 'warn');
      if ($('#modView').style.display !== 'none') renderMod(currentModSection);
    }
  );
}
function resolveReport(id, remove) {
  if (!ensureStaffAction()) return;
  const r = DB.reports.find((x) => x.id === id);
  if (!r) return;
  r.status = 'resuelto';
  if (remove) {
    if (r.targetType === 'reseña') DB.reviews = DB.reviews.filter((x) => x.id !== r.targetId);
    else {
      DB.posts = DB.posts.filter((p) => p.id !== r.targetId);
      DB.comments = DB.comments.filter((c) => c.id !== r.targetId);
    }
  }
  saveDB();
  log('Reporte resuelto');
  renderMod('reports');
  renderTestimonials();
  toast('Reporte resuelto.', 'success');
  warnLocalOnly('Resolver reportes');
}
function removeWaitlist(id) {
  if (!ensureStaffAction()) return;
  DB.waitlist = DB.waitlist.filter((w) => w.id !== id);
  saveDB();
  renderMod('waitlist');
  warnLocalOnly('Eliminar de la lista de espera');
}
function msgRead(id) {
  if (!ensureStaffAction()) return;
  const m = DB.messages.find((x) => x.id === id);
  if (!m) return;
  m.read = !m.read;
  saveDB();
  renderMod('messages');
  panelCounts();
  warnLocalOnly('Marcar mensajes');
}
function msgReply(id) {
  if (!ensureStaffAction()) return;
  const m = DB.messages.find((x) => x.id === id);
  if (!m) return;
  openEditorModal(
    `Responder mensaje de ${m.name}`,
    `
    <div style="background:var(--surface-2); border-radius:10px; padding:10px 12px; font-size:.86rem; margin-bottom:12px;"><b>Mensaje:</b> ${esc(m.text)}</div>
    <div class="field"><label for="ed_msg_reply">Tu respuesta</label><textarea class="textarea" id="ed_msg_reply" rows="3" placeholder="Escribe la respuesta...">${esc(m.reply || '')}</textarea></div>`,
    () => {
      m.reply = $('#ed_msg_reply').value.trim();
      m.read = true;
      saveDB();
      log(`Respuesta a mensaje de ${m.name}`);
      renderMod('messages');
      panelCounts();
      toast('Respuesta guardada. También puedes enviarla por WhatsApp.', 'success');
    }
  );
}
function msgArchive(id) {
  const m = DB.messages.find((x) => x.id === id);
  if (!m) return;
  m.archived = !m.archived;
  saveDB();
  renderMod('messages');
  panelCounts();
}
function msgDelete(id) {
  confirmAction('Eliminar mensaje', '¿Eliminar este mensaje definitivamente?', () => {
    DB.messages = DB.messages.filter((m) => m.id !== id);
    saveDB();
    renderMod('messages');
    panelCounts();
  });
}
function publishWall() {
  const text = $('#wallText').value.trim();
  if (!text) {
    toast('Escribe el aviso.', 'warn');
    return;
  }
  DB.posts.unshift({
    id: uid(),
    userId: 'clinic',
    name: DB.settings.name,
    avatar: safeUrl(DB.settings.logo) || avatarFor({ name: DB.settings.name }),
    text,
    img: $('#wallImg').value.trim(),
    privacy: 'publica',
    status: 'aprobada',
    likes: [],
    ts: Date.now(),
    clinic: true,
  });
  DB.users
    .filter((u) => u.role === 'paciente')
    .forEach((u) => notify(u.id, 'Nuevo aviso del consultorio: ' + text.slice(0, 80), 'fa-bullhorn'));
  saveDB();
  log('Aviso publicado en el muro');
  renderMod('wall');
  toast('Aviso publicado en el muro de todos los pacientes.', 'success');
}
function addBanned() {
  const w = $('#newBanned').value.trim().toLowerCase();
  if (!w) return;
  if (!DB.bannedWords.includes(w)) DB.bannedWords.push(w);
  saveDB();
  renderMod('words');
}
function removeBanned(w) {
  DB.bannedWords = DB.bannedWords.filter((x) => x !== w);
  saveDB();
  renderMod('words');
}
function toggleSuspend(id) {
  const u = DB.users.find((x) => x.id === id);
  if (!u) return;
  u.suspended = !u.suspended;
  u.suspendedUntil = 0;
  saveDB();
  log((u.suspended ? 'Suspendido' : 'Reactivado') + ': ' + u.name);
  renderMod('patients');
}
function viewPatient(id) {
  const u = DB.users.find((x) => x.id === id);
  if (!u) return;
  const appts = DB.appointments.filter((a) => a.userId === id).sort((a, b) => b.date.localeCompare(a.date));
  const photos = DB.photos.filter((p) => p.userId === id);
  const rec = getRecord(id);
  const extras = (DB.settings.profile.extraMedicalFields || [])
    .map((label) => {
      const key = 'extra_' + label.toLowerCase().replace(/[^a-z0-9]+/g, '_');
      return `<div><small style="color:var(--muted);">${esc(label)}</small><br><b>${esc(u.medical.extra?.[key] || '—')}</b></div>`;
    })
    .join('');
  $('#pdTitle').textContent = 'Ficha completa — ' + u.name;
  $('#pdBody').innerHTML = `
    <div style="display:flex; gap:16px; align-items:center; flex-wrap:wrap; padding:14px; border-radius:16px; background:var(--surface-2); margin-bottom:18px;">
      <img src="${esc(safeUrl(avatarFor(u)))}" alt="${esc(u.name)}" style="width:74px; height:74px; border-radius:50%; object-fit:cover; border:3px solid var(--primary);">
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
        <textarea class="textarea" id="pdInternalNotes" aria-label="Notas internas del equipo sobre el paciente" rows="4" placeholder="Notas visibles solo para moderador y administrador...">${esc(rec.internalNotes || '')}</textarea>
        <button class="btn btn-primary btn-sm" style="margin-top:10px;" onclick="saveInternalNotes('${u.id}')"><i class="fa-solid fa-floppy-disk"></i> Guardar nota interna</button>
        ${(u.warningLog || []).length ? `<div style="margin-top:12px; font-size:.8rem;"><b>Historial de advertencias:</b>${u.warningLog.map((w) => `<div style="padding:4px 0; border-bottom:1px dashed var(--border);">⚠️ ${esc(w.reason)} <small style="color:var(--muted);">(${esc(w.by)})</small></div>`).join('')}</div>` : ''}
      </div>
    </div>
    <div class="grid-2" style="align-items:start;">
      <div class="mini-card">
        <h4><i class="fa-solid fa-calendar-check"></i> Historial de citas (${appts.length})</h4>
        ${
          appts.length
            ? appts
                .slice(0, 8)
                .map(
                  (a) =>
                    `<div class="summary-row"><span>${fmtDateShort(a.date)} ${esc(a.time)} · <b>${esc(a.service)}</b></span>${apptStatusBadge(a.status)}</div>`
                )
                .join('')
            : '<p style="color:var(--muted); font-size:.86rem;">Sin citas registradas.</p>'
        }
      </div>
      <div class="mini-card">
        <h4><i class="fa-solid fa-images"></i> Fotos del paciente (${photos.length}) <button class="btn btn-ghost btn-sm" style="margin-left:auto;" onclick="uploadClinicPhotoFor('${u.id}')"><i class="fa-solid fa-upload"></i> Subir al álbum</button></h4>
        <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:8px;">
          ${photos.map((p) => `<img src="${esc(p.img)}" alt="${esc(p.desc || '')}" title="${esc(p.album)}: ${esc(p.desc || '')}" style="height:68px; width:100%; object-fit:cover; border-radius:8px; cursor:pointer;" onclick="openPhotoById('${p.id}')">`).join('') || '<p style="grid-column:1/-1; color:var(--muted); font-size:.86rem;">Sin fotos.</p>'}
        </div>
      </div>
    </div>`;
  openModal('patientDetailModal');
}
function saveInternalNotes(id) {
  getRecord(id).internalNotes = $('#pdInternalNotes').value;
  saveDB();
  log('Nota interna actualizada');
  toast('Nota interna guardada.', 'success');
}
function uploadClinicPhotoFor(uidv) {
  pickFile('photo', (data) => {
    openEditorModal(
      'Descripción de la foto clínica',
      `
      <img src="${data}" alt="Vista previa" style="max-height:180px; border-radius:12px; margin:0 auto 14px;">
      <div class="field"><label for="ed_cph_desc">Descripción para el paciente</label><input class="input" id="ed_cph_desc" value="Foto clínica del consultorio"></div>`,
      () => {
        const desc = $('#ed_cph_desc').value.trim() || 'Subida por el consultorio';
        DB.photos.unshift({
          id: uid(),
          userId: uidv,
          album: 'consultorio',
          img: data,
          desc,
          privacy: 'privada',
          ts: Date.now(),
        });
        saveDB();
        notify(uidv, 'El consultorio subió una nueva foto a tu álbum "Del consultorio".', 'fa-images');
        toast('Foto añadida al álbum del paciente.', 'success');
        viewPatient(uidv);
      }
    );
  });
}
function jumpToClinical(uidv, tab) {
  clinPatient = uidv;
  clinTab = tab;
  closeModal('patientDetailModal');
  if ($('#adminView').style.display !== 'none') {
    $$('#adminSidebar .side-link[data-admin]').forEach((x) => x.classList.toggle('on', x.dataset.admin === 'clinical'));
    renderAdmin('clinical');
  } else {
    renderMod('clinical');
  }
}

/* ---------- Tabla de citas (mod/admin) ---------- */
function apptTableHTML(withFilters) {
  return `${
    withFilters
      ? `<div class="filter-bar">
    <input class="input" type="date" id="afDate" aria-label="Filtrar citas por fecha">
    <select class="select" id="afStatus" aria-label="Filtrar citas por estado"><option value="">Todos los estados</option><option>pendiente</option><option>confirmada</option><option>completada</option><option>cancelada</option></select>
    <select class="select" id="afService" aria-label="Filtrar citas por servicio"><option value="">Todos los servicios</option>${DB.services.map((s) => `<option value="${esc(s.name)}">${esc(s.name)}</option>`).join('')}</select>
    <select class="select" id="afDoctor" aria-label="Filtrar citas por doctor"><option value="">Todos los doctores</option>${DB.doctors.map((d) => `<option value="${esc(d.name)}">${esc(d.name)}</option>`).join('')}</select>
    <button class="btn btn-primary btn-sm" onclick="drawApptTable()"><i class="fa-solid fa-filter"></i> Filtrar</button>
  </div>`
      : ''
  }<div id="apptTableWrap"></div>`;
}
function drawApptTable() {
  if (!$('#apptTableWrap')) {
    drawCal();
    return;
  }
  const fd = $('#afDate')?.value || '',
    fs = $('#afStatus')?.value || '',
    fv = $('#afService')?.value || '',
    fdoc = $('#afDoctor')?.value || '';
  const list = DB.appointments
    .filter(
      (a) =>
        (!fd || a.date === fd) && (!fs || a.status === fs) && (!fv || a.service === fv) && (!fdoc || a.doctor === fdoc)
    )
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  $('#apptTableWrap').innerHTML = list.length
    ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Paciente</th><th>Servicio</th><th>Doctor</th><th>Fecha / Hora</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
  ${list
    .map(
      (
        a
      ) => `<tr><td><b>${esc(a.name)}</b><br><small style="color:var(--muted);">${esc(a.phone)}</small></td><td>${esc(a.service)}</td><td>${esc(a.doctor)}</td><td>${fmtDateShort(a.date)} · ${esc(a.time)} h</td><td>${apptStatusBadge(a.status)}</td>
  <td><div class="tbl-actions">
    ${a.status === 'pendiente' ? `<button class="mini-btn ok" title="Confirmar" onclick="setApptStatus('${a.id}','confirmada')"><i class="fa-solid fa-check"></i></button>` : ''}
    ${['pendiente', 'confirmada'].includes(a.status) ? `<button class="mini-btn" title="Completar" onclick="setApptStatus('${a.id}','completada')"><i class="fa-solid fa-circle-check"></i></button><button class="mini-btn" title="Reprogramar" onclick="rescheduleAppt('${a.id}')"><i class="fa-solid fa-calendar-days"></i></button><button class="mini-btn danger" title="Cancelar" onclick="setApptStatus('${a.id}','cancelada')"><i class="fa-solid fa-xmark"></i></button>` : ''}
    <button class="mini-btn danger" title="Eliminar" onclick="deleteAppt('${a.id}')"><i class="fa-solid fa-trash"></i></button>
  </div></td></tr>`
    )
    .join('')}</tbody></table></div>`
    : '<div class="empty"><i class="fa-solid fa-calendar-xmark"></i>Sin citas con estos filtros.</div>';
}
function bindApptTable() {
  drawApptTable();
}
/* Calendario visual mensual y semanal de citas con filtro por doctor */
let calMonth = dISO(0).slice(0, 7),
  calMode = 'list';
function formatLocalDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
let calWeekStart = (() => {
  const d = new Date();
  const diff = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - diff);
  return formatLocalDate(d);
})();
function shiftCal(d) {
  if (calMode === 'week') {
    const dt = new Date(calWeekStart + 'T12:00:00');
    dt.setDate(dt.getDate() + d * 7);
    calWeekStart = formatLocalDate(dt);
    drawWeekCal();
  } else {
    const [y, m] = calMonth.split('-').map(Number);
    const dt = new Date(y, m - 1 + d, 1);
    calMonth = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    drawCal();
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
      <select class="select" id="calDoctor" aria-label="Filtrar calendario por doctor"><option value="">Todos los doctores</option>${DB.doctors.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('')}</select>
      <button class="btn btn-ghost btn-sm" onclick="shiftCal(-1)" aria-label="Anterior"><i class="fa-solid fa-chevron-left"></i></button>
      <b id="calLabel" style="min-width:165px; text-align:center; text-transform:capitalize; font-size:.9rem;"></b>
      <button class="btn btn-ghost btn-sm" onclick="shiftCal(1)" aria-label="Siguiente"><i class="fa-solid fa-chevron-right"></i></button>
    </span>
    <button class="btn btn-primary btn-sm" style="margin-left:auto;" onclick="openAppt()"><i class="fa-solid fa-plus"></i> Nueva cita</button>
  </div><div id="apptMain"></div>`;
  const drawActive = () => {
    const nav = c.querySelector('#calNavControls');
    if (nav) nav.style.display = calMode === 'list' ? 'none' : 'inline-flex';
    if (calMode === 'calendar') drawCal();
    else if (calMode === 'week') drawWeekCal();
    else {
      c.querySelector('#apptMain').innerHTML = apptTableHTML(true);
      ['#afDate', '#afStatus', '#afService', '#afDoctor'].forEach((sel) =>
        c.querySelector(sel)?.addEventListener('change', drawApptTable)
      );
      drawApptTable();
    }
  };
  c.querySelectorAll('#apptViewTabs button').forEach((b) =>
    b.addEventListener('click', () => {
      c.querySelectorAll('#apptViewTabs button').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      calMode = b.dataset.v;
      drawActive();
    })
  );
  c.querySelector('#calDoctor').addEventListener('change', drawActive);
  drawActive();
}
function drawWeekCal() {
  const main = $('#apptMain');
  if (!main) return;
  const docF = $('#calDoctor')?.value || '';
  const startDt = new Date(calWeekStart + 'T12:00:00');
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startDt);
    d.setDate(d.getDate() + i);
    return {
      iso: formatLocalDate(d),
      label: d.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric' }),
    };
  });
  const endDt = new Date(startDt);
  endDt.setDate(endDt.getDate() + 6);
  if ($('#calLabel'))
    $('#calLabel').textContent =
      `${startDt.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })} – ${endDt.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const hours = [];
  for (let h = 9; h <= 18; h++) hours.push(String(h).padStart(2, '0') + ':00');
  const colors = { pendiente: '#fff3d6', confirmada: '#d9f2e3', completada: '#dbeafe', cancelada: '#fde2e2' };
  const appts = DB.appointments.filter(
    (a) => a.date >= days[0].iso && a.date <= days[6].iso && (!docF || a.doctorId === docF)
  );
  let html = `<div style="overflow:auto;"><div class="week-grid"><div class="week-cell week-head">Hora</div>`;
  days.forEach((d) => {
    html += `<div class="week-cell week-head" style="${d.iso === dISO(0) ? 'background:var(--primary-soft); color:var(--primary-2);' : ''}">${esc(d.label)}</div>`;
  });
  hours.forEach((hr) => {
    html += `<div class="week-cell week-hour">${hr}</div>`;
    days.forEach((d) => {
      const slotAppts = appts.filter((a) => a.date === d.iso && (a.time || '').slice(0, 2) === hr.slice(0, 2));
      html += `<div class="week-cell">${slotAppts.map((a) => `<div onclick="rescheduleAppt('${a.id}')" title="Clic para reprogramar · ${esc(a.name)} — ${esc(a.service)} (${a.status})" style="cursor:pointer; background:${colors[a.status] || '#eee'}; color:#16323a; border-radius:6px; padding:3px 5px; margin-bottom:2px; font-weight:600;">${esc(a.time)} ${esc(a.name.split(' ')[0])}<br><span style="font-weight:400; font-size:.63rem;">${esc(a.service)}</span></div>`).join('')}</div>`;
    });
  });
  html += '</div></div>';
  main.innerHTML = html;
}
function drawCal() {
  const main = $('#apptMain');
  if (!main) return;
  const docF = $('#calDoctor')?.value || '';
  const [y, m] = calMonth.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  if ($('#calLabel'))
    $('#calLabel').textContent = first.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
  const start = (first.getDay() + 6) % 7,
    days = new Date(y, m, 0).getDate();
  const appts = DB.appointments.filter((a) => a.date.startsWith(calMonth) && (!docF || a.doctorId === docF));
  const colors = { pendiente: '#fff3d6', confirmada: '#d9f2e3', completada: '#dbeafe', cancelada: '#fde2e2' };
  const dows = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  let grid = `<div style="display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:6px; margin-bottom:6px;">${dows.map((d) => `<div style="text-align:center; font-size:.72rem; font-weight:700; color:var(--muted);">${d}</div>`).join('')}</div><div style="display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:6px;">`;
  for (let i = 0; i < start; i++)
    grid += `<div style="min-height:84px; border-radius:10px; background:var(--surface-2); opacity:.35;"></div>`;
  for (let d = 1; d <= days; d++) {
    const iso = `${calMonth}-${String(d).padStart(2, '0')}`;
    const list = appts.filter((a) => a.date === iso);
    const isToday = iso === dISO(0);
    grid += `<div style="min-height:84px; border:1.5px solid ${isToday ? 'var(--primary)' : 'var(--border)'}; border-radius:10px; padding:5px; background:var(--surface); overflow:hidden;">
      <div style="display:flex; justify-content:space-between;"><b style="font-size:.78rem; ${isToday ? 'color:var(--primary);' : ''}">${d}</b>${list.length ? `<span style="font-size:.62rem; color:var(--muted);">${list.length}</span>` : ''}</div>
      ${list
        .slice(0, 3)
        .map(
          (a) =>
            `<div title="${esc(a.name)} · ${esc(a.service)} · ${esc(a.time)} h" style="font-size:.63rem; margin-top:3px; padding:2px 4px; border-radius:5px; background:${colors[a.status] || '#eee'}; color:#16323a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(a.time)} ${esc(a.name.split(' ')[0])}</div>`
        )
        .join('')}
      ${list.length > 3 ? `<div style="font-size:.6rem; color:var(--muted);">+${list.length - 3} más</div>` : ''}
    </div>`;
  }
  grid += '</div>';
  const rows = appts.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const summary = `<div class="mini-card" style="margin-top:18px;"><h4><i class="fa-solid fa-list-check"></i> Citas de ${esc(first.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }))} (${rows.length})</h4>
    ${
      rows.length
        ? `<div class="table-wrap" style="box-shadow:none;"><table class="tbl" style="min-width:0;"><thead><tr><th>Paciente</th><th>Servicio</th><th>Doctor</th><th>Fecha</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
    ${rows
      .map(
        (
          a
        ) => `<tr><td><b>${esc(a.name)}</b><br><small style="color:var(--muted);">${esc(a.phone)}</small></td><td>${esc(a.service)}</td><td>${esc(a.doctor)}</td><td>${fmtDateShort(a.date)} · ${esc(a.time)} h</td><td>${apptStatusBadge(a.status)}</td>
    <td><div class="tbl-actions">
      ${a.status === 'pendiente' ? `<button class="mini-btn ok" title="Confirmar" onclick="setApptStatus('${a.id}','confirmada')"><i class="fa-solid fa-check"></i></button>` : ''}
      ${['pendiente', 'confirmada'].includes(a.status) ? `<button class="mini-btn" title="Completar" onclick="setApptStatus('${a.id}','completada')"><i class="fa-solid fa-circle-check"></i></button><button class="mini-btn" title="Reprogramar" onclick="rescheduleAppt('${a.id}')"><i class="fa-solid fa-calendar-days"></i></button>` : ''}
      <button class="mini-btn danger" title="Eliminar" onclick="deleteAppt('${a.id}')"><i class="fa-solid fa-trash"></i></button>
    </div></td></tr>`
      )
      .join('')}</tbody></table></div>`
        : '<p style="color:var(--muted);">Sin citas en este mes con el filtro seleccionado.</p>'
    }</div>`;
  main.innerHTML = grid + summary;
}
function refreshApptViews() {
  if (!$('#apptMain')) return;
  if (calMode === 'week') drawWeekCal();
  else if (calMode === 'calendar') drawCal();
  else drawApptTable();
}
function setApptStatus(id, st) {
  const a = DB.appointments.find((x) => x.id === id);
  if (!a) return;
  a.status = st;
  saveDB();
  log(`Cita ${st}: ${a.name} (${a.service})`);
  if (a.userId)
    notify(
      a.userId,
      `Tu cita de ${a.service} (${fmtDateShort(a.date)}) ahora está: ${st}.${st === 'completada' ? ' Ya puedes revisar los cuidados postratamiento y dejar tu reseña.' : ''}`,
      'fa-calendar-check',
      a.id
    );
  if (st === 'cancelada') notifyWaitlistForSlot(a);
  refreshApptViews();
  toast('Estado actualizado: ' + st, 'success');
}
function deleteAppt(id) {
  confirmAction('Eliminar cita', '¿Eliminar esta cita definitivamente?', () => {
    DB.appointments = DB.appointments.filter((a) => a.id !== id);
    saveDB();
    refreshApptViews();
  });
}

/* ---------- Clínica: odontograma, expediente, pagos, inventario ---------- */
let clinPatient = null,
  clinMode = 'adulto',
  clinTab = 'odo';
function getRecord(uidv) {
  if (!DB.records[uidv]) DB.records[uidv] = { teeth: {}, notes: '', attachments: [], plan: [], consent: '' };
  return DB.records[uidv];
}
function renderClinical(c) {
  const patients = DB.users.filter((u) => u.role === 'paciente');
  if (!clinPatient || !patients.some((p) => p.id === clinPatient)) clinPatient = patients[0]?.id || null;
  const m = DB.settings.modules || {};
  const tabs = [
    m.odontograma !== false ? ['odo', 'Odontograma'] : null,
    ['exp', 'Expediente'],
    m.pagos !== false ? ['plan', 'Plan y pagos'] : null,
    m.inventario !== false ? ['inv', 'Inventario'] : null,
    ['agenda', 'Agenda doctores'],
  ].filter(Boolean);
  if (!tabs.some(([k]) => k === clinTab)) clinTab = tabs[0][0];
  c.innerHTML = `
  <div class="filter-bar">
    <select class="select" id="clinPatientSel" aria-label="Seleccionar paciente para ver su expediente">${patients.length ? patients.map((p) => `<option value="${p.id}" ${p.id === clinPatient ? 'selected' : ''}>${esc(p.name)}</option>`).join('') : '<option value="">Sin pacientes registrados</option>'}</select>
    <div class="pill-tabs" id="clinTabs">${tabs.map(([k, l]) => `<button class="${clinTab === k ? 'on' : ''}" data-t="${k}">${l}</button>`).join('')}</div>
  </div><div id="clinBody"></div>`;
  $('#clinPatientSel').addEventListener('change', (e) => {
    clinPatient = e.target.value;
    drawClin();
  });
  $$('#clinTabs button').forEach((b) =>
    b.addEventListener('click', () => {
      $$('#clinTabs button').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      clinTab = b.dataset.t;
      drawClin();
    })
  );
  drawClin();
}
function drawClin() {
  const el = $('#clinBody');
  if (!el) return;
  if (['odo', 'exp', 'plan'].includes(clinTab) && !clinPatient) {
    el.innerHTML =
      '<div class="empty"><i class="fa-solid fa-user-plus"></i><b>No hay pacientes registrados</b><br>Registra o crea un paciente para abrir su expediente clínico.</div>';
    return;
  }
  if (clinTab === 'odo') drawOdo(el);
  else if (clinTab === 'exp') drawExp(el);
  else if (clinTab === 'plan') drawPlan(el);
  else if (clinTab === 'inv') drawInv(el);
  else if (clinTab === 'agenda') drawAgenda(el);
}
const TOOTH_STATES = [
  ['sano', 'Sano', '#e8f6f7'],
  ['caries', 'Caries', '#fde2e2'],
  ['resina', 'Resina', '#dbeafe'],
  ['endodoncia', 'Endodoncia', '#ede9fe'],
  ['corona', 'Corona', '#fef3c7'],
  ['ausente', 'Ausente', '#e5e7eb'],
  ['implante', 'Implante', '#d9f2e3'],
];
function drawOdo(el) {
  const rec = getRecord(clinPatient);
  const top =
    clinMode === 'adulto'
      ? [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28]
      : [55, 54, 53, 52, 51, 61, 62, 63, 64, 65];
  const bot =
    clinMode === 'adulto'
      ? [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38]
      : [85, 84, 83, 82, 81, 71, 72, 73, 74, 75];
  const tooth = (n) => {
    const st = rec.teeth[n]?.state || 'sano';
    return `<button class="tooth" data-state="${st}" onclick="openTooth(${n})" title="Diente ${n}: ${st}"><i class="fa-solid fa-tooth"></i>${n}</button>`;
  };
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
    ${
      (rec.toothHistory || []).length
        ? rec.toothHistory
            .slice(0, 12)
            .map(
              (h) =>
                `<div class="summary-row" style="font-size:.85rem;"><span>${fmtDateShort(h.date)} · <b>Pieza ${h.tooth}</b> → <span class="chip" style="font-size:.66rem;">${esc(h.state)}</span>${h.note ? ' · ' + esc(h.note) : ''}</span><small style="color:var(--muted);">${esc(h.by || '')}</small></div>`
            )
            .join('')
        : '<p style="color:var(--muted); font-size:.85rem; margin:0;">Aún no hay registros en el odontograma de este paciente.</p>'
    }
  </div>`;
}
function setClinMode(m) {
  clinMode = m;
  drawClin();
}
let toothNum = null;
function openTooth(n) {
  toothNum = n;
  const rec = getRecord(clinPatient);
  $('#toothTitle').textContent =
    'Pieza ' + n + (rec.teeth[n] ? ` · ${rec.teeth[n].state} (${fmtDateShort(rec.teeth[n].date)})` : '');
  $('#toothStates').innerHTML =
    TOOTH_STATES.map(
      ([k, l]) => `<button class="btn btn-ghost btn-sm" onclick="setToothState('${k}')">${l}</button>`
    ).join('') +
    `<div style="grid-column:1/-1; margin-top:8px;"><input class="input" id="toothNote" aria-label="Nota del estado de la pieza dental" placeholder="Nota opcional (ej. cara oclusal)" value="${esc(rec.teeth[n]?.note || '')}"></div>`;
  openModal('toothModal');
}
function setToothState(st) {
  const rec = getRecord(clinPatient);
  const note = ($('#toothNote')?.value || '').trim();
  rec.teeth[toothNum] = { state: st, date: dISO(0), note };
  rec.toothHistory = rec.toothHistory || [];
  rec.toothHistory.unshift({ tooth: toothNum, state: st, date: dISO(0), note, by: currentUser?.name || '' });
  saveDB();
  log(`Odontograma: pieza ${toothNum} → ${st}`);
  closeModal('toothModal');
  drawClin();
  toast(`Pieza ${toothNum} marcada como ${st}.`, 'success');
}
function drawExp(el) {
  const u = DB.users.find((x) => x.id === clinPatient);
  const rec = getRecord(clinPatient);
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
        ${
          (rec.recipes || []).length
            ? `<div style="margin-top:14px;"><b style="font-size:.82rem;">Recetas emitidas:</b>${rec.recipes
                .slice(0, 5)
                .map(
                  (rx, i) =>
                    `<div class="summary-row" style="font-size:.82rem;"><span>${fmtDateShort(rx.date)} · ${esc(rx.text.slice(0, 48))}…</span><button class="mini-btn" title="Reimprimir" onclick="printRecipe(${i})"><i class="fa-solid fa-print"></i></button></div>`
                )
                .join('')}</div>`
            : ''
        }
      </div>
    </div></div>`;
  initSignature();
}
function saveRecNotes() {
  getRecord(clinPatient).notes = $('#recNotes').value;
  saveDB();
  toast('Notas guardadas.', 'success');
}
function removeAttachment(i) {
  confirmAction('Quitar archivo', '¿Eliminar esta radiografía del expediente?', () => {
    getRecord(clinPatient).attachments.splice(i, 1);
    saveDB();
    drawClin();
    toast('Archivo eliminado.', 'info');
  });
}
let sigCtx = null,
  sigDrawing = false;
function initSignature() {
  const cv = $('#sigCanvas');
  if (!cv) return;
  sigCtx = cv.getContext('2d');
  sigCtx.fillStyle = '#ffffff';
  sigCtx.fillRect(0, 0, cv.width, cv.height);
  sigCtx.lineWidth = 2.6;
  sigCtx.lineCap = 'round';
  sigCtx.strokeStyle = '#16323a';
  const pos = (e) => {
    const r = cv.getBoundingClientRect();
    return [(e.clientX - r.left) * (cv.width / r.width), (e.clientY - r.top) * (cv.height / r.height)];
  };
  cv.addEventListener('pointerdown', (e) => {
    sigDrawing = true;
    const [x, y] = pos(e);
    sigCtx.beginPath();
    sigCtx.moveTo(x, y);
    cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!sigDrawing) return;
    const [x, y] = pos(e);
    sigCtx.lineTo(x, y);
    sigCtx.stroke();
  });
  cv.addEventListener('pointerup', () => (sigDrawing = false));
}
function clearSignature() {
  const cv = $('#sigCanvas');
  if (!cv || !sigCtx) return;
  sigCtx.fillStyle = '#ffffff';
  sigCtx.fillRect(0, 0, cv.width, cv.height);
}
function saveSignature() {
  getRecord(clinPatient).consent = $('#sigCanvas').toDataURL('image/png');
  saveDB();
  log('Consentimiento informado firmado');
  toast('Firma guardada en el expediente.', 'success');
  drawClin();
}
function printRecipe(savedIdx) {
  const u = DB.users.find((x) => x.id === clinPatient);
  const rec = getRecord(clinPatient);
  let text = '',
    date = dISO(0);
  if (typeof savedIdx === 'number' && rec.recipes?.[savedIdx]) {
    text = rec.recipes[savedIdx].text;
    date = rec.recipes[savedIdx].date;
  } else {
    text = ($('#rxText')?.value || '').trim();
    if (!text) {
      toast('Escribe las indicaciones de la receta.', 'warn');
      return;
    }
    rec.recipes = rec.recipes || [];
    rec.recipes.unshift({ text, date, by: currentUser?.name || '' });
    saveDB();
    log(`Receta emitida para ${u.name}`);
    drawClin();
  }
  const w = window.open('', '_blank');
  if (!w) {
    toast('Activa las ventanas emergentes para imprimir el PDF.', 'warn');
    return;
  }
  try {
    w.opener = null;
  } catch (e) {}
  w.document
    .write(`<html><head><title>Receta — ${esc(DB.settings.name)}</title><style>body{font-family:Arial,sans-serif;padding:40px;color:#16323a;max-width:680px;margin:auto}h1{color:${DB.settings.colors.primary};margin:0}hr{border:0;border-top:2px solid ${DB.settings.colors.primary};margin:16px 0}.rx{min-height:180px;white-space:pre-line;font-size:15px;line-height:1.7;padding:16px;background:#f4fbfb;border-radius:10px}</style></head><body>
  <h1>${esc(DB.settings.name)}</h1><p style="margin:4px 0;">${esc(DB.settings.address)} · Tel: ${esc(DB.settings.phone)}</p><hr>
  <p><b>Paciente:</b> ${esc(u.name)} &nbsp;|&nbsp; <b>Alergias:</b> ${esc(u.medical.allergies || 'Ninguna')} &nbsp;|&nbsp; <b>Fecha:</b> ${fmtDate(date)}</p>
  <p><b>Rx / Indicaciones:</b></p><div class="rx">${esc(text)}</div>
  <p style="margin-top:48px;">Firma del doctor(a): ______________________________<br><small>${esc(currentUser?.name || '')}</small></p>
  <script>window.print()<\/script></body></html>`);
  w.document.close();
}
function printPlan() {
  const u = DB.users.find((x) => x.id === clinPatient);
  const rec = getRecord(clinPatient);
  if (!rec.plan.length) {
    toast('Agrega al menos una partida al presupuesto.', 'warn');
    return;
  }
  const total = rec.plan.reduce((a, p) => a + (p.price - p.discount), 0),
    paid = rec.plan.reduce((a, p) => a + p.paid, 0);
  const w = window.open('', '_blank');
  if (!w) {
    toast('Activa las ventanas emergentes para imprimir el PDF.', 'warn');
    return;
  }
  try {
    w.opener = null;
  } catch (e) {}
  w.document
    .write(`<html><head><title>Presupuesto — ${esc(DB.settings.name)}</title><style>body{font-family:Arial,sans-serif;padding:40px;color:#16323a;max-width:720px;margin:auto}h1{color:${DB.settings.colors.primary};margin:0}table{width:100%;border-collapse:collapse;margin:18px 0}th,td{border:1px solid #d9ecec;padding:9px;text-align:left}th{background:#e8f6f7}</style></head><body>
  <h1>${esc(DB.settings.name)}</h1><p>${esc(DB.settings.address)} · Tel: ${esc(DB.settings.phone)}</p><hr>
  <h2>Plan de tratamiento y presupuesto</h2>
  <p><b>Paciente:</b> ${esc(u.name)} &nbsp;|&nbsp; <b>Fecha:</b> ${fmtDate(dISO(0))}</p>
  <table><thead><tr><th>Servicio</th><th>Precio</th><th>Descuento</th><th>Abonado</th><th>Saldo</th></tr></thead><tbody>
  ${rec.plan.map((p) => `<tr><td>${esc(p.service)}</td><td>${money(p.price)}</td><td>${money(p.discount)}</td><td>${money(p.paid)}</td><td><b>${money(p.price - p.discount - p.paid)}</b></td></tr>`).join('')}
  </tbody></table>
  <p style="font-size:16px;">Total neto: <b>${money(total)}</b> &nbsp;|&nbsp; Abonado: <b>${money(paid)}</b> &nbsp;|&nbsp; Saldo pendiente: <b style="color:#F96D3F;">${money(total - paid)}</b></p>
  ${rec.consent ? `<p><b>Consentimiento firmado:</b><br><img src="${esc(safeUrl(rec.consent))}" style="max-height:80px;border:1px solid #ccc;border-radius:6px;"></p>` : ''}
  <script>window.print()<\/script></body></html>`);
  w.document.close();
}
function drawPlan(el) {
  const rec = getRecord(clinPatient);
  const total = rec.plan.reduce((a, p) => a + ((Number(p.price) || 0) - (Number(p.discount) || 0)), 0);
  const paid = rec.plan.reduce((a, p) => a + (Number(p.paid) || 0), 0);
  el.innerHTML = `<div class="grid-2" style="align-items:start;">
    <div class="mini-card"><h4><i class="fa-solid fa-clipboard-list"></i> Plan de tratamiento y presupuesto</h4>
      <div class="table-wrap" style="box-shadow:none;"><table class="tbl" style="min-width:0;"><thead><tr><th>Servicio</th><th>Precio</th><th>Dto.</th><th>Abonos</th><th>Saldo</th><th></th></tr></thead><tbody>
      ${rec.plan.map((p, i) => `<tr><td>${esc(p.service)}</td><td>${money(p.price)}</td><td>${money(p.discount)}</td><td>${money(p.paid)}</td><td><b>${money((Number(p.price) || 0) - (Number(p.discount) || 0) - (Number(p.paid) || 0))}</b></td><td><button class="mini-btn danger" onclick="removePlanRow(${i})"><i class="fa-solid fa-trash"></i></button></td></tr>`).join('') || '<tr><td colspan="6">Sin partidas.</td></tr>'}
      </tbody></table></div>
      <div class="form-row" style="margin-top:14px;">
        <div class="field"><label>Servicio</label><select class="select" id="planService" aria-label="Servicio del plan de tratamiento">${DB.services.map((s) => `<option value="${esc(s.name)}" data-p="${Number(s.price) || 0}">${esc(s.name)}</option>`).join('')}</select></div>
        <div class="field"><label>Descuento ($)</label><input class="input" type="number" id="planDiscount" aria-label="Descuento del plan de tratamiento en pesos" value="0" min="0"></div>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button class="btn btn-primary btn-sm" onclick="addPlanRow()"><i class="fa-solid fa-plus"></i> Agregar partida</button>
        <button class="btn btn-ghost btn-sm" onclick="printPlan()"><i class="fa-solid fa-file-pdf"></i> Imprimir presupuesto PDF</button>
      </div>
      <p style="margin-top:14px; font-size:.95rem;">Total: <b>${money(total)}</b> · Abonado: <b>${money(paid)}</b> · <span style="color:var(--accent-2);">Saldo: <b>${money(total - paid)}</b></span></p>
      <div style="margin-top:20px; padding-top:16px; border-top:1px solid var(--border);">
        <h4><i class="fa-solid fa-chart-pie"></i> Reporte de ingresos</h4>
        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:10px;">
          <select class="select" id="repPeriod" aria-label="Periodo del reporte" style="width:auto; padding:7px 10px; font-size:.84rem;" onchange="renderIncomeReport()"><option value="month">Mensual</option><option value="day">Diario</option></select>
          <input class="input" type="date" id="repDate" aria-label="Fecha del reporte" value="${dISO(0)}" style="width:auto; padding:7px 10px; font-size:.84rem;" onchange="renderIncomeReport()">
        </div>
        <div id="incomeReportBox" style="font-size:.86rem;"></div>
      </div>
    </div>
    <div>
      <div class="mini-card"><h4><i class="fa-solid fa-money-bill-wave"></i> Registrar pago</h4>
        <div class="form-row">
          <div class="field"><label for="payConcept">Concepto</label><input class="input" id="payConcept" placeholder="Ej. Anticipo implante"></div>
          <div class="field"><label for="payAmount">Monto ($)</label><input class="input" type="number" id="payAmount" min="1"></div>
        </div>
        <div class="field"><label>Método</label><select class="select" id="payMethod"><option>Efectivo</option><option>Tarjeta</option><option>Transferencia</option></select></div>
        <button class="btn btn-accent btn-sm" onclick="addPayment()"><i class="fa-solid fa-plus"></i> Registrar pago</button>
      </div>
      <div class="mini-card"><h4><i class="fa-solid fa-receipt"></i> Pagos del paciente</h4>
        ${
          DB.payments
            .filter((p) => p.userId === clinPatient)
            .map(
              (p) =>
                `<div class="summary-row"><span>${fmtDateShort(p.date)} · ${esc(p.concept)} (${esc(p.method)})</span><b>${money(p.amount)}</b><button class="mini-btn" title="Recibo" onclick="printReceipt('${p.id}')"><i class="fa-solid fa-print"></i></button></div>`
            )
            .join('') || '<p style="color:var(--muted); font-size:.88rem;">Sin pagos registrados.</p>'
        }
      </div>
      <div class="mini-card"><h4><i class="fa-solid fa-chart-column"></i> Ingresos mensuales</h4><canvas id="payChart" height="160"></canvas></div>
    </div></div>`;
  drawPayChart();
  renderIncomeReport();
}
function renderIncomeReport() {
  const box = $('#incomeReportBox');
  if (!box) return;
  const mode = $('#repPeriod')?.value || 'month',
    dt = $('#repDate')?.value || dISO(0);
  const key = mode === 'day' ? dt : dt.slice(0, 7);
  const list = DB.payments.filter((p) => (mode === 'day' ? p.date === key : p.date.startsWith(key)));
  const sum = (m) => list.filter((p) => !m || p.method === m).reduce((a, p) => a + p.amount, 0);
  box.innerHTML = `<div class="summary-row"><span>Total (${list.length} cobros)</span><b style="color:var(--success);">${money(sum())}</b></div>
    <div class="summary-row"><span>Efectivo</span><b>${money(sum('Efectivo'))}</b></div>
    <div class="summary-row"><span>Tarjeta</span><b>${money(sum('Tarjeta'))}</b></div>
    <div class="summary-row" style="border:none;"><span>Transferencia</span><b>${money(sum('Transferencia'))}</b></div>`;
}
function addPlanRow() {
  const sel = $('#planService');
  if (!sel || !sel.selectedOptions.length) {
    toast('Agrega primero un servicio en Contenido.', 'warn');
    return;
  }
  const rec = getRecord(clinPatient);
  rec.plan.push({
    service: sel.value,
    price: Number(sel.selectedOptions[0].dataset.p) || 0,
    discount: Math.max(0, +$('#planDiscount').value || 0),
    paid: 0,
  });
  saveDB();
  drawClin();
}
function removePlanRow(i) {
  getRecord(clinPatient).plan.splice(i, 1);
  saveDB();
  drawClin();
}
function addPayment() {
  const amt = +$('#payAmount').value;
  if (!amt || amt <= 0) {
    toast('Ingresa un monto válido.', 'warn');
    return;
  }
  const u = DB.users.find((x) => x.id === clinPatient);
  DB.payments.unshift({
    id: uid(),
    userId: clinPatient,
    patient: u.name,
    concept: $('#payConcept').value.trim() || 'Pago de tratamiento',
    amount: amt,
    method: $('#payMethod').value,
    date: dISO(0),
    ts: Date.now(),
  });
  const rec = getRecord(clinPatient);
  const open = rec.plan.find((p) => p.paid < p.price - p.discount);
  if (open) open.paid = Math.min(open.price - open.discount, open.paid + amt);
  saveDB();
  log(`Pago registrado: ${money(amt)} (${u.name})`);
  drawClin();
  toast('Pago registrado.', 'success');
}
function printReceipt(id) {
  const p = DB.payments.find((x) => x.id === id);
  if (!p) return;
  const w = window.open('', '_blank');
  if (!w) {
    toast('Activa las ventanas emergentes para imprimir el recibo.', 'warn');
    return;
  }
  try {
    w.opener = null;
  } catch (e) {}
  w.document
    .write(`<html><head><title>Recibo — ${esc(DB.settings.name)}</title><style>body{font-family:Arial;padding:40px;color:#16323a;max-width:520px}h1{color:#0F8B8D}.box{border:2px dashed #0F8B8D;border-radius:12px;padding:24px}</style></head><body>
  <div class="box"><h1>Recibo de pago</h1><p>${esc(DB.settings.name)} · ${esc(DB.settings.address)} · Tel: ${esc(DB.settings.phone)}</p><hr>
  <p><b>Paciente:</b> ${esc(p.patient)}</p><p><b>Concepto:</b> ${esc(p.concept)}</p><p><b>Fecha:</b> ${fmtDate(p.date)}</p><p><b>Método:</b> ${esc(p.method)}</p>
  <h2 style="color:#0F8B8D;">Monto: ${money(p.amount)}</h2><p>¡Gracias por tu confianza!</p></div><script>window.print()<\/script></body></html>`);
  w.document.close();
}
let payChartInst = null;
function drawPayChart() {
  const cv = $('#payChart');
  if (!cv || typeof Chart === 'undefined') return;
  const labels = [],
    data = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    labels.push(d.toLocaleDateString('es-MX', { month: 'short' }));
    data.push(DB.payments.filter((p) => p.date.startsWith(key)).reduce((a, p) => a + p.amount, 0));
  }
  if (payChartInst) payChartInst.destroy();
  payChartInst = new Chart(cv, {
    type: 'bar',
    data: { labels, datasets: [{ label: 'Ingresos ($)', data, backgroundColor: '#0F8B8D', borderRadius: 8 }] },
    options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } },
  });
}
function drawInv(el) {
  const low = DB.inventory.filter((i) => i.stock <= i.min);
  el.innerHTML = `${low.length ? `<div class="mini-card" style="border-left:5px solid var(--danger);"><b><i class="fa-solid fa-triangle-exclamation" style="color:var(--danger);"></i> Alerta de stock bajo:</b> ${low.map((i) => esc(i.name)).join(', ')}</div>` : ''}
  <div class="mini-card"><h4><i class="fa-solid fa-boxes-stacked"></i> Inventario de materiales</h4>
  <div class="table-wrap" style="box-shadow:none;"><table class="tbl" style="min-width:0;"><thead><tr><th>Material</th><th>Stock</th><th>Mínimo</th><th>Unidad</th><th>Acciones</th></tr></thead><tbody>
  ${DB.inventory
    .map(
      (
        i
      ) => `<tr class="${i.stock <= i.min ? 'low-stock-row' : ''}"><td><b>${esc(i.name)}</b>${i.stock <= i.min ? ' <span class="status-badge st-cancelada" style="margin-left:6px;">Bajo</span>' : ''}</td><td>${i.stock}</td><td>${i.min}</td><td>${esc(i.unit)}</td>
  <td><div class="tbl-actions"><button class="mini-btn" onclick="adjustStock('${i.id}',1)"><i class="fa-solid fa-plus"></i></button><button class="mini-btn" onclick="adjustStock('${i.id}',-1)"><i class="fa-solid fa-minus"></i></button><button class="mini-btn danger" onclick="deleteInv('${i.id}')"><i class="fa-solid fa-trash"></i></button></div></td></tr>`
    )
    .join('')}
  </tbody></table></div>
  <div class="form-row" style="margin-top:16px;">
    <div class="field"><label for="invName">Material</label><input class="input" id="invName"></div>
    <div class="field"><label for="invStock">Stock inicial</label><input class="input" type="number" id="invStock" value="0"></div>
    <div class="field"><label>Mínimo</label><input class="input" type="number" id="invMin" value="5"></div>
    <div class="field"><label for="invUnit">Unidad</label><input class="input" id="invUnit" placeholder="piezas"></div>
  </div>
  <button class="btn btn-primary btn-sm" onclick="addInv()"><i class="fa-solid fa-plus"></i> Agregar material</button></div>`;
}
function adjustStock(id, d) {
  const i = DB.inventory.find((x) => x.id === id);
  i.stock = Math.max(0, i.stock + d);
  saveDB();
  drawClin();
}
function deleteInv(id) {
  confirmAction('Eliminar material', '¿Eliminar del inventario?', () => {
    DB.inventory = DB.inventory.filter((i) => i.id !== id);
    saveDB();
    drawClin();
  });
}
function addInv() {
  const n = $('#invName').value.trim();
  if (!n) return;
  DB.inventory.push({
    id: uid(),
    name: n,
    stock: +$('#invStock').value || 0,
    min: +$('#invMin').value || 5,
    unit: $('#invUnit').value.trim() || 'piezas',
  });
  saveDB();
  drawClin();
}
function drawAgenda(el) {
  el.innerHTML = `<div class="grid-3">${DB.doctors
    .map((d) => {
      const today = DB.appointments.filter(
        (a) => a.doctorId === d.id && a.date === dISO(0) && a.status !== 'cancelada'
      );
      return `<div class="mini-card"><div style="display:flex; gap:12px; align-items:center;"><img src="${esc(safeUrl(d.img) || avatarFor({ name: d.name }))}" alt="${esc(d.name)}" style="width:56px;height:56px;border-radius:50%;object-fit:cover;"><div><b>${esc(d.name)}</b><br><small style="color:var(--muted);">${esc(d.spec)}</small></div></div>
    <p style="font-size:.85rem; color:var(--muted); margin:12px 0;">${esc(d.hours)}</p>
    <b style="font-size:.85rem;">Citas de hoy (${today.length}):</b>
    ${today.map((a) => `<div class="summary-row"><span>${esc(a.time)} h · ${esc(a.service)}</span><span class="status-badge st-${a.status}">${a.status}</span></div>`).join('') || '<p style="color:var(--muted); font-size:.85rem;">Sin citas hoy.</p>'}</div>`;
    })
    .join('')}</div>`;
}

/* ---------- ADMINISTRADOR ---------- */
let chartInsts = {};
function renderAdmin(section) {
  if (!requireRole('admin')) return;
  currentAdminSection = section;
  $$('#adminSidebar .side-link[data-admin]').forEach((x) => x.classList.toggle('on', x.dataset.admin === section));
  const titles = {
    dashboard: 'Resumen',
    custom: 'Personalización',
    users: 'Usuarios',
    appointments: 'Citas',
    patients: 'Pacientes',
    clinical: 'Clínica',
    content: 'Contenido',
    backup: 'Respaldo',
    settings: 'Configuración',
    logs: 'Bitácora',
  };
  $('#adminTitle').textContent = titles[section] || 'Panel';
  $('#adminUserChip').textContent = currentUser.name + ' · Administrador';
  const c = $('#adminContent');
  if (section === 'dashboard') {
    renderSkeleton(c);
    setTimeout(() => {
      if ($('#adminView').style.display === 'none' || $('#adminTitle').textContent !== 'Resumen') return;
      const today = dISO(0),
        week = dISO(-7);
      const monthKey = today.slice(0, 7);
      const income = DB.payments.filter((p) => p.date.startsWith(monthKey)).reduce((a, p) => a + p.amount, 0);
      const balances = DB.users
        .filter((u) => u.role === 'paciente')
        .reduce((a, u) => {
          const r = DB.records[u.id];
          if (!r) return a;
          return (
            a +
            r.plan.reduce((x, p) => x + ((Number(p.price) || 0) - (Number(p.discount) || 0) - (Number(p.paid) || 0)), 0)
          );
        }, 0);
      c.innerHTML = `<div class="stat-grid">
        ${statCard('fa-users', '#0F8B8D', DB.users.filter((u) => u.role === 'paciente').length, 'Total pacientes')}
        ${statCard('fa-calendar-day', '#f5b301', DB.appointments.filter((a) => a.date === today && a.status !== 'cancelada').length, 'Citas del día')}
        ${statCard('fa-calendar-week', '#7c5cd6', DB.appointments.filter((a) => a.date >= week && a.status !== 'cancelada').length, 'Citas de la semana')}
        ${statCard('fa-comments', '#e8a13a', DB.reviews.filter((r) => r.status === 'pendiente').length + DB.comments.filter((x) => x.status === 'pendiente').length, 'Comentarios pendientes')}
        ${statCard('fa-flag', '#e5484d', DB.reports.filter((r) => r.status === 'pendiente').length, 'Reportes pendientes')}
        ${statCard('fa-money-bill-wave', '#1f9d66', money(income), 'Ingresos del mes')}
        ${statCard('fa-wallet', '#f96d3f', money(balances), 'Saldos pendientes')}
        ${statCard('fa-boxes-stacked', '#b91c1c', DB.inventory.filter((i) => i.stock <= i.min).length, 'Alertas de inventario')}
      </div>
      <div class="grid-2">
        <div class="mini-card"><h4>Citas por mes</h4><canvas id="ch1" height="170"></canvas></div>
        <div class="mini-card"><h4>Servicios más solicitados</h4><canvas id="ch2" height="170"></canvas></div>
        <div class="mini-card"><h4>Nuevos pacientes</h4><canvas id="ch3" height="170"></canvas></div>
        <div class="mini-card"><h4>Ingresos</h4><canvas id="ch4" height="170"></canvas></div>
      </div>`;
      drawAdminCharts();
    }, 120);
  } else if (section === 'custom') {
    renderCustom(c);
  } else if (section === 'users') {
    renderUsers(c);
  } else if (section === 'appointments') {
    renderApptSection(c);
  } else if (section === 'patients') {
    c.innerHTML = `<div class="filter-bar"><input class="input" id="patSearch" aria-label="Buscar pacientes" placeholder="Buscar paciente..." style="flex:1; min-width:220px;"><button class="btn btn-ghost btn-sm" onclick="exportPatientsCSV()"><i class="fa-solid fa-file-csv"></i> Exportar CSV</button></div><div id="patList"></div>`;
    const draw = (q) => {
      const list = DB.users.filter(
        (u) => u.role === 'paciente' && (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
      );
      $('#patList').innerHTML = list.length
        ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Paciente</th><th>Contacto</th><th>Citas</th><th>Pagos</th><th>Acciones</th></tr></thead><tbody>
      ${list
        .map(
          (
            u
          ) => `<tr><td><img class="avatar-sm" src="${esc(avatarFor(u))}" alt=""> ${esc(u.name)}</td><td>${esc(u.phone)}<br><small style="color:var(--muted);">${esc(u.email)}</small></td><td>${DB.appointments.filter((a) => a.userId === u.id).length}</td><td>${money(DB.payments.filter((p) => p.userId === u.id).reduce((a, p) => a + p.amount, 0))}</td>
      <td><div class="tbl-actions"><button class="mini-btn" title="Ver ficha" onclick="viewPatient('${u.id}')"><i class="fa-solid fa-eye"></i></button><button class="mini-btn" title="Limpiar perfil" onclick="cleanProfile('${u.id}')"><i class="fa-solid fa-eraser"></i></button><button class="mini-btn danger" title="Eliminar" onclick="deleteUser('${u.id}')"><i class="fa-solid fa-trash"></i></button></div></td></tr>`
        )
        .join('')}
      </tbody></table></div>`
        : '<div class="empty"><i class="fa-solid fa-users"></i>Sin resultados.</div>';
    };
    draw('');
    $('#patSearch').addEventListener('input', (e) => draw(e.target.value.toLowerCase()));
  } else if (section === 'clinical') {
    renderClinical(c);
  } else if (section === 'content') {
    renderContent(c);
  } else if (section === 'backup') {
    const mods = [
      ['citas', 'Citas'],
      ['pacientes', 'Pacientes'],
      ['comentarios', 'Comentarios y reseñas'],
      ['publicaciones', 'Publicaciones'],
      ['pagos', 'Pagos'],
      ['inventario', 'Inventario'],
    ];
    c.innerHTML = `<div class="grid-2" style="align-items:start;">
      <div class="mini-card"><h4><i class="fa-solid fa-file-export"></i> Exportar reportes (CSV / JSON)</h4>
        <button class="btn btn-primary btn-block" style="margin-bottom:14px;" onclick="exportJSON()"><i class="fa-solid fa-database"></i> Respaldo completo del sitio (JSON)</button>
        ${mods.map(([k, l]) => `<div class="summary-row" style="align-items:center;"><span><b>${l}</b></span><span style="display:flex; gap:6px;"><button class="btn btn-ghost btn-sm" style="padding:5px 12px; font-size:.76rem;" onclick="exportCSV('${k}')"><i class="fa-solid fa-file-csv"></i> CSV</button><button class="btn btn-ghost btn-sm" style="padding:5px 12px; font-size:.76rem;" onclick="exportJSONSection('${k}')"><i class="fa-solid fa-file-code"></i> JSON</button></span></div>`).join('')}
      </div>
      <div class="mini-card"><h4><i class="fa-solid fa-file-import"></i> Importar / Restaurar</h4>
        <button class="btn btn-ghost btn-block" style="margin-bottom:10px;" onclick="$('#importInput').click()"><i class="fa-solid fa-upload"></i> Importar respaldo JSON</button>
        <button class="btn btn-block" style="background:#fde2e2; color:#b91c1c;" onclick="factoryReset()"><i class="fa-solid fa-triangle-exclamation"></i> Restaurar valores de fábrica</button>
        <p style="font-size:.82rem; color:var(--muted); margin-top:12px;">La restauración de fábrica borra todos los datos guardados en <code>localStorage</code> y vuelve a los valores iniciales.</p>
      </div></div>`;
  } else if (section === 'settings') {
    renderSettings(c);
  } else if (section === 'logs') {
    renderLogsView(c, true);
  }
}
function drawAdminCharts() {
  if (typeof Chart === 'undefined') return;
  Object.values(chartInsts).forEach((x) => x.destroy());
  chartInsts = {};
  const months = [],
    keys = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    months.push(d.toLocaleDateString('es-MX', { month: 'short' }));
  }
  const mk = (id, type, labels, data, color) => {
    const cv = $(id);
    if (!cv) return;
    chartInsts[id] = new Chart(cv, {
      type,
      data: {
        labels,
        datasets: [
          {
            label: '',
            data,
            backgroundColor: color,
            borderColor: color,
            borderRadius: 8,
            tension: 0.4,
            fill: type === 'line',
          },
        ],
      },
      options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } },
    });
  };
  mk(
    '#ch1',
    'line',
    months,
    keys.map((k) => DB.appointments.filter((a) => a.date.startsWith(k)).length),
    '#0F8B8D'
  );
  const svcCount = {};
  DB.appointments.forEach((a) => (svcCount[a.service] = (svcCount[a.service] || 0) + 1));
  mk('#ch2', 'bar', Object.keys(svcCount), Object.values(svcCount), '#FF8A65');
  mk(
    '#ch3',
    'bar',
    months,
    keys.map(
      (k) =>
        DB.users.filter((u) => u.role === 'paciente' && formatLocalDate(new Date(u.createdAt)).startsWith(k)).length
    ),
    '#7c5cd6'
  );
  mk(
    '#ch4',
    'line',
    months,
    keys.map((k) => DB.payments.filter((p) => p.date.startsWith(k)).reduce((a, p) => a + p.amount, 0)),
    '#1f9d66'
  );
}
/* --- Personalización --- */
const SECTION_ORDER_DEFAULT = [
  'servicios',
  'porque',
  'nosotros',
  'galeria',
  'testimonios',
  'promos',
  'blog',
  'cotizador',
  'faq',
  'contacto',
];
function getSecOrder() {
  const cur = DB.settings.sectionsOrder ? [...DB.settings.sectionsOrder] : [...SECTION_ORDER_DEFAULT];
  SECTION_ORDER_DEFAULT.forEach((k) => {
    if (!cur.includes(k)) cur.push(k);
  });
  return cur;
}
function secLabel(k) {
  return (
    {
      servicios: 'Servicios',
      porque: 'Por qué elegirnos',
      nosotros: 'Nosotros',
      galeria: 'Galería',
      testimonios: 'Testimonios',
      promos: 'Promociones y convenios',
      blog: 'Blog',
      cotizador: 'Cotizador y triage',
      faq: 'Preguntas frecuentes',
      contacto: 'Contacto y ubicación',
    }[k] || k
  );
}
function moveSectionRow(k, dir) {
  const order = getSecOrder();
  const i = order.indexOf(k),
    j = i + dir;
  if (i < 0 || j < 0 || j >= order.length) return;
  [order[i], order[j]] = [order[j], order[i]];
  DB.settings.sectionsOrder = order;
  saveDB();
  applySettings();
  renderAdmin('custom');
}
function bindSectionDrag() {
  let dragKey = null;
  $$('#secOrderList [data-sec]').forEach((row) => {
    row.addEventListener('dragstart', () => {
      dragKey = row.dataset.sec;
      row.style.opacity = '.45';
    });
    row.addEventListener('dragend', () => {
      row.style.opacity = '';
    });
    row.addEventListener('dragover', (e) => e.preventDefault());
    row.addEventListener('drop', (e) => {
      e.preventDefault();
      const target = row.dataset.sec;
      if (!dragKey || dragKey === target) return;
      const order = getSecOrder();
      const from = order.indexOf(dragKey),
        to = order.indexOf(target);
      if (from < 0 || to < 0) return;
      order.splice(from, 1);
      order.splice(to, 0, dragKey);
      DB.settings.sectionsOrder = order;
      saveDB();
      applySettings();
      renderAdmin('custom');
      toast('Orden de secciones actualizado.', 'success');
    });
  });
}
function renderCustom(c) {
  ensureDBDefaults();
  const s = DB.settings;
  const presets = [
    ['Teal', '#0F8B8D', '#0B6E70', '#FF8A65'],
    ['Azul', '#2563eb', '#1d4ed8', '#f59e0b'],
    ['Verde', '#16a34a', '#15803d', '#f59e0b'],
    ['Morado', '#7c3aed', '#6d28d9', '#f472b6'],
    ['Rosa', '#db2777', '#be185d', '#f59e0b'],
  ];
  const fonts = [
    'Poppins',
    'Montserrat',
    'Inter',
    'Roboto',
    'Open Sans',
    'Lato',
    'Playfair Display',
    'Nunito',
    'Raleway',
    'Oswald',
    'Merriweather',
    'Work Sans',
  ];
  const order = getSecOrder();
  c.innerHTML = `
  <fieldset class="cfg"><legend>Colores y tema</legend>
    ${[
      ['primary', 'Color principal'],
      ['secondary', 'Color secundario'],
      ['accent', 'Color de acento'],
      ['bg', 'Fondo'],
      ['text', 'Texto'],
    ]
      .map(
        ([k, l]) =>
          `<div class="color-row"><input type="color" id="cc_${k}" value="${esc(s.colors[k])}"><label for="cc_${k}">${l}</label><code style="font-size:.8rem; color:var(--muted);">${esc(s.colors[k])}</code></div>`
      )
      .join('')}
    <div class="theme-presets">${presets.map(([n, p, sec, a]) => `<button class="theme-preset" onclick="applyPresetTheme('${p}','${sec}','${a}')"><span class="tp-dot" style="background:${p};"></span>${n}</button>`).join('')}</div>
    <div style="margin-top:14px; display:flex; gap:10px; flex-wrap:wrap;">
      <button class="btn btn-primary btn-sm" onclick="saveCustomColors()"><i class="fa-solid fa-floppy-disk"></i> Aplicar colores</button>
      <button class="btn btn-ghost btn-sm" onclick="resetTheme()">Restablecer colores</button>
    </div>
  </fieldset>
  <fieldset class="cfg"><legend>Tipografías</legend>
    <div class="form-row">
      <div class="field"><label>Fuente de títulos</label><select class="select" id="cf_title">${fonts.map((f) => `<option ${s.fonts.title === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
      <div class="field"><label for="cf_body">Fuente de texto</label><select class="select" id="cf_body">${fonts.map((f) => `<option ${s.fonts.body === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
    </div>
    <div class="field"><label>Tamaño base (px)</label><input class="input" type="number" id="cf_size" value="${s.fonts.size}" min="13" max="22"></div>
    <button class="btn btn-primary btn-sm" onclick="saveCustomFonts()"><i class="fa-solid fa-floppy-disk"></i> Aplicar tipografías</button>
  </fieldset>
  <fieldset class="cfg"><legend>Identidad (nombre, logo, favicon) y Hero</legend>
    <div class="field"><label for="cf_name">Nombre del consultorio</label><input class="input" id="cf_name" value="${esc(s.name)}"></div>
    <div class="form-row">
      <div class="field"><label>Logo (URL o subir imagen)</label><div class="input-group"><input class="input" id="cf_logo" value="${esc(s.logo || '')}" placeholder="Vacío = ícono de diente"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('cf_logo')"><i class="fa-solid fa-upload"></i></button></div></div>
      <div class="field"><label>Favicon (URL o subir imagen)</label><div class="input-group"><input class="input" id="cf_favicon" value="${esc(s.favicon || '')}" placeholder="Vacío = ícono dental"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('cf_favicon')"><i class="fa-solid fa-upload"></i></button></div></div>
    </div>
    <div class="field"><label>Hero — título</label><input class="input" id="cf_heroTitle" value="${esc(s.hero.title)}"></div>
    <div class="field"><label>Hero — subtítulo</label><textarea class="textarea" id="cf_heroSub" rows="2">${esc(s.hero.subtitle)}</textarea></div>
    <div class="form-row">
      <div class="field"><label>Texto botón 1</label><input class="input" id="cf_btn1" value="${esc(s.hero.btn1)}"></div>
      <div class="field"><label>Texto botón 2</label><input class="input" id="cf_btn2" value="${esc(s.hero.btn2)}"></div>
    </div>
    <div class="field"><label>Imagen del hero (URL o subir)</label><div class="input-group"><input class="input" id="cf_heroImg" value="${esc(s.hero.img)}"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('cf_heroImg')"><i class="fa-solid fa-upload"></i></button></div></div>
    <div class="field"><label for="cf_about">Texto "Nosotros"</label><textarea class="textarea" id="cf_about" rows="3">${esc(s.about)}</textarea></div>
    <div class="field"><label>Imagen "Nosotros" (URL o subir)</label><div class="input-group"><input class="input" id="cf_aboutImg" value="${esc(s.aboutImg)}"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('cf_aboutImg')"><i class="fa-solid fa-upload"></i></button></div></div>
    <p style="font-weight:700; font-size:.9rem; margin:14px 0 8px;"><i class="fa-solid fa-layer-group" style="color:var(--primary);"></i> Tarjetas flotantes del hero</p>
    ${(
      s.heroCards || [
        { title: 'Atención sin dolor', sub: 'Técnicas modernas y suaves' },
        { title: 'Horario flexible', sub: 'Lun a Sáb · 9 a.m. a 7 p.m.' },
        { title: 'Primera valoración', sub: 'Sin costo este mes' },
      ]
    )
      .map(
        (hc, i) =>
          `<div class="form-row"><div class="field"><label for="hc_${i}_title">Tarjeta ${i + 1} — título</label><input class="input" id="hc_${i}_title" value="${esc(hc.title)}"></div><div class="field"><label for="hc_${i}_sub">Tarjeta ${i + 1} — subtítulo</label><input class="input" id="hc_${i}_sub" value="${esc(hc.sub)}"></div></div>`
      )
      .join('')}
    <p style="font-weight:700; font-size:.9rem; margin:14px 0 8px;"><i class="fa-solid fa-hashtag" style="color:var(--primary);"></i> Contadores de "Nosotros"</p>
    ${Array.from({ length: 4 }, (_, i) => s.counters?.[i] || { val: 0, label: '' })
      .map(
        (ct, i) =>
          `<div class="form-row"><div class="field"><label for="cnt_${i}_val">Contador ${i + 1} — número</label><input class="input" type="number" id="cnt_${i}_val" value="${+ct.val || 0}"></div><div class="field"><label for="cnt_${i}_lbl">Etiqueta</label><input class="input" id="cnt_${i}_lbl" value="${esc(ct.label)}"></div></div>`
      )
      .join('')}
    <p style="font-weight:700; font-size:.9rem; margin:14px 0 8px;"><i class="fa-solid fa-heart" style="color:var(--primary);"></i> Tarjetas "Por qué elegirnos"</p>
    ${Array.from({ length: 4 }, (_, i) => s.whyItems?.[i] || { icon: 'fa-star', title: '', desc: '' })
      .map(
        (w, i) =>
          `<div class="form-row"><div class="field"><label for="why_${i}_title">Punto ${i + 1} — título / ícono</label><div class="input-group"><input class="input" id="why_${i}_title" value="${esc(w.title)}"><input class="input" id="why_${i}_icon" value="${esc(w.icon)}" style="max-width:150px;"></div></div><div class="field"><label for="why_${i}_desc">Descripción</label><input class="input" id="why_${i}_desc" value="${esc(w.desc)}"></div></div>`
      )
      .join('')}
    <button class="btn btn-primary btn-sm" onclick="saveCustomHero()"><i class="fa-solid fa-floppy-disk"></i> Aplicar cambios</button>
  </fieldset>
  <fieldset class="cfg"><legend>Secciones: orden, visibilidad y títulos</legend>
    <p style="font-size:.84rem; color:var(--muted);">Arrastra las secciones o usa las flechas para cambiar su orden. Activa o desactiva el interruptor y edita sus encabezados.</p>
    <div id="secOrderList">${order
      .map(
        (k, i, arr) => `<div class="switch-row" draggable="true" data-sec="${k}" style="cursor:grab; flex-wrap:wrap;">
      <span style="display:flex; align-items:center; gap:9px;"><i class="fa-solid fa-grip-vertical" style="color:var(--muted);"></i> <b style="font-weight:600;">${secLabel(k)}</b></span>
      <span style="display:flex; align-items:center; gap:7px;">
        <button class="mini-btn" title="Subir" ${i === 0 ? 'disabled' : ''} onclick="moveSectionRow('${k}',-1)"><i class="fa-solid fa-arrow-up"></i></button>
        <button class="mini-btn" title="Bajar" ${i === arr.length - 1 ? 'disabled' : ''} onclick="moveSectionRow('${k}',1)"><i class="fa-solid fa-arrow-down"></i></button>
        <label class="switch"><input type="checkbox" id="cs_${k}" ${s.sections[k] !== false ? 'checked' : ''}><span class="sl"></span></label>
      </span>
      ${s.sectionTexts[k] ? `<div style="flex-basis:100%; display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:8px;"><input class="input" style="padding:7px 10px; font-size:.82rem;" id="stx_${k}_t" value="${esc(s.sectionTexts[k].title || '')}" placeholder="Título de sección"><input class="input" style="padding:7px 10px; font-size:.82rem;" id="stx_${k}_s" value="${esc(s.sectionTexts[k].sub || '')}" placeholder="Subtítulo (opcional)"></div>` : ''}
    </div>`
      )
      .join('')}</div>
    <button class="btn btn-primary btn-sm" style="margin-top:12px;" onclick="saveCustomSections()"><i class="fa-solid fa-floppy-disk"></i> Guardar secciones</button>
  </fieldset>
  <fieldset class="cfg"><legend>Módulos</legend>
    ${Object.keys(s.modules)
      .map(
        (k) =>
          `<div class="switch-row"><span>${k[0].toUpperCase() + k.slice(1)}</span><label class="switch"><input type="checkbox" id="cm_${k}" ${s.modules[k] ? 'checked' : ''}><span class="sl"></span></label></div>`
      )
      .join('')}
    <button class="btn btn-primary btn-sm" style="margin-top:12px;" onclick="saveCustomModules()"><i class="fa-solid fa-floppy-disk"></i> Aplicar módulos</button>
  </fieldset>
  <fieldset class="cfg"><legend>Contacto, redes sociales y pie de página</legend>
    <div class="form-row">
      <div class="field"><label>Dirección</label><input class="input" id="ct_address" value="${esc(s.address)}"></div>
      <div class="field"><label>Teléfono (visible)</label><input class="input" id="ct_phone" value="${esc(s.phone)}"></div>
    </div>
    <div class="form-row">
      <div class="field"><label>WhatsApp (solo números)</label><input class="input" id="ct_wa" value="${esc(s.whatsapp)}"></div>
      <div class="field"><label>Correo</label><input class="input" id="ct_email" value="${esc(s.email)}"></div>
    </div>
    <div class="field"><label>URL del mapa (iframe)</label><input class="input" id="ct_map" value="${esc(s.mapUrl)}"></div>
    <div class="field"><label>Horario (texto)</label><textarea class="textarea" id="ct_hours" rows="3">${esc(s.hoursText)}</textarea></div>
    <div class="field"><label>Descripción del pie de página</label><textarea class="textarea" id="ct_footer" rows="2">${esc(s.footerAbout || '')}</textarea></div>
    <div class="form-row">
      <div class="field"><label>Facebook</label><input class="input" id="ct_fb" value="${esc(s.social.facebook || '')}"></div>
      <div class="field"><label>Instagram</label><input class="input" id="ct_ig" value="${esc(s.social.instagram || '')}"></div>
    </div>
    <div class="form-row">
      <div class="field"><label>TikTok</label><input class="input" id="ct_tt" value="${esc(s.social.tiktok || '')}"></div>
      <div class="field"><label>YouTube</label><input class="input" id="ct_yt" value="${esc(s.social.youtube || '')}"></div>
    </div>
    <button class="btn btn-primary btn-sm" onclick="saveCustomContact()"><i class="fa-solid fa-floppy-disk"></i> Aplicar contacto</button>
  </fieldset>
  <fieldset class="cfg"><legend>Estilo visual, SEO y CSS adicional</legend>
    <div class="form-row">
      <div class="field"><label>Radio de bordes (px)</label><input class="input" type="number" id="st_radius" value="${s.radius}" min="0" max="32"></div>
      <div class="field"><label>Ancho del contenedor (px)</label><input class="input" type="number" id="st_container" value="${s.container}" min="960" max="1500"></div>
    </div>
    <div class="switch-row"><span>Sombras suaves</span><label class="switch"><input type="checkbox" id="st_shadows" ${s.shadows !== false ? 'checked' : ''}><span class="sl"></span></label></div>
    <div class="switch-row"><span>Animaciones al hacer scroll</span><label class="switch"><input type="checkbox" id="st_anim" ${s.animations !== false ? 'checked' : ''}><span class="sl"></span></label></div>
    <div class="switch-row"><span>Modo oscuro por defecto</span><label class="switch"><input type="checkbox" id="st_dark" ${s.darkDefault ? 'checked' : ''}><span class="sl"></span></label></div>
    <div class="field" style="margin-top:12px;"><label>Título SEO</label><input class="input" id="seo_title" value="${esc(s.seo.title)}"></div>
    <div class="field"><label>Descripción SEO</label><textarea class="textarea" id="seo_desc" rows="2">${esc(s.seo.desc)}</textarea></div>
    <div class="field"><label>Palabras clave</label><input class="input" id="seo_kw" value="${esc(s.seo.keywords)}"></div>
    <div class="field"><label>Imagen Open Graph (URL o subir)</label><div class="input-group"><input class="input" id="seo_og" value="${esc(s.seo.og || '')}"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('seo_og')"><i class="fa-solid fa-upload"></i></button></div></div>
    <div class="field"><label>CSS personalizado</label><textarea class="textarea" id="st_css" rows="3" placeholder="/* Tu CSS aquí */">${esc(s.customCss)}</textarea></div>
    <button class="btn btn-primary btn-sm" onclick="saveCustomStyle()"><i class="fa-solid fa-floppy-disk"></i> Aplicar estilo y SEO</button>
  </fieldset>
  <fieldset class="cfg"><legend>Banner superior y textos legales</legend>
    <div class="switch-row"><span>Banner activo</span><label class="switch"><input type="checkbox" id="bn_active" ${s.banner.active ? 'checked' : ''}><span class="sl"></span></label></div>
    <div class="switch-row"><span>Textos legales revisados</span><label class="switch"><input type="checkbox" id="lg_reviewed" ${s.legal.reviewed ? 'checked' : ''}><span class="sl"></span></label></div>
    <div class="form-row" style="margin-top:10px;">
      <div class="field"><label>Texto del banner</label><input class="input" id="bn_text" value="${esc(s.banner.text)}"></div>
      <div class="field"><label>Color del banner</label><input type="color" id="bn_color" value="${esc(s.banner.color || '#0F8B8D')}" style="width:100%; height:44px; border:1px solid var(--border); border-radius:10px;"></div>
    </div>
    <div class="form-row">
      <div class="field"><label>Inicio (fecha)</label><input class="input" type="date" id="bn_start" value="${esc(s.banner.start)}"></div>
      <div class="field"><label>Fin (fecha)</label><input class="input" type="date" id="bn_end" value="${esc(s.banner.end)}"></div>
    </div>
    <div class="field"><label>Aviso de privacidad</label><textarea class="textarea" id="lg_privacy" rows="4">${esc(s.legal.privacy)}</textarea></div>
    <div class="field"><label>Términos y condiciones</label><textarea class="textarea" id="lg_terms" rows="4">${esc(s.legal.terms)}</textarea></div>
    <button class="btn btn-primary btn-sm" onclick="saveCustomBanner()"><i class="fa-solid fa-floppy-disk"></i> Aplicar</button>
  </fieldset>
  <fieldset class="cfg"><legend>Perfiles de pacientes, insignias y ficha dental</legend>
    ${[
      ['wall', 'Muro de pacientes'],
      ['posts', 'Publicaciones'],
      ['photos', 'Fotos'],
      ['comments', 'Comentarios'],
      ['publicProfiles', 'Perfiles públicos'],
    ]
      .map(
        ([k, l]) =>
          `<div class="switch-row"><span>${l}</span><label class="switch"><input type="checkbox" id="cp_${k}" ${s.profile[k] !== false ? 'checked' : ''}><span class="sl"></span></label></div>`
      )
      .join('')}
    <div class="form-row" style="margin-top:12px;">
      <div class="field"><label>Límite objetivo de imagen comprimida (KB)</label><input class="input" type="number" id="cp_maxkb" value="${s.profile.maxImgKB || 500}" min="100" max="2000"></div>
      <div class="field"><label>Recompensa de referido</label><input class="input" id="cp_reward" value="${esc(s.referral.reward)}"></div>
    </div>
    <div class="field"><label>Portadas predeterminadas (una URL por línea)</label><textarea class="textarea" id="cp_covers" rows="2">${esc((s.profile.presetCovers || []).join('\n'))}</textarea></div>
    <div class="field"><label>Avatares predeterminados (una URL por línea)</label><textarea class="textarea" id="cp_avatars" rows="2">${esc((s.profile.presetAvatars || []).join('\n'))}</textarea></div>
    <div class="field"><label>Campos extra de la ficha dental privada (separados por coma)</label><input class="input" id="cp_medfields" value="${esc((s.profile.extraMedicalFields || []).join(', '))}" placeholder="Ej. Tipo de sangre, Bruxismo, Seguro médico"></div>
    <div class="field"><label>Insignias personalizadas (una por línea: <code>Etiqueta | fa-icono | citasMínimas</code>)</label><textarea class="textarea" id="cp_badges" rows="2" placeholder="Embajador VIP | fa-gem | 5">${esc((s.profile.customBadges || []).map((b) => `${b.label} | ${b.icon} | ${b.minAppts || 0}`).join('\n'))}</textarea></div>
    <button class="btn btn-primary btn-sm" onclick="saveCustomProfile()"><i class="fa-solid fa-floppy-disk"></i> Aplicar configuración de perfiles</button>
  </fieldset>`;
  bindSectionDrag();
  // Vista previa en vivo al ajustar selectores de color
  ['primary', 'secondary', 'accent', 'bg', 'text'].forEach((k) => {
    const inp = $('#cc_' + k);
    if (!inp) return;
    inp.addEventListener('input', () => {
      const codeEl = inp.parentElement.querySelector('code');
      if (codeEl) codeEl.textContent = inp.value;
      DB.settings.colors[k] = inp.value;
      syncThemeColors();
    });
  });
}
function saveCustomColors() {
  const s = DB.settings;
  ['primary', 'secondary', 'accent', 'bg', 'text'].forEach((k) => (s.colors[k] = $('#cc_' + k).value));
  saveDB();
  applySettings();
  persistSiteSettings('Colores aplicados en vivo.');
}
function applyPresetTheme(p, sec, a) {
  DB.settings.colors.primary = p;
  DB.settings.colors.secondary = sec;
  DB.settings.colors.accent = a;
  saveDB();
  applySettings();
  renderAdmin('custom');
  persistSiteSettings('Tema aplicado.');
}
function resetTheme() {
  DB.settings.colors = { primary: '#0F8B8D', secondary: '#0B6E70', accent: '#FF8A65', bg: '#ffffff', text: '#16323a' };
  saveDB();
  applySettings();
  renderAdmin('custom');
  persistSiteSettings('Tema restablecido.');
}
function saveCustomFonts() {
  const s = DB.settings;
  s.fonts.title = $('#cf_title').value;
  s.fonts.body = $('#cf_body').value;
  s.fonts.size = +$('#cf_size').value || 16;
  fontSize = s.fonts.size;
  saveDB();
  applySettings();
  persistSiteSettings('Tipografías aplicadas.');
}
function saveCustomHero() {
  const s = DB.settings;
  s.name = $('#cf_name').value.trim() || s.name;
  s.logo = $('#cf_logo').value.trim();
  s.favicon = $('#cf_favicon').value.trim();
  s.hero.title = $('#cf_heroTitle').value;
  s.hero.subtitle = $('#cf_heroSub').value;
  s.hero.btn1 = $('#cf_btn1').value;
  s.hero.btn2 = $('#cf_btn2').value;
  s.hero.img = $('#cf_heroImg').value.trim();
  s.about = $('#cf_about').value;
  s.aboutImg = $('#cf_aboutImg').value.trim();
  s.heroCards = [0, 1, 2].map((i) => ({
    title: $(`#hc_${i}_title`)?.value || '',
    sub: $(`#hc_${i}_sub`)?.value || '',
  }));
  s.counters = [0, 1, 2, 3].map((i) => ({
    val: +$(`#cnt_${i}_val`)?.value || 0,
    label: $(`#cnt_${i}_lbl`)?.value || '',
  }));
  s.whyItems = [0, 1, 2, 3].map((i) => ({
    icon: $(`#why_${i}_icon`)?.value.trim() || 'fa-star',
    title: $(`#why_${i}_title`)?.value || '',
    desc: $(`#why_${i}_desc`)?.value || '',
  }));
  saveDB();
  applySettings();
  persistSiteSettings('Identidad, hero y contadores actualizados.');
}
function saveCustomSections() {
  getSecOrder().forEach((k) => {
    const cb = $('#cs_' + k);
    if (cb) DB.settings.sections[k] = cb.checked;
    const t = $(`#stx_${k}_t`),
      sub = $(`#stx_${k}_s`);
    if (t) DB.settings.sectionTexts[k] = { title: t.value.trim(), sub: sub ? sub.value.trim() : '' };
  });
  saveDB();
  applySettings();
  persistSiteSettings('Secciones actualizadas.');
}
function saveCustomModules() {
  Object.keys(DB.settings.modules).forEach((k) => (DB.settings.modules[k] = $('#cm_' + k).checked));
  saveDB();
  applySettings();
  persistSiteSettings('Módulos actualizados.');
}
function saveCustomContact() {
  const s = DB.settings;
  s.address = $('#ct_address').value;
  s.phone = $('#ct_phone').value;
  s.whatsapp = $('#ct_wa').value.replace(/\D/g, '');
  s.email = $('#ct_email').value;
  s.mapUrl = $('#ct_map').value;
  s.hoursText = $('#ct_hours').value;
  s.footerAbout = $('#ct_footer').value;
  s.social.facebook = $('#ct_fb').value;
  s.social.instagram = $('#ct_ig').value;
  s.social.tiktok = $('#ct_tt').value;
  s.social.youtube = $('#ct_yt').value;
  saveDB();
  applySettings();
  persistSiteSettings('Contacto, redes y pie de página actualizados.');
}
function saveCustomStyle() {
  const s = DB.settings;
  s.radius = Math.max(0, +$('#st_radius').value || 0);
  s.container = +$('#st_container').value || 1200;
  s.shadows = $('#st_shadows').checked;
  s.animations = $('#st_anim').checked;
  s.darkDefault = $('#st_dark').checked;
  s.seo.title = $('#seo_title').value;
  s.seo.desc = $('#seo_desc').value;
  s.seo.keywords = $('#seo_kw').value;
  s.seo.og = $('#seo_og').value.trim();
  s.customCss = $('#st_css').value;
  saveDB();
  applySettings();
  persistSiteSettings('Estilo y SEO aplicados.');
}
function saveCustomBanner() {
  const s = DB.settings;
  s.banner.active = $('#bn_active').checked;
  s.banner.text = $('#bn_text').value;
  s.banner.color = $('#bn_color').value;
  s.banner.start = $('#bn_start').value;
  s.banner.end = $('#bn_end').value;
  s.legal.privacy = $('#lg_privacy').value;
  s.legal.terms = $('#lg_terms').value;
  s.legal.reviewed = $('#lg_reviewed').checked;
  saveDB();
  applySettings();
  persistSiteSettings('Banner y textos legales actualizados.');
}
function saveCustomProfile() {
  const s = DB.settings;
  ['wall', 'posts', 'photos', 'comments', 'publicProfiles'].forEach((k) => (s.profile[k] = $('#cp_' + k).checked));
  s.profile.maxImgKB = Math.max(100, +$('#cp_maxkb').value || 500);
  s.profile.presetCovers = $('#cp_covers')
    .value.split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
  s.profile.presetAvatars = $('#cp_avatars')
    .value.split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
  s.profile.extraMedicalFields = $('#cp_medfields')
    .value.split(',')
    .map((x) => x.trim())
    .filter(Boolean);
  s.profile.customBadges = $('#cp_badges')
    .value.split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [label, icon = 'fa-award', min = '0'] = l.split('|').map((x) => x.trim());
      return { label, icon, minAppts: +min || 0 };
    })
    .filter((b) => b.label);
  s.referral.reward = $('#cp_reward').value;
  saveDB();
  applySettings();
  persistSiteSettings('Configuración de perfiles aplicada.');
}
/* --- Usuarios --- */
function renderUsers(c) {
  c.innerHTML = `<div class="mini-card" style="margin-bottom:20px;"><h4><i class="fa-solid fa-user-plus"></i> Crear usuario</h4>
    <div class="form-row">
      <div class="field"><label>Nombre</label><input class="input" id="nu_name"></div>
      <div class="field"><label>Correo</label><input class="input" id="nu_email"></div>
    </div>
    <div class="form-row">
      <div class="field"><label>Contraseña</label><input class="input" id="nu_pass"></div>
      <div class="field"><label>Rol</label><select class="select" id="nu_role"><option value="paciente">Paciente</option><option value="moderador">Moderador</option><option value="admin">Administrador</option></select></div>
    </div>
    <button class="btn btn-primary btn-sm" onclick="createUser()"><i class="fa-solid fa-plus"></i> Crear usuario</button></div>
  <div class="filter-bar"><input class="input" id="userSearch" aria-label="Buscar usuarios" placeholder="Buscar usuario..." style="flex:1; min-width:220px;">
    <select class="select" id="userRoleFilter" aria-label="Filtrar usuarios por rol"><option value="">Todos los roles</option><option value="paciente">Paciente</option><option value="moderador">Moderador</option><option value="admin">Administrador</option></select></div>
  <div id="userList"></div>`;
  const draw = () => {
    const q = ($('#userSearch').value || '').toLowerCase(),
      rf = $('#userRoleFilter').value;
    const list = DB.users.filter(
      (u) => (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)) && (!rf || u.role === rf)
    );
    $('#userList').innerHTML = list.length
      ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Usuario</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
    ${list
      .map(
        (
          u
        ) => `<tr><td><img class="avatar-sm" src="${esc(avatarFor(u))}" alt=""> <b>${esc(u.name)}</b><br><small style="color:var(--muted);">${esc(u.email)}</small></td>
    <td><select class="select" style="width:auto; padding:6px 10px;" onchange="changeRole('${u.id}', this.value)">${['paciente', 'moderador', 'admin'].map((r) => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${r}</option>`).join('')}</select></td>
    <td>${u.suspended ? '<span class="status-badge st-cancelada">Suspendido</span>' : '<span class="status-badge st-aprobada">Activo</span>'}</td>
    <td><div class="tbl-actions">
      <button class="mini-btn" title="Restablecer contraseña" onclick="resetUserPass('${u.id}')"><i class="fa-solid fa-key"></i></button>
      <button class="mini-btn" title="${u.suspended ? 'Reactivar' : 'Suspender'}" onclick="toggleSuspendAdmin('${u.id}')"><i class="fa-solid fa-ban"></i></button>
      <button class="mini-btn" title="Editar perfil" onclick="editUserProfile('${u.id}')"><i class="fa-solid fa-pen"></i></button>
      <button class="mini-btn danger" title="Eliminar" onclick="deleteUser('${u.id}')"><i class="fa-solid fa-trash"></i></button>
    </div></td></tr>`
      )
      .join('')}</tbody></table></div>`
      : '<div class="empty"><i class="fa-solid fa-users"></i>Sin resultados.</div>';
  };
  draw();
  $('#userSearch').addEventListener('input', draw);
  $('#userRoleFilter').addEventListener('change', draw);
}
async function createUser() {
  if (!ensureAdminAction()) return;
  if (isSupabaseBackend()) {
    toast(
      'En modo Supabase las cuentas se crean desde el panel de Authentication. Crea el usuario ahí y su perfil se generará automáticamente como paciente.',
      'info'
    );
    return;
  }
  if (!passwordCryptoAvailable()) {
    toast('La creación de usuarios requiere HTTPS o localhost.', 'error');
    return;
  }
  const name = $('#nu_name').value.trim(),
    email = $('#nu_email').value.trim().toLowerCase(),
    pass = $('#nu_pass').value,
    role = $('#nu_role').value;
  if (!name || !emailOk(email) || pass.length < 6) {
    toast('Completa nombre, correo válido y contraseña (mín. 6).', 'error');
    return;
  }
  if (DB.users.some((u) => u.email.toLowerCase() === email)) {
    toast('Ese correo ya existe.', 'error');
    return;
  }
  const user = mkUser({
    name,
    email,
    pass: '',
    role,
    referralCode:
      name
        .split(' ')[0]
        .toUpperCase()
        .replace(/[^A-Z]/g, '') + Math.floor(100 + Math.random() * 900),
  });
  await setUserPassword(user, pass);
  DB.users.push(user);
  saveDB();
  log('Usuario creado: ' + name + ' (' + role + ')');
  renderAdmin('users');
  toast('Usuario creado.', 'success');
}
function changeRole(id, role) {
  if (!ensureAdminAction()) return;
  const u = DB.users.find((x) => x.id === id);
  if (!u) return;
  if (u.id === currentUser.id && role !== 'admin') {
    toast('No puedes quitar tu propio rol de administrador.', 'error');
    renderAdmin('users');
    return;
  }
  if (isSupabaseBackend()) {
    toast(
      'El cambio de rol en Supabase se gestiona desde Table Editor (profiles.role) por seguridad. No se aplicó ningún cambio.',
      'warn'
    );
    renderAdmin('users');
    return;
  }
  u.role = role;
  saveDB();
  log(`Rol cambiado: ${u.name} → ${role}`);
  toast('Rol actualizado.', 'success');
}
function resetUserPass(id) {
  if (!ensureAdminAction()) return;
  const u = DB.users.find((x) => x.id === id);
  if (!u) return;
  if (isSupabaseBackend()) {
    toast('Las contraseñas en Supabase se restablecen desde Authentication → Users (o con “Enviar recuperación”).', 'info');
    return;
  }
  openEditorModal(
    `Restablecer contraseña — ${u.name}`,
    `<form id="resetUserPassForm" onsubmit="event.preventDefault(); document.getElementById('editorSaveBtn').click()"><div class="field"><label for="ed_upass">Nueva contraseña (mín. 6 caracteres)</label><input class="input" type="password" autocomplete="new-password" id="ed_upass" value="Temporal123!"></div></form>`,
    async () => {
      const np = $('#ed_upass').value.trim();
      if (np.length < 6) {
        toast('Mínimo 6 caracteres.', 'warn');
        return false;
      }
      await setUserPassword(u, np);
      u.failed = 0;
      u.lockedUntil = 0;
      saveDB();
      log(`Contraseña restablecida: ${u.name}`);
      toast('Contraseña restablecida.', 'success');
    }
  );
}
function toggleSuspendAdmin(id) {
  if (!ensureAdminAction()) return;
  const u = DB.users.find((x) => x.id === id);
  if (!u) return;
  if (u.id === currentUser.id) {
    toast('No puedes suspender tu propia cuenta.', 'error');
    return;
  }
  if (isSupabaseBackend()) {
    toast('La suspensión de cuentas en Supabase todavía no se sincroniza; no se aplicó ningún cambio.', 'warn');
    return;
  }
  u.suspended = !u.suspended;
  u.suspendedUntil = 0;
  saveDB();
  log(`${u.suspended ? 'Suspendido' : 'Reactivado'}: ${u.name}`);
  renderAdmin('users');
}
function editUserProfile(id) {
  if (!ensureAdminAction()) return;
  const u = DB.users.find((x) => x.id === id);
  if (!u) return;
  if (isSupabaseBackend()) {
    toast('La edición de otros usuarios en Supabase todavía no se sincroniza; no se aplicó ningún cambio.', 'warn');
    return;
  }
  openEditorModal(
    `Editar usuario — ${u.name}`,
    `
    <div class="form-row"><div class="field"><label>Nombre</label><input class="input" id="ed_uname" value="${esc(u.name)}"></div><div class="field"><label>Teléfono</label><input class="input" id="ed_uphone" value="${esc(u.phone || '')}"></div></div>
    <div class="field"><label>Biografía</label><textarea class="textarea" id="ed_ubio" rows="2">${esc(u.bio || u.profile.bio || '')}</textarea></div>
    <div class="field"><label>Ciudad</label><input class="input" id="ed_ucity" value="${esc(u.profile.city || '')}"></div>`,
    () => {
      u.name = $('#ed_uname').value.trim() || u.name;
      u.phone = $('#ed_uphone').value.trim();
      u.bio = $('#ed_ubio').value.trim();
      u.profile.bio = u.bio;
      u.profile.city = $('#ed_ucity').value.trim();
      saveDB();
      log(`Usuario editado: ${u.name}`);
      renderAdmin('users');
      toast('Perfil actualizado.', 'success');
    }
  );
}
function cleanProfile(id) {
  if (!ensureAdminAction()) return;
  const u = DB.users.find((x) => x.id === id);
  if (!u) return;
  if (isSupabaseBackend()) {
    toast('Limpiar el perfil de un usuario en Supabase todavía no se sincroniza; no se aplicó ningún cambio.', 'warn');
    return;
  }
  confirmAction('Limpiar perfil', 'Se borrarán publicaciones, fotos y reseñas de ' + u.name + '.', () => {
    DB.posts = DB.posts.filter((p) => p.userId !== id);
    DB.photos = DB.photos.filter((p) => p.userId !== id);
    DB.reviews = DB.reviews.filter((r) => r.userId !== id);
    saveDB();
    toast('Perfil limpio.', 'success');
  });
}
function deleteUser(id) {
  if (!ensureAdminAction()) return;
  const u = DB.users.find((x) => x.id === id);
  if (!u) return;
  if (u.id === currentUser.id) {
    toast('No puedes eliminar tu propia cuenta.', 'error');
    return;
  }
  if (isSupabaseBackend()) {
    toast('La eliminación de cuentas en Supabase se gestiona desde Authentication → Users; no se aplicó ningún cambio.', 'warn');
    return;
  }
  confirmAction('Eliminar usuario', 'Se eliminará ' + u.name + ' y sus datos.', () => {
    DB.users = DB.users.filter((x) => x.id !== id);
    saveDB();
    log('Usuario eliminado: ' + u.name);
    renderAdmin('users');
  });
}
/* --- Helper para reordenar listas --- */
function moveArr(arrKey, idx, dir, renderFn) {
  const arr = DB[arrKey];
  if (!arr) return;
  const j = idx + dir;
  if (idx < 0 || j < 0 || j >= arr.length) return;
  [arr[idx], arr[j]] = [arr[j], arr[idx]];
  saveDB();
  if (renderFn) renderFn();
  renderAdmin('content');
}
function openEditorModal(title, html, onSave) {
  $('#editorTitle').textContent = title;
  $('#editorBody').innerHTML =
    html +
    `<div style="display:flex; gap:10px; justify-content:flex-end; margin-top:16px;"><button class="btn btn-ghost btn-sm" onclick="closeModal('editorModal')">Cancelar</button><button class="btn btn-primary btn-sm" id="editorSaveBtn"><i class="fa-solid fa-floppy-disk"></i> Guardar cambios</button></div>`;
  $('#editorSaveBtn').addEventListener('click', async () => {
    const result = await onSave();
    if (result !== false) closeModal('editorModal');
  });
  openModal('editorModal');
}
/* --- Contenido (servicios, doctores, blog, faq, chatbot, promos, cupones, antes/después, galería) --- */
function renderContent(c) {
  ensureDBDefaults();
  c.innerHTML = `
  <fieldset class="cfg"><legend>Servicios (${DB.services.length})</legend>
    <div class="table-wrap" style="box-shadow:none;"><table class="tbl" style="min-width:0;"><thead><tr><th>Servicio</th><th>Precio</th><th>Duración</th><th>Acciones</th></tr></thead><tbody>
    ${DB.services
      .map(
        (
          s,
          i,
          arr
        ) => `<tr><td><i class="fa-solid ${esc(s.icon || 'fa-tooth')}" style="color:var(--primary); width:18px;"></i> <b>${esc(s.name)}</b><br><small style="color:var(--muted);">${esc((s.desc || '').slice(0, 62))}…</small></td><td>${Number(s.price) > 0 ? money(s.price) : 'Por confirmar'}</td><td>${s.duration || 0} min</td>
    <td><div class="tbl-actions">
      <button class="mini-btn" title="Subir" ${i === 0 ? 'disabled' : ''} onclick="moveArr('services',${i},-1,renderServices)"><i class="fa-solid fa-arrow-up"></i></button>
      <button class="mini-btn" title="Bajar" ${i === arr.length - 1 ? 'disabled' : ''} onclick="moveArr('services',${i},1,renderServices)"><i class="fa-solid fa-arrow-down"></i></button>
      <button class="mini-btn" title="Editar completo" onclick="editService('${s.id}')"><i class="fa-solid fa-pen"></i></button>
      <button class="mini-btn danger" title="Eliminar" onclick="deleteService('${s.id}')"><i class="fa-solid fa-trash"></i></button>
    </div></td></tr>`
      )
      .join('')}
    </tbody></table></div>
    <button class="btn btn-primary btn-sm" style="margin-top:14px;" onclick="editService(null)"><i class="fa-solid fa-plus"></i> Nuevo servicio</button>
  </fieldset>
  <fieldset class="cfg"><legend>Equipo de doctores (${DB.doctors.length})</legend>
    <div class="table-wrap" style="box-shadow:none;"><table class="tbl" style="min-width:0;"><thead><tr><th>Doctor</th><th>Especialidad</th><th>Horario</th><th>Acciones</th></tr></thead><tbody>
    ${DB.doctors
      .map(
        (
          d,
          i,
          arr
        ) => `<tr><td><img class="avatar-sm" src="${esc(safeUrl(d.img) || avatarFor({ name: d.name }))}" alt=""> <b>${esc(d.name)}</b></td><td>${esc(d.spec)}</td><td>${esc(d.hours)}</td>
    <td><div class="tbl-actions">
      <button class="mini-btn" ${i === 0 ? 'disabled' : ''} onclick="moveArr('doctors',${i},-1,renderDoctors)"><i class="fa-solid fa-arrow-up"></i></button>
      <button class="mini-btn" ${i === arr.length - 1 ? 'disabled' : ''} onclick="moveArr('doctors',${i},1,renderDoctors)"><i class="fa-solid fa-arrow-down"></i></button>
      <button class="mini-btn" title="Editar" onclick="editDoctor('${d.id}')"><i class="fa-solid fa-pen"></i></button>
      <button class="mini-btn danger" onclick="deleteDoctor('${d.id}')"><i class="fa-solid fa-trash"></i></button>
    </div></td></tr>`
      )
      .join('')}
    </tbody></table></div>
    <button class="btn btn-primary btn-sm" style="margin-top:14px;" onclick="editDoctor(null)"><i class="fa-solid fa-plus"></i> Nuevo doctor(a)</button>
  </fieldset>
  <fieldset class="cfg"><legend>Casos Antes y Después (${DB.beforeAfter.length})</legend>
    <div class="table-wrap" style="box-shadow:none;"><table class="tbl" style="min-width:0;"><thead><tr><th>Caso</th><th>Antes</th><th>Después</th><th>Acciones</th></tr></thead><tbody>
    ${DB.beforeAfter
      .map(
        (
          b,
          i,
          arr
        ) => `<tr><td><b>${esc(b.title)}</b></td><td><img src="${esc(safeUrl(b.before))}" style="width:72px;height:46px;object-fit:cover;border-radius:8px;"></td><td><img src="${esc(safeUrl(b.after))}" style="width:72px;height:46px;object-fit:cover;border-radius:8px;"></td>
    <td><div class="tbl-actions">
      <button class="mini-btn" ${i === 0 ? 'disabled' : ''} onclick="moveArr('beforeAfter',${i},-1,renderGallery)"><i class="fa-solid fa-arrow-up"></i></button>
      <button class="mini-btn" ${i === arr.length - 1 ? 'disabled' : ''} onclick="moveArr('beforeAfter',${i},1,renderGallery)"><i class="fa-solid fa-arrow-down"></i></button>
      <button class="mini-btn" onclick="editBA('${b.id}')"><i class="fa-solid fa-pen"></i></button>
      <button class="mini-btn danger" onclick="deleteBA('${b.id}')"><i class="fa-solid fa-trash"></i></button>
    </div></td></tr>`
      )
      .join('')}
    </tbody></table></div>
    <button class="btn btn-primary btn-sm" style="margin-top:14px;" onclick="editBA(null)"><i class="fa-solid fa-plus"></i> Agregar caso antes/después</button>
  </fieldset>
  <fieldset class="cfg"><legend>Galería de fotos (${DB.gallery.length})</legend>
    <div style="display:flex; gap:10px; flex-wrap:wrap;">${DB.gallery.map((g, i, arr) => `<span style="position:relative; display:inline-block;"><img src="${esc(safeUrl(g))}" alt="Galería ${i + 1}" style="width:128px; height:88px; object-fit:cover; border-radius:10px;"><span style="position:absolute; top:4px; right:4px; display:flex; gap:3px;">${i > 0 ? `<button class="mini-btn" style="width:24px;height:24px;" onclick="moveArr('gallery',${i},-1,renderGallery)"><i class="fa-solid fa-arrow-left"></i></button>` : ''}${i < arr.length - 1 ? `<button class="mini-btn" style="width:24px;height:24px;" onclick="moveArr('gallery',${i},1,renderGallery)"><i class="fa-solid fa-arrow-right"></i></button>` : ''}<button class="mini-btn danger" style="width:24px;height:24px;" onclick="deleteGallery(${i})"><i class="fa-solid fa-trash"></i></button></span></span>`).join('')}</div>
    <div class="input-group" style="margin-top:14px;"><input class="input" id="gl_url" placeholder="URL de imagen"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('gl_url')"><i class="fa-solid fa-upload"></i> Subir</button><button class="btn btn-primary btn-sm" onclick="addGallery()">Agregar</button></div>
  </fieldset>
  <fieldset class="cfg"><legend>Blog de consejos (${DB.blog.length})</legend>
    <div class="table-wrap" style="box-shadow:none;"><table class="tbl" style="min-width:0;"><thead><tr><th>Artículo</th><th>Categoría</th><th>Publicación</th><th>Acciones</th></tr></thead><tbody>
    ${DB.blog.map((b) => `<tr><td><b>${esc(b.title)}</b></td><td><span class="chip">${esc(b.cat)}</span></td><td>${fmtDateShort(b.scheduled || b.date)}${(b.scheduled || b.date) > dISO(0) ? ' <span class="status-badge st-pendiente">Programado</span>' : ''}</td><td><div class="tbl-actions"><button class="mini-btn" title="Editar" onclick="editBlog('${b.id}')"><i class="fa-solid fa-pen"></i></button><button class="mini-btn danger" onclick="deleteBlog('${b.id}')"><i class="fa-solid fa-trash"></i></button></div></td></tr>`).join('')}
    </tbody></table></div>
    <button class="btn btn-primary btn-sm" style="margin-top:14px;" onclick="editBlog(null)"><i class="fa-solid fa-plus"></i> Nuevo artículo</button>
  </fieldset>
  <fieldset class="cfg"><legend>Preguntas frecuentes (${DB.faqs.length})</legend>
    <div class="table-wrap" style="box-shadow:none;"><table class="tbl" style="min-width:0;"><thead><tr><th>Pregunta</th><th>Palabras clave</th><th>Acciones</th></tr></thead><tbody>
    ${DB.faqs
      .map(
        (
          f,
          i,
          arr
        ) => `<tr><td><b>${esc(f.q)}</b></td><td><small style="color:var(--muted);">${esc(f.kw || '')}</small></td>
    <td><div class="tbl-actions">
      <button class="mini-btn" ${i === 0 ? 'disabled' : ''} onclick="moveArr('faqs',${i},-1,renderFaqs)"><i class="fa-solid fa-arrow-up"></i></button>
      <button class="mini-btn" ${i === arr.length - 1 ? 'disabled' : ''} onclick="moveArr('faqs',${i},1,renderFaqs)"><i class="fa-solid fa-arrow-down"></i></button>
      <button class="mini-btn" onclick="editFaq('${f.id}')"><i class="fa-solid fa-pen"></i></button>
      <button class="mini-btn danger" onclick="deleteFaq('${f.id}')"><i class="fa-solid fa-trash"></i></button>
    </div></td></tr>`
      )
      .join('')}
    </tbody></table></div>
    <button class="btn btn-primary btn-sm" style="margin-top:14px;" onclick="editFaq(null)"><i class="fa-solid fa-plus"></i> Nueva FAQ</button>
  </fieldset>
  <fieldset class="cfg"><legend>Respuestas personalizadas del Chatbot (${DB.chatbotRules.length})</legend>
    <div class="table-wrap" style="box-shadow:none;"><table class="tbl" style="min-width:0;"><thead><tr><th>Palabras clave</th><th>Respuesta</th><th>Botón cita</th><th>Acciones</th></tr></thead><tbody>
    ${
      DB.chatbotRules
        .map(
          (
            r
          ) => `<tr><td><code>${esc(r.keywords)}</code></td><td>${esc(r.reply.slice(0, 80))}${r.reply.length > 80 ? '…' : ''}</td><td>${r.bookBtn ? 'Sí' : 'No'}</td>
    <td><div class="tbl-actions"><button class="mini-btn" onclick="editBotRule('${r.id}')"><i class="fa-solid fa-pen"></i></button><button class="mini-btn danger" onclick="deleteBotRule('${r.id}')"><i class="fa-solid fa-trash"></i></button></div></td></tr>`
        )
        .join('') || '<tr><td colspan="4">Sin reglas personalizadas.</td></tr>'
    }
    </tbody></table></div>
    <button class="btn btn-primary btn-sm" style="margin-top:14px;" onclick="editBotRule(null)"><i class="fa-solid fa-plus"></i> Nueva regla del chatbot</button>
  </fieldset>
  <fieldset class="cfg"><legend>Promociones, cupones y convenios</legend>
    <h4 style="margin-bottom:8px;">Promociones (${DB.promos.length})</h4>
    <div class="table-wrap" style="box-shadow:none; margin-bottom:12px;"><table class="tbl" style="min-width:0;"><thead><tr><th>Título</th><th>Oferta</th><th>Código</th><th>Vigencia</th><th></th></tr></thead><tbody>
    ${DB.promos.map((p) => `<tr><td><b>${esc(p.title)}</b></td><td>${esc(p.off)}</td><td><code>${esc(p.code)}</code></td><td>${fmtDateShort(p.expires)}</td><td><button class="mini-btn" onclick="editPromo('${p.id}')"><i class="fa-solid fa-pen"></i></button> <button class="mini-btn danger" onclick="deletePromo('${p.id}')"><i class="fa-solid fa-trash"></i></button></td></tr>`).join('') || '<tr><td colspan="5">Sin promociones.</td></tr>'}
    </tbody></table></div>
    <button class="btn btn-primary btn-sm" onclick="editPromo(null)"><i class="fa-solid fa-plus"></i> Nueva promoción</button>
    <h4 style="margin:20px 0 8px;">Cupones de descuento (${DB.coupons.length})</h4>
    <div class="table-wrap" style="box-shadow:none; margin-bottom:12px;"><table class="tbl" style="min-width:0;"><thead><tr><th>Código</th><th>Descuento</th><th>Usos / Límite</th><th>Vencimiento</th><th></th></tr></thead><tbody>
    ${DB.coupons.map((cp, i) => `<tr><td><code><b>${esc(cp.code)}</b></code></td><td>${cp.pct}%</td><td>${cp.used || 0} / ${cp.maxUses || '∞'}</td><td>${fmtDateShort(cp.expires)}</td><td><button class="mini-btn" onclick="editCoupon(${i})"><i class="fa-solid fa-pen"></i></button> <button class="mini-btn danger" onclick="deleteCoupon(${i})"><i class="fa-solid fa-trash"></i></button></td></tr>`).join('') || '<tr><td colspan="5">Sin cupones.</td></tr>'}
    </tbody></table></div>
    <button class="btn btn-primary btn-sm" onclick="editCoupon(null)"><i class="fa-solid fa-plus"></i> Nuevo cupón</button>
    <h4 style="margin:20px 0 8px;">Convenios con empresas y escuelas</h4>
    <div class="input-group"><input class="input" id="cv_name" placeholder="Nombre de empresa o escuela"><button class="btn btn-primary btn-sm" onclick="addConvenio()">Agregar convenio</button></div>
    <div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap;">${DB.convenios.map((cv, i) => `<span class="chip">${esc(cv)} <button style="background:none;border:none;color:inherit;cursor:pointer;" onclick="deleteConvenio(${i})"><i class="fa-solid fa-xmark"></i></button></span>`).join('')}</div>
  </fieldset>`;
}
function editService(id) {
  const s = id
    ? DB.services.find((x) => x.id === id)
    : { name: '', desc: '', icon: 'fa-tooth', img: '', price: null, duration: 45, postCare: '', bookable: true };
  if (!s) return;
  openEditorModal(
    id ? 'Editar servicio' : 'Nuevo servicio',
    `
    <div class="form-row"><div class="field"><label>Nombre *</label><input class="input" id="ed_name" value="${esc(s.name)}"></div><div class="field"><label>Precio ($)</label><input class="input" type="number" id="ed_price" min="0" value="${s.price ?? ''}" placeholder="Por confirmar"></div></div>
    <div class="form-row"><div class="field"><label>Duración (min)</label><input class="input" type="number" id="ed_dur" min="0" value="${s.duration || 0}"></div><div class="field"><label>Ícono Font Awesome</label><input class="input" id="ed_icon" value="${esc(s.icon || 'fa-tooth')}"></div></div>
    <div class="field"><label>Imagen opcional (URL o subir)</label><div class="input-group"><input class="input" id="ed_img" value="${esc(s.img || '')}"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('ed_img')"><i class="fa-solid fa-upload"></i></button></div></div>
    <div class="field"><label>Descripción</label><textarea class="textarea" id="ed_desc" rows="2">${esc(s.desc)}</textarea></div>
    <div class="field"><label>Instrucciones postratamiento</label><textarea class="textarea" id="ed_care" rows="2">${esc(s.postCare || '')}</textarea></div>`,
    () => {
      const name = $('#ed_name').value.trim();
      if (!name) {
        toast('Ingresa el nombre del servicio.', 'warn');
        return false;
      }
      const rawPrice = $('#ed_price').value.trim();
      const data = {
        name,
        price: rawPrice === '' ? null : Math.max(0, +rawPrice || 0),
        duration: Math.max(0, +$('#ed_dur').value || 0),
        icon: $('#ed_icon').value.trim() || 'fa-tooth',
        img: safeUrl($('#ed_img').value.trim()),
        desc: $('#ed_desc').value.trim(),
        postCare: $('#ed_care').value.trim(),
        bookable: id ? s.bookable : true,
      };
      if (id) Object.assign(s, data);
      else DB.services.push({ id: uid(), ...data });
      saveDB();
      renderServices();
      renderCotizador();
      renderAdmin('content');
      toast('Servicio guardado.', 'success');
    }
  );
}
function deleteService(id) {
  confirmAction('Eliminar servicio', '¿Eliminar este servicio?', () => {
    DB.services = DB.services.filter((s) => s.id !== id);
    saveDB();
    renderServices();
    renderCotizador();
    renderAdmin('content');
  });
}
function editDoctor(id) {
  const d = id
    ? DB.doctors.find((x) => x.id === id)
    : {
        name: '',
        spec: '',
        img: '',
        hours: 'Lun a Vie 09:00–19:00 · Sáb 09:00–14:00',
        schedule: { wd: ['09:00', '19:00'], sat: ['09:00', '14:00'] },
      };
  const sc = d.schedule || { wd: ['09:00', '19:00'], sat: ['09:00', '14:00'] };
  openEditorModal(
    id ? 'Editar doctor(a)' : 'Nuevo doctor(a)',
    `
    <div class="form-row"><div class="field"><label>Nombre *</label><input class="input" id="ed_name" value="${esc(d.name)}"></div><div class="field"><label>Especialidad</label><input class="input" id="ed_spec" value="${esc(d.spec)}"></div></div>
    <div class="field"><label>Foto (URL o subir)</label><div class="input-group"><input class="input" id="ed_img" value="${esc(d.img)}"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('ed_img')"><i class="fa-solid fa-upload"></i></button></div></div>
    <div class="form-row"><div class="field"><label>Lun a Vie — entrada</label><input class="input" type="time" id="ed_wdo" value="${esc(sc.wd ? sc.wd[0] : '')}"></div><div class="field"><label>Lun a Vie — salida</label><input class="input" type="time" id="ed_wdc" value="${esc(sc.wd ? sc.wd[1] : '')}"></div></div>
    <div class="form-row"><div class="field"><label>Sábados — entrada (vacío = descansa)</label><input class="input" type="time" id="ed_sato" value="${esc(sc.sat ? sc.sat[0] : '')}"></div><div class="field"><label>Sábados — salida</label><input class="input" type="time" id="ed_satc" value="${esc(sc.sat ? sc.sat[1] : '')}"></div></div>
    <div class="field"><label>Texto visible de horario (opcional)</label><input class="input" id="ed_hours" value="${esc(d.hours)}"></div>`,
    () => {
      const name = $('#ed_name').value.trim();
      if (!name) {
        toast('Ingresa el nombre.', 'warn');
        return false;
      }
      const wd = $('#ed_wdo').value && $('#ed_wdc').value ? [$('#ed_wdo').value, $('#ed_wdc').value] : null;
      const sat = $('#ed_sato').value && $('#ed_satc').value ? [$('#ed_sato').value, $('#ed_satc').value] : null;
      const autoHours =
        [wd ? `Lun a Vie ${wd[0]}–${wd[1]}` : '', sat ? `Sáb ${sat[0]}–${sat[1]}` : ''].filter(Boolean).join(' · ') ||
        'Previa cita';
      const data = {
        name,
        spec: $('#ed_spec').value.trim(),
        img: safeUrl($('#ed_img').value.trim()) || (DEMO_MODE ? 'https://i.pravatar.cc/600?img=8' : ''),
        hours: $('#ed_hours').value.trim() || autoHours,
        schedule: { wd, sat },
      };
      if (id) Object.assign(d, data);
      else DB.doctors.push({ id: uid(), ...data });
      saveDB();
      renderDoctors();
      renderAdmin('content');
      toast('Doctor y horario guardados.', 'success');
    }
  );
}
function deleteDoctor(id) {
  confirmAction('Eliminar doctor', '¿Eliminar este doctor?', () => {
    DB.doctors = DB.doctors.filter((d) => d.id !== id);
    saveDB();
    renderDoctors();
    renderAdmin('content');
  });
}
function editBA(id) {
  const b = id ? DB.beforeAfter.find((x) => x.id === id) : { title: '', before: '', after: '' };
  openEditorModal(
    id ? 'Editar caso antes/después' : 'Nuevo caso antes/después',
    `
    <div class="field"><label>Título del caso *</label><input class="input" id="ed_title" value="${esc(b.title)}" placeholder="Ej. Blanqueamiento láser"></div>
    <div class="field"><label>Foto ANTES (URL o subir) *</label><div class="input-group"><input class="input" id="ed_before" value="${esc(b.before)}"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('ed_before')"><i class="fa-solid fa-upload"></i></button></div></div>
    <div class="field"><label>Foto DESPUÉS (URL o subir) *</label><div class="input-group"><input class="input" id="ed_after" value="${esc(b.after)}"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('ed_after')"><i class="fa-solid fa-upload"></i></button></div></div>`,
    () => {
      const title = $('#ed_title').value.trim(),
        before = safeUrl($('#ed_before').value.trim()),
        after = safeUrl($('#ed_after').value.trim());
      if (!title || !before || !after) {
        toast('Completa título y URLs de imagen válidas.', 'warn');
        return false;
      }
      if (id) Object.assign(b, { title, before, after });
      else DB.beforeAfter.push({ id: uid(), title, before, after });
      saveDB();
      renderGallery();
      renderAdmin('content');
      toast('Caso guardado.', 'success');
    }
  );
}
function deleteBA(id) {
  confirmAction('Eliminar caso', '¿Eliminar este par antes/después?', () => {
    DB.beforeAfter = DB.beforeAfter.filter((x) => x.id !== id);
    activeBA = 0;
    saveDB();
    renderGallery();
    renderAdmin('content');
  });
}
function editBlog(id) {
  const b = id
    ? DB.blog.find((x) => x.id === id)
    : { title: '', cat: 'Higiene', img: '', scheduled: dISO(0), date: dISO(0), body: '' };
  openEditorModal(
    id ? 'Editar artículo' : 'Nuevo artículo',
    `
    <div class="form-row"><div class="field"><label>Título *</label><input class="input" id="ed_title" value="${esc(b.title)}"></div><div class="field"><label>Categoría</label><input class="input" id="ed_cat" value="${esc(b.cat)}"></div></div>
    <div class="form-row"><div class="field"><label>Imagen (URL o subir)</label><div class="input-group"><input class="input" id="ed_img" value="${esc(b.img || '')}"><button class="btn btn-ghost btn-sm" type="button" onclick="uploadToInput('ed_img')"><i class="fa-solid fa-upload"></i></button></div></div><div class="field"><label>Fecha de publicación programada</label><input class="input" type="date" id="ed_date" value="${esc(b.scheduled || b.date || dISO(0))}"></div></div>
    <div class="field"><label>Contenido (HTML básico permitido)</label><textarea class="textarea" id="ed_body" rows="6">${esc(b.body)}</textarea></div>`,
    () => {
      const title = $('#ed_title').value.trim();
      if (!title) {
        toast('Ingresa el título.', 'warn');
        return false;
      }
      const dt = $('#ed_date').value || dISO(0);
      const data = {
        title,
        cat: $('#ed_cat').value.trim() || 'General',
        img: safeUrl($('#ed_img').value.trim()),
        date: dt,
        scheduled: dt,
        body: $('#ed_body').value.trim(),
      };
      if (id) Object.assign(b, data);
      else DB.blog.unshift({ id: uid(), ...data });
      saveDB();
      renderBlog();
      renderAdmin('content');
      toast('Artículo guardado.', 'success');
    }
  );
}
function deleteBlog(id) {
  confirmAction('Eliminar artículo', '¿Eliminar este artículo?', () => {
    DB.blog = DB.blog.filter((b) => b.id !== id);
    saveDB();
    renderBlog();
    renderAdmin('content');
  });
}
function editFaq(id) {
  const f = id ? DB.faqs.find((x) => x.id === id) : { q: '', a: '', kw: '' };
  openEditorModal(
    id ? 'Editar pregunta frecuente' : 'Nueva pregunta frecuente',
    `
    <div class="field"><label>Pregunta *</label><input class="input" id="ed_q" value="${esc(f.q)}"></div>
    <div class="field"><label>Respuesta *</label><textarea class="textarea" id="ed_a" rows="3">${esc(f.a)}</textarea></div>
    <div class="field"><label>Palabras clave para el chatbot</label><input class="input" id="ed_kw" value="${esc(f.kw || '')}" placeholder="Separadas por espacio"></div>`,
    () => {
      const q = $('#ed_q').value.trim(),
        a = $('#ed_a').value.trim();
      if (!q || !a) {
        toast('Completa pregunta y respuesta.', 'warn');
        return false;
      }
      if (id) Object.assign(f, { q, a, kw: $('#ed_kw').value.trim() });
      else DB.faqs.push({ id: uid(), q, a, kw: $('#ed_kw').value.trim() });
      saveDB();
      renderFaqs();
      renderAdmin('content');
      toast('FAQ guardada.', 'success');
    }
  );
}
function deleteFaq(id) {
  confirmAction('Eliminar FAQ', '¿Eliminar esta pregunta?', () => {
    DB.faqs = DB.faqs.filter((f) => f.id !== id);
    saveDB();
    renderFaqs();
    renderAdmin('content');
  });
}
function editBotRule(id) {
  const r = id ? DB.chatbotRules.find((x) => x.id === id) : { keywords: '', reply: '', bookBtn: false };
  openEditorModal(
    id ? 'Editar regla del chatbot' : 'Nueva regla del chatbot',
    `
    <div class="field"><label>Palabras clave (separadas por espacio o coma) *</label><input class="input" id="ed_kw" value="${esc(r.keywords)}" placeholder="Ej. factura cfdi recibo"></div>
    <div class="field"><label>Respuesta del asistente *</label><textarea class="textarea" id="ed_reply" rows="3">${esc(r.reply)}</textarea></div>
    <label class="check"><input type="checkbox" id="ed_book" ${r.bookBtn ? 'checked' : ''}> Incluir botón “Agendar cita ahora”</label>`,
    () => {
      const keywords = $('#ed_kw').value.trim(),
        reply = $('#ed_reply').value.trim();
      if (!keywords || !reply) {
        toast('Completa palabras clave y respuesta.', 'warn');
        return false;
      }
      const data = { keywords, reply, bookBtn: $('#ed_book').checked };
      if (id) Object.assign(r, data);
      else DB.chatbotRules.push({ id: uid(), ...data });
      saveDB();
      renderAdmin('content');
      toast('Regla del chatbot guardada.', 'success');
    }
  );
}
function deleteBotRule(id) {
  DB.chatbotRules = DB.chatbotRules.filter((x) => x.id !== id);
  saveDB();
  renderAdmin('content');
}
function editPromo(id) {
  const p = id ? DB.promos.find((x) => x.id === id) : { title: '', off: '', desc: '', code: '', expires: dISO(30) };
  openEditorModal(
    id ? 'Editar promoción' : 'Nueva promoción',
    `
    <div class="form-row"><div class="field"><label>Título *</label><input class="input" id="ed_title" value="${esc(p.title)}"></div><div class="field"><label>Etiqueta oferta (ej. 20% OFF)</label><input class="input" id="ed_off" value="${esc(p.off)}"></div></div>
    <div class="form-row"><div class="field"><label>Código</label><input class="input" id="ed_code" value="${esc(p.code)}"></div><div class="field"><label>Vigente hasta</label><input class="input" type="date" id="ed_exp" value="${esc(p.expires || dISO(30))}"></div></div>
    <div class="field"><label>Descripción</label><textarea class="textarea" id="ed_desc" rows="2">${esc(p.desc)}</textarea></div>`,
    () => {
      const title = $('#ed_title').value.trim();
      if (!title) {
        toast('Ingresa el título.', 'warn');
        return false;
      }
      const data = {
        title,
        off: $('#ed_off').value.trim(),
        code: $('#ed_code').value.trim().toUpperCase(),
        expires: $('#ed_exp').value || dISO(30),
        desc: $('#ed_desc').value.trim(),
      };
      if (id) Object.assign(p, data);
      else DB.promos.push({ id: uid(), ...data });
      saveDB();
      renderPromos();
      renderAdmin('content');
      toast('Promoción guardada.', 'success');
    }
  );
}
function deletePromo(id) {
  DB.promos = DB.promos.filter((x) => x.id !== id);
  saveDB();
  renderPromos();
  renderAdmin('content');
}
function editCoupon(idx) {
  const cp = typeof idx === 'number' ? DB.coupons[idx] : { code: '', pct: 10, expires: dISO(60), maxUses: 50, used: 0 };
  openEditorModal(
    typeof idx === 'number' ? 'Editar cupón' : 'Nuevo cupón',
    `
    <div class="form-row"><div class="field"><label>Código *</label><input class="input" id="ed_code" value="${esc(cp.code)}"></div><div class="field"><label>Descuento (%)</label><input class="input" type="number" id="ed_pct" value="${cp.pct}" min="1" max="100"></div></div>
    <div class="form-row"><div class="field"><label>Fecha de vencimiento</label><input class="input" type="date" id="ed_exp" value="${esc(cp.expires || dISO(60))}"></div><div class="field"><label>Límite de usos (0 = ilimitado)</label><input class="input" type="number" id="ed_max" value="${cp.maxUses || 0}" min="0"></div></div>`,
    () => {
      const code = $('#ed_code').value.trim().toUpperCase();
      if (!code) {
        toast('Ingresa el código.', 'warn');
        return false;
      }
      const data = {
        code,
        pct: Math.min(100, Math.max(1, +$('#ed_pct').value || 10)),
        expires: $('#ed_exp').value || dISO(60),
        maxUses: +$('#ed_max').value || 0,
        used: cp.used || 0,
      };
      if (typeof idx === 'number') DB.coupons[idx] = data;
      else DB.coupons.push(data);
      saveDB();
      renderAdmin('content');
      toast('Cupón guardado.', 'success');
    }
  );
}
function deleteCoupon(idx) {
  DB.coupons.splice(idx, 1);
  saveDB();
  renderAdmin('content');
}
function addConvenio() {
  const n = $('#cv_name').value.trim();
  if (!n) return;
  DB.convenios.push(n);
  saveDB();
  renderPromos();
  renderAdmin('content');
}
function deleteConvenio(i) {
  DB.convenios.splice(i, 1);
  saveDB();
  renderPromos();
  renderAdmin('content');
}
function addGallery() {
  const raw = $('#gl_url').value.trim();
  const u = safeUrl(raw);
  if (!u) {
    if (raw) toast('URL de imagen no válida.', 'warn');
    return;
  }
  if (window.DATA_BACKEND === 'supabase') {
    if (!window.dataSupabase?.addGalleryItem) {
      toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
      return;
    }
    const marker = '/storage/v1/object/public/clinic-gallery/';
    const idx = raw.indexOf(marker);
    const storagePath = idx !== -1 ? decodeURIComponent(raw.slice(idx + marker.length).split(/[?#]/)[0]) : '';
    if (!storagePath) {
      toast('Primero sube la imagen con el botón "Subir" para guardarla en el servidor.', 'warn');
      return;
    }
    window.dataSupabase
      .addGalleryItem({ storagePath, altText: 'Galería' })
      .then(() => {
        DB.gallery.push(u);
        saveDB();
        renderGallery();
        renderAdmin('content');
        toast('Imagen agregada a la galería.', 'success');
      })
      .catch((error) => {
        console.error('No se pudo guardar la imagen de galería:', error);
        toast('No se pudo agregar la imagen: ' + (error?.message || 'inténtalo de nuevo.'), 'error');
      });
    return;
  }
  DB.gallery.push(u);
  saveDB();
  renderGallery();
  renderAdmin('content');
}
function deleteGallery(i) {
  const url = DB.gallery[i];
  if (window.DATA_BACKEND === 'supabase') {
    if (!window.dataSupabase?.deleteGalleryItem) {
      toast('No se pudo inicializar la conexión segura. Recarga la página.', 'error');
      return;
    }
    const marker = '/storage/v1/object/public/clinic-gallery/';
    const idx = String(url || '').indexOf(marker);
    const storagePath =
      idx !== -1
        ? decodeURIComponent(
            String(url)
              .slice(idx + marker.length)
              .split(/[?#]/)[0]
          )
        : '';
    if (!storagePath) {
      toast('No se pudo identificar la imagen en el servidor.', 'error');
      return;
    }
    window.dataSupabase
      .deleteGalleryItem(storagePath)
      .then(() => {
        DB.gallery.splice(i, 1);
        saveDB();
        renderGallery();
        renderAdmin('content');
        toast('Imagen eliminada de la galería.', 'info');
      })
      .catch((error) => {
        console.error('No se pudo eliminar la imagen de galería:', error);
        toast('No se pudo eliminar la imagen: ' + (error?.message || 'inténtalo de nuevo.'), 'error');
      });
    return;
  }
  DB.gallery.splice(i, 1);
  saveDB();
  renderGallery();
  renderAdmin('content');
}
/* --- Respaldo --- */
function exportUserSafe(user) {
  if (!user || typeof user !== 'object') return user;
  const safe = { ...user };
  delete safe.pass;
  delete safe.passwordHash;
  delete safe.passwordSalt;
  delete safe.passwordIterations;
  return safe;
}
function exportJSON() {
  const exportable = { ...DB, users: (DB.users || []).map(exportUserSafe) };
  download('respaldo-colmenares.json', JSON.stringify(exportable, null, 2));
  log('Respaldo exportado');
  toast('Respaldo descargado (sin contraseñas ni hashes).', 'success');
}
function toCSV(rows) {
  return rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
}
function exportCSV(kind) {
  let rows = [],
    name = kind + '.csv';
  if (kind === 'citas')
    rows = [
      ['Paciente', 'Teléfono', 'Servicio', 'Doctor', 'Fecha', 'Hora', 'Estado'],
      ...DB.appointments.map((a) => [a.name, a.phone, a.service, a.doctor, a.date, a.time, a.status]),
    ];
  if (kind === 'pacientes')
    rows = [
      ['Nombre', 'Correo', 'Teléfono', 'Nacimiento', 'Ciudad', 'Desde'],
      ...DB.users
        .filter((u) => u.role === 'paciente')
        .map((u) => [
          u.name,
          u.email,
          u.phone,
          u.birth,
          u.profile.city,
          new Date(u.createdAt).toLocaleDateString('es-MX'),
        ]),
    ];
  if (kind === 'pagos')
    rows = [
      ['Paciente', 'Concepto', 'Monto', 'Método', 'Fecha'],
      ...DB.payments.map((p) => [p.patient, p.concept, p.amount, p.method, p.date]),
    ];
  if (kind === 'inventario')
    rows = [['Material', 'Stock', 'Mínimo', 'Unidad'], ...DB.inventory.map((i) => [i.name, i.stock, i.min, i.unit])];
  if (kind === 'comentarios')
    rows = [
      ['Tipo', 'Usuario', 'Contenido', 'Calificación', 'Estado', 'Fecha'],
      ...DB.reviews.map((r) => [
        'Reseña',
        r.name,
        r.text,
        r.stars,
        r.status,
        new Date(r.ts).toLocaleDateString('es-MX'),
      ]),
      ...DB.comments.map((c) => [
        'Comentario',
        c.name,
        c.text,
        '',
        c.status,
        new Date(c.ts).toLocaleDateString('es-MX'),
      ]),
    ];
  if (kind === 'publicaciones')
    rows = [
      ['Autor', 'Tipo', 'Contenido', 'Privacidad', 'Estado', 'Fecha'],
      ...DB.posts.map((p) => [
        p.name,
        p.clinic ? 'Consultorio' : 'Paciente',
        p.text,
        p.privacy,
        p.status,
        new Date(p.ts).toLocaleDateString('es-MX'),
      ]),
    ];
  if (kind === 'bitacora')
    rows = [
      ['Fecha', 'Usuario', 'Acción'],
      ...DB.logs.map((l) => [new Date(l.ts).toLocaleString('es-MX'), l.user, l.action]),
    ];
  download(name, '\uFEFF' + toCSV(rows), 'text/csv;charset=utf-8');
  toast('CSV exportado.', 'success');
}
function exportJSONSection(kind) {
  const map = {
    citas: DB.appointments,
    pacientes: DB.users.filter((u) => u.role === 'paciente').map(exportUserSafe),
    comentarios: { resenas: DB.reviews, comentarios: DB.comments },
    publicaciones: DB.posts,
    pagos: DB.payments,
    inventario: DB.inventory,
  };
  download(kind + '-colmenares.json', JSON.stringify(map[kind] || DB, null, 2));
  toast('JSON exportado.', 'success');
}
function exportPatientsCSV() {
  exportCSV('pacientes');
}
$('#importInput').addEventListener('change', (e) => {
  const f = e.target.files[0];
  if (!f) return;
  if (window.DATA_BACKEND === 'supabase') {
    toast(
      'La importación de respaldos locales no aplica en modo Supabase. Los datos se cargan desde la base de datos remota.',
      'warn'
    );
    e.target.value = '';
    return;
  }
  if (f.size > 25 * 1024 * 1024) {
    toast('El archivo de respaldo es demasiado grande (máx. 25 MB).', 'error');
    e.target.value = '';
    return;
  }
  const r = new FileReader();
  r.onload = () => {
    try {
      const data = JSON.parse(r.result);
      if (!validateDatabaseShape(data)) throw new Error('Estructura incompleta');
      const version = Number(data.schemaVersion || 1);
      if (version < 1 || version > SCHEMA_VERSION) throw new Error('Versión no compatible');
      const backup = localStorage.getItem(DB_KEY);
      if (backup) localStorage.setItem(`${DB_KEY}_pre_importa_${Date.now()}`, backup);
      DB = migrateDatabase(data);
      ensureDBDefaults();
      saveDB();
      location.reload();
    } catch (err) {
      toast('Archivo de respaldo no válido o con una versión incompatible.', 'error');
    }
  };
  r.onerror = () => toast('No se pudo leer el archivo de respaldo.', 'error');
  r.readAsText(f);
  e.target.value = '';
});
function factoryReset() {
  if (window.DATA_BACKEND === 'supabase') {
    toast(
      'En modo Supabase la configuración y los datos viven en el servidor. Para restablecerlos usa el panel de Supabase o la sección de respaldo del administrador.',
      'warn'
    );
    return;
  }
  confirmAction(
    'Restaurar fábrica',
    DEMO_MODE
      ? 'Se borrarán TODOS los datos y se restaurarán los valores de demostración.'
      : 'Se borrarán TODOS los datos y el sitio volverá a la configuración inicial.',
    () => {
      localStorage.removeItem(DB_KEY);
      localStorage.removeItem('cds_session');
      sessionStorage.removeItem('cds_session');
      location.reload();
    }
  );
}
/* --- Configuración general --- */
function renderSettings(c) {
  const s = DB.settings;
  const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  c.innerHTML = `<div class="grid-2" style="align-items:start;">
    <fieldset class="cfg"><legend>General</legend>
      <div class="field"><label>Nombre del sitio</label><input class="input" id="gs_name" value="${esc(s.name)}"></div>
      <div class="field"><label>Zona horaria</label><select class="select" id="gs_tz">${['America/Mexico_City', 'America/Monterrey', 'America/Cancun', 'America/Chihuahua', 'America/Tijuana'].map((z) => `<option ${s.timezone === z ? 'selected' : ''}>${z}</option>`).join('')}</select></div>
      <div class="switch-row"><span>Registro de nuevos usuarios</span><label class="switch"><input type="checkbox" id="gs_reg" ${s.registrationOpen ? 'checked' : ''}><span class="sl"></span></label></div>
      <div class="switch-row"><span>Moderación obligatoria de comentarios</span><label class="switch"><input type="checkbox" id="gs_mod" ${s.moderationRequired ? 'checked' : ''}><span class="sl"></span></label></div>
      <div class="switch-row"><span>Modo mantenimiento</span><label class="switch"><input type="checkbox" id="gs_maint" ${s.maintenance ? 'checked' : ''}><span class="sl"></span></label></div>
      <button class="btn btn-primary btn-sm" onclick="saveGenSettings()"><i class="fa-solid fa-floppy-disk"></i> Guardar</button>
    </fieldset>
    <fieldset class="cfg"><legend>Seguridad</legend>
      <div class="form-row">
        <div class="field"><label>Intentos antes de bloqueo</label><input class="input" type="number" id="gs_attempts" value="${s.security.maxAttempts}"></div>
        <div class="field"><label>Bloqueo (minutos)</label><input class="input" type="number" id="gs_lock" value="${s.security.lockMinutes}"></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Inactividad (minutos)</label><input class="input" type="number" id="gs_inact" value="${s.security.inactivity}"></div>
        <div class="field"><label>Duración máxima de sesión (horas)</label><input class="input" type="number" id="gs_session" value="${s.security.sessionHours || 12}" min="1" max="168"></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Verificación en dos pasos (admin)</label><select class="select" id="gs_2fa"><option value="1" ${s.security.twoFactor ? 'selected' : ''}>Activada</option><option value="0" ${!s.security.twoFactor ? 'selected' : ''}>Desactivada</option></select></div>
      </div>
      <button class="btn btn-primary btn-sm" onclick="saveSecuritySettings()"><i class="fa-solid fa-floppy-disk"></i> Guardar seguridad</button>
    </fieldset>
    <fieldset class="cfg"><legend>Horarios laborales</legend>
      ${days.map((d, i) => `<div class="form-row" style="align-items:end;"><div class="field"><label>${d} — apertura</label><input class="input" type="time" id="wh_${i}_o" value="${s.workHours[i] ? s.workHours[i][0] : ''}"></div><div class="field"><label>${d} — cierre</label><input class="input" type="time" id="wh_${i}_c" value="${s.workHours[i] ? s.workHours[i][1] : ''}"></div></div>`).join('')}
      <div class="form-row">
        <div class="field"><label>Duración de bloques (min)</label><input class="input" type="number" id="gs_block" value="${s.blockMinutes}" min="15" max="180"></div>
        <div class="field"><label>Máximo de citas por hora (por doctor)</label><input class="input" type="number" id="gs_maxPerHour" value="${s.maxPerHour || 1}" min="1" max="10"></div>
      </div>
      <div class="field"><label>Días no laborables / vacaciones (AAAA-MM-DD, separados por coma)</label><input class="input" id="gs_holidays" value="${esc(s.holidays.join(', '))}" placeholder="2026-12-25, 2027-01-01"></div>
      <div class="field"><label>Servicios disponibles para agendar en línea</label>
        <div style="display:flex; flex-direction:column; gap:6px; max-height:190px; overflow:auto; border:1px solid var(--border); border-radius:10px; padding:10px;">
          ${DB.services.map((sv) => `<label class="check"><input type="checkbox" data-bookable="${sv.id}" ${sv.bookable !== false ? 'checked' : ''}> <span>${esc(sv.name)} (${Number(sv.price) > 0 ? money(sv.price) : 'Precio por confirmar'})</span></label>`).join('')}
        </div>
      </div>
      <button class="btn btn-primary btn-sm" onclick="saveHoursSettings()"><i class="fa-solid fa-floppy-disk"></i> Guardar horarios y servicios</button>
    </fieldset>
    <fieldset class="cfg"><legend>Cambiar mi contraseña</legend>
      <form id="changeAdminPassForm" onsubmit="event.preventDefault(); changeAdminPass()">
        <div class="field"><label>Nueva contraseña</label><input class="input" type="password" autocomplete="new-password" id="gs_newpass"></div>
        <button class="btn btn-primary btn-sm" type="submit"><i class="fa-solid fa-key"></i> Cambiar contraseña</button>
      </form>
    </fieldset></div>`;
}
function saveGenSettings() {
  const s = DB.settings;
  s.name = $('#gs_name').value.trim() || s.name;
  s.timezone = $('#gs_tz')?.value || 'America/Mexico_City';
  s.registrationOpen = $('#gs_reg').checked;
  s.moderationRequired = $('#gs_mod').checked;
  s.maintenance = $('#gs_maint').checked;
  saveDB();
  applySettings();
  if (currentUser?.role === 'admin') {
    showView('admin');
    renderAdmin('settings');
  } else {
    showView('public');
  }
  persistSiteSettings('Configuración guardada.');
}
function saveSecuritySettings() {
  const s = DB.settings.security;
  s.maxAttempts = Math.max(1, +$('#gs_attempts').value || 5);
  s.lockMinutes = Math.max(1, +$('#gs_lock').value || 5);
  s.inactivity = Math.max(1, +$('#gs_inact').value || 30);
  s.sessionHours = Math.max(1, +$('#gs_session')?.value || 12);
  s.twoFactor = $('#gs_2fa').value === '1';
  saveDB();
  toast('Seguridad actualizada.', 'success');
}
function saveHoursSettings() {
  const s = DB.settings;
  for (let i = 0; i < 7; i++) {
    const o = $('#wh_' + i + '_o').value,
      cl = $('#wh_' + i + '_c').value;
    if (o && cl && cl <= o) {
      toast('La hora de cierre debe ser posterior a la apertura.', 'error');
      return;
    }
    s.workHours[i] = o && cl ? [o, cl] : null;
  }
  s.blockMinutes = Math.max(15, +$('#gs_block').value || 60);
  s.maxPerHour = Math.max(1, +$('#gs_maxPerHour')?.value || 1);
  s.holidays = $('#gs_holidays')
    .value.split(',')
    .map((x) => x.trim())
    .filter(Boolean);
  $$('[data-bookable]').forEach((cb) => {
    const sv = DB.services.find((x) => x.id === cb.dataset.bookable);
    if (sv) sv.bookable = cb.checked;
  });
  saveDB();
  renderServices();
  persistSiteSettings('Horarios, capacidad y servicios actualizados.');
}
async function changeAdminPass() {
  if (!passwordCryptoAvailable()) {
    toast('El cambio de contraseña requiere HTTPS o localhost.', 'error');
    return;
  }
  const np = $('#gs_newpass').value;
  if (pwStrength(np) < 3) {
    toast('La contraseña debe ser más fuerte.', 'error');
    return;
  }
  await setUserPassword(currentUser, np);
  saveDB();
  $('#gs_newpass').value = '';
  toast('Contraseña actualizada.', 'success');
}

/* ---------- PWA (manifest y service worker reales) ---------- */
(function initPWA() {
  if (DB.settings.modules && DB.settings.modules.pwa === false) return;
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((error) => {
      console.error('No se pudo registrar el service worker:', error);
    });
  });
})();

/* ---------- Inicialización ---------- */
(async function initializeApp() {
  if (window.DATA_BACKEND === 'supabase') {
    DB = seedProductionDB();
    ensureDBDefaults();
    clearSession();
    currentUser = null;
    try {
      const publicData = await window.dataSupabase.loadPublicSiteData();
      if (publicData.site) {
        const remote = publicData.site;
        const settings = DB.settings;
        const remoteHero = remote.hero || {};
        const remoteLegal = remote.legal || {};
        const remotePublicData = remote.publicData || {};
        const remoteTheme = remote.theme || {};
        Object.assign(settings, {
          name: remote.name || settings.name,
          logo: remote.logo || '',
          favicon: remote.favicon || '',
          phone: remote.phone || '',
          whatsapp: remote.whatsapp || '',
          email: remote.email || '',
          address: remote.address || '',
          mapUrl: remote.mapUrl || '',
          footerAbout: remote.footerAbout || '',
          hoursText: remote.hoursText || settings.hoursText,
          hero: {
            ...settings.hero,
            ...(remoteHero.title ? { title: remoteHero.title } : {}),
            ...(remoteHero.subtitle ? { subtitle: remoteHero.subtitle } : {}),
            img: remoteHero.img || '',
            ...(remoteHero.btn1 ? { btn1: remoteHero.btn1 } : {}),
            ...(remoteHero.btn2 ? { btn2: remoteHero.btn2 } : {}),
          },
          sections: { ...settings.sections, ...remote.sections },
          sectionTexts: { ...settings.sectionTexts, ...remote.sectionTexts },
          counters: Array.isArray(remote.counters) ? remote.counters : settings.counters,
          social: { ...settings.social, ...remote.social },
          seo: { ...settings.seo, ...remote.seo },
          legal: {
            privacy: remoteLegal.privacy ?? settings.legal.privacy,
            terms: remoteLegal.terms ?? settings.legal.terms,
            reviewed: remoteLegal.reviewed === true,
          },
        });
        Object.assign(settings, {
          about: remotePublicData.about ?? settings.about,
          aboutImg: remote.aboutImg || settings.aboutImg,
          heroCards: Array.isArray(remotePublicData.heroCards) ? remotePublicData.heroCards : settings.heroCards,
          whyItems: Array.isArray(remotePublicData.whyItems) ? remotePublicData.whyItems : settings.whyItems,
        });
        if (remoteTheme.colors) settings.colors = { ...settings.colors, ...remoteTheme.colors };
        if (remoteTheme.fonts) settings.fonts = { ...settings.fonts, ...remoteTheme.fonts };
        if (remoteTheme.radius !== null && remoteTheme.radius !== undefined) settings.radius = remoteTheme.radius;
        if (remoteTheme.container !== null && remoteTheme.container !== undefined)
          settings.container = remoteTheme.container;
      }
      DB.services = Array.isArray(publicData.services) ? publicData.services : [];
      DB.blog = Array.isArray(publicData.blog) ? publicData.blog : [];
      if (Array.isArray(publicData.doctors)) DB.doctors = publicData.doctors;
      if (publicData.clinicHours && typeof publicData.clinicHours === 'object') {
        const hours = {};
        let anyOpen = false;
        for (let d = 0; d < 7; d++) {
          hours[d] = Array.isArray(publicData.clinicHours[d]) ? publicData.clinicHours[d] : null;
          if (hours[d]) anyOpen = true;
        }
        if (!anyOpen) {
          for (let d = 1; d <= 5; d++) hours[d] = ['09:00', '19:00'];
          hours[6] = ['09:00', '14:00'];
        }
        DB.settings.workHours = hours;
      }
      if (!Array.isArray(publicData.gallery)) {
        try {
          const items = await window.dataSupabase?.listGalleryItems?.();
          if (Array.isArray(items) && items.length) DB.gallery = items.map((it) => it.url).filter(Boolean);
        } catch (galleryError) {
          console.warn('No se pudo cargar la galería de Supabase:', galleryError);
        }
      }
      if (!DB.settings.modules) DB.settings.modules = {};
      DB.settings.modules.waitlist = true;
      ensureDBDefaults();
    } catch (error) {
      console.error('No se pudo cargar el contenido público de Supabase:', error);
      toast('No se pudo conectar con Supabase. Revisa la URL, la clave y las políticas de lectura.', 'error');
    }
    try {
      const restored = await window.dataSupabase?.getCurrentUser?.();
      if (restored && !restored.suspended) {
        setSession(restored, true);
        currentUser = restored;
        loadSupabaseNotifications();
      } else {
        clearSession();
        currentUser = null;
      }
      const hash = String(location.hash || '');
      const isRecoveryHash = /(?:^|[#&])type=recovery(?:&|$)/.test(hash);
      if (isRecoveryHash && restored) {
        pendingPasswordRecovery = true;
        try {
          history.replaceState(null, '', location.pathname + location.search);
        } catch (e) {}
      }
    } catch (error) {
      console.error('No se pudo restaurar la sesión de Supabase:', error);
      clearSession();
      currentUser = null;
    }
  }
  applySettings();
  renderServices();
  renderDoctors();
  renderTestimonials();
  renderPromos();
  renderBlog();
  renderFaqs();
  renderGallery();
  renderCotizador();
  updateNav();
  renderNotifs();
  checkReminders();
  if (window.DATA_BACKEND === 'supabase') {
    if (currentUser?.role === 'paciente') {
      await loadSupabasePatientAppointments();
    }
    if (pendingPasswordRecovery) {
      pendingPasswordRecovery = false;
      openModal('forgotModal');
      $('#forgotResetForm').style.display = 'block';
      const resetEmail = currentUser?.email || '';
      if (resetEmail) {
        $('#forgotEmail').value = resetEmail;
        $('#forgotUsername').value = resetEmail;
      }
      toast('Escribe tu nueva contraseña para completar la recuperación.', 'info');
    } else if (currentUser) {
      if (currentUser.role === 'paciente') {
        showView('patient');
        renderPatient();
        checkPendingSurvey();
      } else openPanel();
    } else showView('public');
  } else if (!DB.users.some((user) => user.role === 'admin')) {
    clearSession();
    currentUser = null;
    showView('setup');
  } else if (currentUser) {
    if (currentUser.role === 'paciente') {
      showView('patient');
      renderPatient();
      checkPendingSurvey();
    } else openPanel();
  } else showView('public');
})();

window.addEventListener('load', () => {
  document.querySelectorAll('a[target="_blank"]').forEach((link) => {
    const rel = new Set((link.getAttribute('rel') || '').split(/\s+/).filter(Boolean));
    rel.add('noopener');
    rel.add('noreferrer');
    link.setAttribute('rel', [...rel].join(' '));
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && !session) {
      currentUser = null;
      showView('public');
      updateNav();
    }
  });
});
