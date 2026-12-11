'use strict';

/* ---------- Base de datos (localStorage) ---------- */
const DB_KEY = 'cds_db_v1';
const DEFAULT_COVERS = [
  'https://images.unsplash.com/photo-1629909615184-74f495363b67?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1600&q=80'
];
const DEFAULT_AVATARS = [
  'https://i.pravatar.cc/150?img=12', 'https://i.pravatar.cc/150?img=32', 'https://i.pravatar.cc/150?img=45',
  'https://i.pravatar.cc/150?img=56', 'https://i.pravatar.cc/150?img=68', 'https://i.pravatar.cc/150?img=5'
];
function mkProfile() { return { lastName: '', nickname: '', gender: '', city: '', colony: '', job: '', language: 'Español', bio: '', interests: '' }; }
function mkMedical() { return { allergies: '', meds: '', diseases: '', pregnant: 'no', reason: '', notes: '' }; }
function mkEmergency() { return { name: '', relation: '', phone: '' }; }
function mkPrivacy() { return { bio: 'publica', city: 'publica', job: 'publica', interests: 'publica', birth: 'privada', phone: 'privada', email: 'privada', gender: 'privada' }; }
function mkUser(o) {
  return Object.assign({
    id: uid(), name: '', email: '', pass: '', role: 'paciente', phone: '', birth: '',
    avatar: '', cover: DEFAULT_COVERS[0], bio: '', createdAt: Date.now(),
    profile: mkProfile(), medical: mkMedical(), emergency: mkEmergency(), privacy: mkPrivacy(),
    prefs: { wa: true, email: true, promo: true, public: true },
    referralCode: '', referrals: [], coupons: [], suspended: false, failed: 0, lockedUntil: 0, lastLogin: 0
  }, o);
}
function seedDB() {
  const admin = mkUser({ id: 'u_admin', name: 'Dra. Mariana Colmenares', email: 'admin@colmenares.com', pass: 'Admin123!', role: 'admin', phone: '3531120025', birth: '1988-05-14', avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=200&q=80', referralCode: 'ADMIN1', profile: { ...mkProfile(), city: 'Pajacuarán', job: 'Directora clínica', bio: 'Directora de Colmenares Dental Studio.' } });
  const mod = mkUser({ id: 'u_mod', name: 'Carlos Mendoza', email: 'moderador@colmenares.com', pass: 'Mod123!', role: 'moderador', phone: '3531120025', birth: '1992-03-02', avatar: 'https://i.pravatar.cc/150?img=12', referralCode: 'MODERA1', profile: { ...mkProfile(), city: 'Pajacuarán', job: 'Coordinador de pacientes' } });
  const pac = mkUser({ id: 'u_pac', name: 'Ana María Torres', email: 'paciente@demo.com', pass: 'Demo123!', role: 'paciente', phone: '3535550147', birth: '1995-07-21', avatar: 'https://i.pravatar.cc/150?img=47', referralCode: 'ANA2024', createdAt: Date.now() - 400 * 864e5,
    profile: { ...mkProfile(), lastName: 'Torres Vega', nickname: 'Anita', gender: 'Femenino', city: 'Pajacuarán', colony: 'Centro', job: 'Maestra', bio: '¡Hola! Cuidando mi sonrisa en Colmenares Dental Studio. 😁', interests: 'Lectura, cocina, senderismo' },
    medical: { ...mkMedical(), allergies: 'Penicilina', reason: 'Limpieza de rutina' },
    emergency: { name: 'Luis Torres', relation: 'Padre', phone: '3535550199' },
    coupons: [{ code: 'BIENVENIDA10', pct: 10, expires: dISO(60), used: false }] });
  const pac2 = mkUser({ id: 'u_pac2', name: 'Roberto Salinas', email: 'roberto@mail.com', pass: 'Demo123!', role: 'paciente', phone: '3535550111', birth: '1980-01-30', avatar: 'https://i.pravatar.cc/150?img=13', referralCode: 'ROBERTO1', profile: { ...mkProfile(), city: 'Pajacuarán', job: 'Comerciante', bio: 'Paciente frecuente del consultorio.' } });
  const pac3 = mkUser({ id: 'u_pac3', name: 'Fernanda López', email: 'fer@mail.com', pass: 'Demo123!', role: 'paciente', phone: '3535550122', birth: '2001-11-05', avatar: 'https://i.pravatar.cc/150?img=44', referralCode: 'FER2024', profile: { ...mkProfile(), city: '2 de Abril', job: 'Estudiante', bio: 'En tratamiento de ortodoncia.' } });
  const services = [
    { id: 's1', name: 'Limpieza dental', desc: 'Profilaxis completa con ultrasonido, pulido y aplicación de flúor para prevenir caries y sarro.', icon: 'fa-sparkles', price: 600, duration: 45, postCare: 'Evita alimentos muy fríos o calientes durante 24 h. Cepilla suavemente y usa enjuague sin alcohol.' },
    { id: 's2', name: 'Blanqueamiento', desc: 'Blanqueamiento dental profesional que aclara hasta 8 tonos en una sola sesión, sin dañar el esmalte.', icon: 'fa-sun', price: 2500, duration: 60, postCare: 'Evita café, vino tinto y tabaco por 48 h. Puede haber sensibilidad temporal.' },
    { id: 's3', name: 'Ortodoncia', desc: 'Brackets metálicos y estéticos, alineadores y ortodoncia interceptiva para niños y adultos.', icon: 'fa-face-smile', price: 1200, duration: 45, postCare: 'Usa cera ortodóncica si hay roce. Cepilla con cuidado alrededor de los brackets después de cada comida.' },
    { id: 's4', name: 'Resinas y caries', desc: 'Restauraciones estéticas con resina del color del diente para caries pequeñas y medianas.', icon: 'fa-shield-heart', price: 900, duration: 40, postCare: 'Evita morder alimentos duros con el diente restaurado durante 24 h.' },
    { id: 's5', name: 'Endodoncia', desc: 'Tratamiento de conducto con microscopio y anestesia computarizada: salva tu diente sin dolor.', icon: 'fa-stethoscope', price: 2800, duration: 60, postCare: 'Toma el analgésico indicado si hay molestia. Evita masticar por ese lado el primer día.' },
    { id: 's6', name: 'Extracciones', desc: 'Extracción de dientes y muelas del juicio con técnica atraumática y mínima molestia.', icon: 'fa-tooth', price: 700, duration: 30, postCare: 'No escupas ni uses popote por 24 h. Aplica hielo 15 min sí / 15 min no. Come alimentos suaves.' },
    { id: 's7', name: 'Implantes', desc: 'Implantes dentales de titanio con corona de zirconio: recupera función y estética de forma permanente.', icon: 'fa-anchor', price: 12000, duration: 90, postCare: 'Mantén la zona limpia con enjuagues suaves. Evita fumar durante la cicatrización.' },
    { id: 's8', name: 'Odontopediatría', desc: 'Atención dental para niños: prevención, flúor, selladores y tratamientos adaptados a su edad.', icon: 'fa-baby', price: 500, duration: 40, postCare: 'Supervisa el cepillado de tu hijo. Agenda revisiones cada 6 meses.' },
    { id: 's9', name: 'Urgencias', desc: 'Atención el mismo día para dolor intenso, fracturas, inflamación y traumatismos dentales.', icon: 'fa-kit-medical', price: 400, duration: 30, postCare: 'Sigue las indicaciones del doctor y acude a tu cita de seguimiento.' }
  ];
  const doctors = [
    { id: 'd1', name: 'Dra. Mariana Colmenares', spec: 'Odontología general · Directora', img: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=600&q=80', hours: 'Lun a Vie 9–19 · Sáb 9–14' },
    { id: 'd2', name: 'Dr. Jorge Ramírez', spec: 'Ortodoncia e implantología', img: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=600&q=80', hours: 'Lun a Vie 10–19 · Sáb 9–13' },
    { id: 'd3', name: 'Dra. Lucía Fernández', spec: 'Odontopediatría', img: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=600&q=80', hours: 'Lun a Vie 9–17 · Sáb 9–14' }
  ];
  const reviews = [
    { id: 'r1', userId: 'u_pac', name: 'Ana María Torres', avatar: 'https://i.pravatar.cc/150?img=47', stars: 5, text: 'Excelente atención desde la primera visita. La doctora explica todo con paciencia y el tratamiento de blanqueamiento quedó increíble. ¡Recomendadísimo!', status: 'aprobada', ts: Date.now() - 5 * 864e5, featured: true },
    { id: 'r2', userId: 'u_pac2', name: 'Roberto Salinas', avatar: 'https://i.pravatar.cc/150?img=13', stars: 5, text: 'Llevo años viniendo a Colmenares y nunca me han quedado mal. Precios justos y cero dolor en la endodoncia. El equipo es de primera.', status: 'aprobada', ts: Date.now() - 12 * 864e5, featured: true },
    { id: 'r3', userId: 'u_pac3', name: 'Fernanda López', avatar: 'https://i.pravatar.cc/150?img=44', stars: 4, text: 'Mi ortodoncia va muy bien, el doctor Jorge es muy atento y siempre me explica el avance. El consultorio está muy limpio y moderno.', status: 'aprobada', ts: Date.now() - 20 * 864e5, featured: false },
    { id: 'r4', userId: 'u_pac', name: 'Ana María Torres', avatar: 'https://i.pravatar.cc/150?img=47', stars: 5, text: 'La limpieza es muy completa y el personal muy amable. Agendar por WhatsApp fue rapidísimo.', status: 'pendiente', ts: Date.now() - 1 * 864e5, featured: false }
  ];
  const posts = [
    { id: 'p1', userId: 'clinic', name: 'Colmenares Dental Studio', avatar: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=200&q=80', text: '🦷 ¡Promoción de la semana! Limpieza dental + revisión completa por solo $499. Agenda tu cita por WhatsApp o en esta página. ¡Te esperamos!', img: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=900&q=80', privacy: 'publica', status: 'aprobada', likes: ['u_pac', 'u_pac2'], ts: Date.now() - 2 * 864e5, clinic: true },
    { id: 'p2', userId: 'u_pac', name: 'Ana María Torres', avatar: 'https://i.pravatar.cc/150?img=47', text: 'Hoy fue mi limpieza y quedé encantada 😁 Gracias a todo el equipo de Colmenares por el trato tan amable.', img: '', privacy: 'publica', status: 'aprobada', likes: ['u_pac2'], ts: Date.now() - 1 * 864e5, clinic: false }
  ];
  const appointments = [
    { id: 'a1', userId: 'u_pac', name: 'Ana María Torres', phone: '3535550147', email: 'paciente@demo.com', serviceId: 's1', service: 'Limpieza dental', doctorId: 'd1', doctor: 'Dra. Mariana Colmenares', date: dISO(1), time: '10:00', status: 'confirmada', notes: 'Limpieza de rutina', coupon: '', createdAt: Date.now() - 3 * 864e5 },
    { id: 'a2', userId: 'u_pac', name: 'Ana María Torres', phone: '3535550147', email: 'paciente@demo.com', serviceId: 's2', service: 'Blanqueamiento', doctorId: 'd1', doctor: 'Dra. Mariana Colmenares', date: dISO(-6), time: '11:00', status: 'completada', notes: '', coupon: 'SONRISA10', createdAt: Date.now() - 10 * 864e5 },
    { id: 'a3', userId: 'u_pac2', name: 'Roberto Salinas', phone: '3535550111', email: 'roberto@mail.com', serviceId: 's5', service: 'Endodoncia', doctorId: 'd1', doctor: 'Dra. Mariana Colmenares', date: dISO(0), time: '12:00', status: 'pendiente', notes: 'Dolor en muela 36', coupon: '', createdAt: Date.now() - 1 * 864e5 },
    { id: 'a4', userId: 'u_pac3', name: 'Fernanda López', phone: '3535550122', email: 'fer@mail.com', serviceId: 's3', service: 'Ortodoncia', doctorId: 'd2', doctor: 'Dr. Jorge Ramírez', date: dISO(2), time: '16:00', status: 'confirmada', notes: 'Ajuste mensual', coupon: '', createdAt: Date.now() - 2 * 864e5 }
  ];
  const blog = [
    { id: 'b1', title: 'Cómo cepillarte correctamente (y los errores que debes evitar)', cat: 'Higiene', img: 'https://images.unsplash.com/photo-1606265752439-1f18756aa5fc?auto=format&fit=crop&w=800&q=80', date: dISO(-3), scheduled: dISO(-3), body: '<p>Cepillarse parece sencillo, pero la técnica marca la diferencia. Usa un cepillo de cerdas suaves, inclínalo 45° hacia la encía y haz movimientos circulares cortos durante 2 minutos.</p><p><b>Errores comunes:</b> cepillar con demasiada fuerza, usar pasta en exceso, no limpiar la lengua y olvidar el hilo dental. Cambia tu cepillo cada 3 meses o cuando las cerdas se vean dobladas.</p><p>Recuerda: la constancia de 2 veces al día es más importante que la perfección ocasional.</p>' },
    { id: 'b2', title: '¿Cada cuánto debes cambiar tu cepillo dental?', cat: 'Prevención', img: 'https://images.unsplash.com/photo-1571772996211-2f02c9727629?auto=format&fit=crop&w=800&q=80', date: dISO(-10), scheduled: dISO(-10), body: '<p>Los dentistas recomendamos cambiar el cepillo cada 3 meses. Con el uso, las cerdas se deforman y pierden eficacia para remover la placa bacteriana.</p><p>También cámbialo después de una enfermedad, si las cerdas están dobladas o si notas que sangran tus encías con más frecuencia.</p>' },
    { id: 'b3', title: 'Mitos del blanqueamiento dental que debes conocer', cat: 'Estética', img: 'https://images.unsplash.com/photo-1541823709867-1b206113eafd?auto=format&fit=crop&w=800&q=80', date: dISO(-18), scheduled: dISO(-18), body: '<p><b>Mito 1:</b> "El blanqueamiento daña el esmalte". Falso: aplicado por un profesional, es seguro.</p><p><b>Mito 2:</b> "Los remedios caseros funcionan igual". El carbón activado y el bicarbonato pueden rayar el esmalte.</p><p><b>Mito 3:</b> "El resultado es para siempre". Con el tiempo y los hábitos (café, tabaco) el color puede oscurecerse; se recomienda mantenimiento anual.</p>' }
  ];
  const faqs = [
    { id: 'f1', q: '¿Cuánto cuesta una limpieza dental?', a: 'Nuestra limpieza dental (profilaxis completa con flúor) tiene un costo aproximado de $600 MXN. Puedes ver precios exactos en el cotizador en línea o llamarnos al 353 112 0025.', kw: 'precio costo limpieza' },
    { id: 'f2', q: '¿La atención duele?', a: 'Trabajamos con anestesia computarizada y técnicas mínimamente invasivas. La mayoría de nuestros pacientes reporta cero dolor. Si tienes ansiedad dental, coméntanoslo y adaptamos el ritmo del tratamiento.', kw: 'dolor miedo anestesia' },
    { id: 'f3', q: '¿Cómo agendo una cita?', a: 'Puedes agendar en línea desde esta página, por WhatsApp al 353 112 0025 o visitarnos en Allende 150, 2 de Abril, Pajacuarán. Las urgencias se atienden el mismo día.', kw: 'agendar cita horario' },
    { id: 'f4', q: '¿Tienen convenios con empresas o escuelas?', a: 'Sí, tenemos convenios con escuelas y empresas de la región con descuentos especiales para empleados y alumnos. Consulta la sección de promociones o llámanos.', kw: 'convenio empresa escuela descuento' },
    { id: 'f5', q: '¿Atienden niños?', a: 'Claro, la Dra. Lucía Fernández es especialista en odontopediatría. Atendemos desde los 2 años con un enfoque lúdico y sin miedo.', kw: 'niños pediatria infantil' },
    { id: 'f6', q: '¿Qué hago si tengo una urgencia dental?', a: 'Llámanos al 353 112 0025: reservamos espacios diarios para urgencias. Si es fuera de horario, usa nuestro evaluador de urgencia en esta página para saber qué hacer.', kw: 'urgencia dolor emergencia' }
  ];
  const promos = [
    { id: 'pr1', title: 'Limpieza + revisión', desc: 'Profilaxis completa con flúor y revisión integral.', off: '$499', code: 'LIMPIEZA499', expires: dISO(20) },
    { id: 'pr2', title: 'Blanqueamiento profesional', desc: 'Aclara hasta 8 tonos en una sesión.', off: '20% OFF', code: 'SONRISA20', expires: dISO(15) },
    { id: 'pr3', title: 'Primera valoración', desc: 'Para pacientes nuevos: revisión y plan de tratamiento.', off: 'GRATIS', code: 'NUEVO2026', expires: dISO(30) }
  ];
  const convenios = ['Escuela Primaria "2 de Abril"', 'Sindicato de Trabajadores de Pajacuarán', 'Clínica de Salud Municipal', 'Taller Mecánico Hermanos Ruiz', 'Preparatoria Federal #12'];
  const coupons = [
    { code: 'SONRISA10', pct: 10, expires: dISO(90), maxUses: 100, used: 3 },
    { code: 'PRIMERA15', pct: 15, expires: dISO(60), maxUses: 50, used: 1 },
    { code: 'LIMPIEZA20', pct: 20, expires: dISO(30), maxUses: 30, used: 0 }
  ];
  const inventory = [
    { id: 'i1', name: 'Resina compuesta A2', stock: 12, min: 10, unit: 'jeringas' },
    { id: 'i2', name: 'Anestesia lidocaína 2%', stock: 8, min: 5, unit: 'cartuchos' },
    { id: 'i3', name: 'Guantes de nitrilo', stock: 200, min: 50, unit: 'piezas' },
    { id: 'i4', name: 'Flúor barniz', stock: 3, min: 5, unit: 'frascos' },
    { id: 'i5', name: 'Cemento de ionómero', stock: 2, min: 4, unit: 'frascos' },
    { id: 'i6', name: 'Puntas de ultrasonido', stock: 15, min: 6, unit: 'piezas' }
  ];
  const gallery = [
    'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1541823709867-1b206113eafd?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=600&q=80'
  ];
  const settings = {
    name: 'Colmenares Dental Studio', phone: '353 112 0025', whatsapp: '3531120025',
    address: 'Allende 150, 2 de Abril, 59180 Pajacuarán, Michoacán, México',
    email: 'contacto@colmenaresdental.mx', mapUrl: 'https://www.google.com/maps?q=Allende%20150%2C%202%20de%20Abril%2C%2059180%20Pajacuar%C3%A1n%2C%20Michoac%C3%A1n%2C%20M%C3%A9xico&output=embed',
    hoursText: 'Lunes a Viernes: 9:00 a.m. – 7:00 p.m.\nSábados: 9:00 a.m. – 2:00 p.m.\nDomingos: Cerrado',
    workHours: { 0: null, 1: ['09:00', '19:00'], 2: ['09:00', '19:00'], 3: ['09:00', '19:00'], 4: ['09:00', '19:00'], 5: ['09:00', '19:00'], 6: ['09:00', '14:00'] },
    holidays: [], blockMinutes: 60, maxPerHour: 1,
    colors: { primary: '#0F8B8D', secondary: '#0B6E70', accent: '#FF8A65', bg: '#ffffff', text: '#16323a' },
    fonts: { title: 'Poppins', body: 'Inter', size: 16 },
    hero: { title: 'Tu sonrisa merece lo mejor', subtitle: 'Atención dental integral, cálida y profesional en Pajacuarán, Michoacán. Tecnología moderna, precios justos y el cuidado que tu familia merece.', img: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=1000&q=80', btn1: 'Agendar cita', btn2: 'Llamar ahora' },
    about: 'En Colmenares Dental Studio creemos que ir al dentista no tiene por qué dar miedo. Combinamos experiencia clínica, trato humano y tecnología moderna para que cada visita sea cómoda y segura. Desde 2012 atendemos a las familias de Pajacuarán y la región con la misma dedicación: tu salud bucal, en manos expertas.',
    aboutImg: 'https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1000&q=80',
    modules: { chatbot: true, triage: true, cotizador: true, blog: true, referidos: true, waitlist: true, pwa: true, inventario: true, pagos: true, odontograma: true },
    sections: { servicios: true, nosotros: true, galeria: true, testimonios: true, promos: true, blog: true, cotizador: true, faq: true, contacto: true },
    security: { maxAttempts: 5, lockMinutes: 5, inactivity: 30, twoFactor: true },
    registrationOpen: true, maintenance: false, moderationRequired: true,
    customCss: '', radius: 16, shadows: true, animations: true, container: 1200, darkDefault: false,
    seo: { title: 'Colmenares Dental Studio | Dentista en Pajacuarán, Michoacán', desc: 'Colmenares Dental Studio: tu consultorio dental de confianza en Pajacuarán, Michoacán. Limpieza, blanqueamiento, ortodoncia, implantes y más. Agenda tu cita: 353 112 0025.', keywords: 'dentista Pajacuarán, consultorio dental Michoacán, limpieza dental, blanqueamiento, ortodoncia, implantes', og: '' },
    banner: { active: false, text: '¡Primera valoración sin costo para pacientes nuevos!', start: '', end: '', color: '#0F8B8D' },
    social: { facebook: '#', instagram: '#', tiktok: '#', youtube: '#' },
    legal: { privacy: 'AVISO DE PRIVACIDAD\n\nColmenares Dental Studio, con domicilio en Allende 150, 2 de Abril, 59180 Pajacuarán, Michoacán, México, es responsable del tratamiento de sus datos personales.\n\nLos datos que usted proporciona (nombre, teléfono, correo, información de salud bucal) se utilizan únicamente para la prestación de servicios odontológicos, agendar citas y enviar recordatorios. Su ficha dental es confidencial y solo puede ser consultada por usted, el personal médico autorizado y el personal administrativo.\n\nUsted puede ejercer sus derechos ARCO (acceso, rectificación, cancelación y oposición) escribiendo a contacto@colmenaresdental.mx o llamando al 353 112 0025.', terms: 'TÉRMINOS Y CONDICIONES\n\n1. Las citas agendadas en línea están sujetas a confirmación por el consultorio.\n2. Los precios mostrados en el cotizador son aproximados y pueden variar según el diagnóstico.\n3. Los cupones no son acumulables salvo indicación contraria.\n4. Para cancelar o reprogramar una cita, hazlo con al menos 24 horas de anticipación.\n5. La información de salud de esta plataforma es orientativa y no sustituye la consulta presencial.' },
    profile: { wall: true, posts: true, photos: true, comments: true, publicProfiles: true, maxImgKB: 500 },
    referral: { reward: '10% de descuento' }
  };
  return {
    users: [admin, mod, pac, pac2, pac3], services, doctors, reviews, posts,
    comments: [{ id: 'c1', postId: 'p1', userId: 'u_pac', name: 'Ana María Torres', avatar: 'https://i.pravatar.cc/150?img=47', text: '¡Me encanta esta promo! Ya agendé mi cita 😍', status: 'aprobada', ts: Date.now() - 1 * 864e5 }],
    appointments, blog, faqs, promos, convenios, coupons, inventory, gallery,
    messages: [{ id: 'm1', name: 'Laura G.', phone: '3535550100', text: 'Hola, ¿atienden el sábado? Necesito una limpieza para mi hijo.', read: false, archived: false, ts: Date.now() - 2 * 864e5 }],
    logs: [{ id: 'l1', user: 'Administrador', action: 'Inicio de sesión', ts: Date.now() - 864e5 }],
    notifications: [], photos: [
      { id: 'ph1', userId: 'u_pac', album: 'sonrisa', img: 'https://images.unsplash.com/photo-1541823709867-1b206113eafd?auto=format&fit=crop&w=600&q=80', desc: 'Después del blanqueamiento', privacy: 'publica', ts: Date.now() - 5 * 864e5 },
      { id: 'ph2', userId: 'u_pac', album: 'mias', img: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=600&q=80', desc: 'Mi primera visita', privacy: 'privada', ts: Date.now() - 30 * 864e5 }
    ],
    payments: [
      { id: 'pay1', userId: 'u_pac', patient: 'Ana María Torres', concept: 'Blanqueamiento', amount: 2250, method: 'Tarjeta', date: dISO(-6), ts: Date.now() - 6 * 864e5 },
      { id: 'pay2', userId: 'u_pac2', patient: 'Roberto Salinas', concept: 'Endodoncia (anticipo)', amount: 1000, method: 'Efectivo', date: dISO(-1), ts: Date.now() - 864e5 }
    ],
    records: {}, waitlist: [{ id: 'w1', userId: 'u_pac3', name: 'Fernanda López', phone: '3535550122', serviceId: 's7', service: 'Implantes', date: dISO(3), ts: Date.now() - 864e5 }],
    reports: [{ id: 'rp1', fromId: 'u_pac2', fromName: 'Roberto Salinas', targetType: 'publicacion', targetId: 'p2', reason: 'Contenido ofensivo', status: 'pendiente', ts: Date.now() - 3600e3 }],
    bannedWords: ['spam', 'casino', 'lotería', 'dinero fácil', 'viagra', 'préstamo rápido'],
    settings
  };
}
let DB;
try { DB = JSON.parse(localStorage.getItem(DB_KEY)) || seedDB(); } catch (e) { DB = seedDB(); }
function ensureDBDefaults() {
  const s = DB.settings || {};
  if (!Array.isArray(DB.beforeAfter) || !DB.beforeAfter.length) {
    DB.beforeAfter = [
      { id: 'ba1', title: 'Blanqueamiento profesional', before: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=1400&q=80', after: 'https://images.unsplash.com/photo-1541823709867-1b206113eafd?auto=format&fit=crop&w=1400&q=80' },
      { id: 'ba2', title: 'Diseño de sonrisa', before: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=1400&q=80', after: 'https://images.unsplash.com/photo-1606811971618-4486d14f3f99?auto=format&fit=crop&w=1400&q=80' },
      { id: 'ba3', title: 'Limpieza y pulido dental', before: 'https://images.unsplash.com/photo-1598256989800-fe5f95da9787?auto=format&fit=crop&w=1400&q=80', after: 'https://images.unsplash.com/photo-1541823709867-1b206113eafd?auto=format&fit=crop&w=1400&q=80' }
    ];
  }
  if (!Array.isArray(DB.chatbotRules)) {
    DB.chatbotRules = [
      { id: 'cr1', keywords: 'pago tarjeta meses transferencia efectivo', reply: 'Aceptamos efectivo, tarjeta de débito/crédito y transferencia bancaria. En ortodoncia e implantes contamos con planes de pago mensuales.', bookBtn: false },
      { id: 'cr2', keywords: 'estacionamiento llegar direccion pajacuaran', reply: 'Estamos en Allende 150, Col. 2 de Abril, Pajacuarán, Michoacán, a pocos minutos de la plaza principal.', bookBtn: false },
      { id: 'cr3', keywords: 'promocion promo descuento cupon', reply: 'Puedes usar el cupón SONRISA10 para un 10% de descuento o revisar nuestras ofertas vigentes en la sección de Promociones.', bookBtn: true }
    ];
  }
  if (s.logo === undefined) s.logo = '';
  if (s.favicon === undefined) s.favicon = '';
  if (s.footerAbout === undefined) s.footerAbout = 'Tu consultorio dental de confianza en Pajacuarán, Michoacán. Cuidamos tu sonrisa con tecnología y calidez humana.';
  if (!s.timezone) s.timezone = 'America/Mexico_City';
  if (!s.sections) s.sections = {};
  if (s.sections.porque === undefined) s.sections.porque = true;
  if (!Array.isArray(s.counters)) {
    s.counters = [
      { val: 12, label: 'Años de trayectoria' },
      { val: 2500, label: 'Pacientes felices' },
      { val: 8500, label: 'Tratamientos realizados' },
      { val: 15, label: 'Convenios activos' }
    ];
  }
  if (!Array.isArray(s.whyItems)) {
    s.whyItems = [
      { icon: 'fa-user-doctor', title: 'Equipo experto', desc: 'Doctores con especialidad y actualización constante.' },
      { icon: 'fa-hand-holding-dollar', title: 'Precios justos', desc: 'Planes de pago y convenios para que nadie se quede sin atención.' },
      { icon: 'fa-screwdriver-wrench', title: 'Tecnología moderna', desc: 'Equipo de última generación para tratamientos precisos.' },
      { icon: 'fa-kit-medical', title: 'Urgencias el mismo día', desc: '¿Dolor intenso? Te atendemos hoy mismo, sin cita previa.' }
    ];
  }
  if (!s.sectionTexts) {
    s.sectionTexts = {
      servicios: { title: 'Cuidado completo para tu sonrisa', sub: 'Tratamientos preventivos, estéticos y de rehabilitación con materiales de primera calidad.' },
      porque: { title: 'La confianza que tu familia busca', sub: '' },
      nosotros: { title: 'Un consultorio que se siente como casa', sub: '' },
      galeria: { title: 'Antes y después', sub: 'Desliza el control para ver la transformación de nuestros pacientes. Resultados reales, sonrisas reales.' },
      testimonios: { title: 'Lo que dicen nuestros pacientes', sub: 'Reseñas reales de pacientes atendidos en el consultorio.' },
      promos: { title: 'Ofertas vigentes para ti', sub: 'Aprovecha nuestros cupones y convenios con empresas y escuelas de la región.' },
      blog: { title: 'Consejos de salud dental', sub: 'Información útil para cuidar tu sonrisa todos los días.' },
      faq: { title: 'Resolvemos tus dudas', sub: '' },
      contacto: { title: 'Visítanos o escríbenos', sub: 'Estamos en el corazón de Pajacuarán. Agenda por teléfono, WhatsApp o desde esta página.' }
    };
  }
  if (!s.profile) s.profile = { wall: true, posts: true, photos: true, comments: true, publicProfiles: true, maxImgKB: 500 };
  if (!Array.isArray(s.profile.presetCovers)) s.profile.presetCovers = [...DEFAULT_COVERS];
  if (!Array.isArray(s.profile.presetAvatars)) s.profile.presetAvatars = [...DEFAULT_AVATARS];
  if (!Array.isArray(s.profile.customBadges)) s.profile.customBadges = [];
  if (!Array.isArray(s.profile.extraMedicalFields)) s.profile.extraMedicalFields = [];
  if (!s.maxPerHour || s.maxPerHour < 1) s.maxPerHour = 1;
  // Horarios estructurados por doctor (fallback automático si faltan)
  (DB.doctors || []).forEach(d => {
    if (!d.schedule) {
      if (d.id === 'd2') d.schedule = { wd: ['10:00', '19:00'], sat: ['09:00', '13:00'] };
      else if (d.id === 'd3') d.schedule = { wd: ['09:00', '17:00'], sat: ['09:00', '14:00'] };
      else d.schedule = { wd: ['09:00', '19:00'], sat: ['09:00', '14:00'] };
    }
  });
  (DB.services || []).forEach(sv => { if (sv.bookable === undefined) sv.bookable = true; });
}
ensureDBDefaults();
const escAttr = s => esc(s).replace(/\\/g, '\\\\');
function openPhotoById(id) {
  const p = DB.photos.find(x => x.id === id);
  if (p) openLightbox(p.img, p.desc || '');
}
function openGalleryByIdx(i) {
  const g = DB.gallery[i];
  if (g) openLightbox(g, `Galería del consultorio #${i + 1}`);
}
const safeHtml = html => String(html || '').replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '').replace(/\son\w+="[^"]*"/gi, '').replace(/\son\w+='[^']*'/gi, '').replace(/javascript:/gi, '');
function saveDB() { try { localStorage.setItem(DB_KEY, JSON.stringify(DB)); } catch (e) { toast('No se pudo guardar: almacenamiento lleno. Elimina fotos antiguas o exporta un respaldo.', 'error'); } }
function log(action) { DB.logs.unshift({ id: uid(), user: currentUser ? currentUser.name : 'Sistema', action, ts: Date.now() }); DB.logs = DB.logs.slice(0, 300); saveDB(); }
function notify(userId, text, icon = 'fa-bell', apptId = null) { DB.notifications.unshift({ id: uid(), userId, text, icon, apptId, ts: Date.now(), read: false }); saveDB(); renderNotifs(); }
function containsBanned(text) { const t = (text || '').toLowerCase(); return DB.bannedWords.some(w => w && t.includes(w.toLowerCase())); }
function renderSkeleton(el) {
  el.innerHTML = `<div class="stat-grid">${[1, 2, 3, 4].map(() => `<div class="skeleton" style="height:88px;"></div>`).join('')}</div><div class="skeleton" style="height:260px;"></div>`;
}
function findValidCoupon(code) {
  const c = (code || '').trim().toUpperCase();
  if (!c) return null;
  const today = dISO(0);
  const g = DB.coupons.find(x => x.code.toUpperCase() === c && (!x.expires || x.expires >= today) && (!x.maxUses || (x.used || 0) < x.maxUses));
  if (g) return { ...g, scope: 'global' };
  const p = currentUser && (currentUser.coupons || []).find(x => x.code.toUpperCase() === c && !x.used && (!x.expires || x.expires >= today));
  if (p) return { ...p, scope: 'personal' };
  const pr = (DB.promos || []).find(x => x.code && x.code.toUpperCase() === c && (!x.expires || x.expires >= today));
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
