import fs from 'node:fs';
const s = fs.readFileSync('js/app.js', 'utf8');
const words = [
  'Sesión',
  'Configuración',
  'Teléfono',
  '¿Seguro que quieres',
  '¡Cita agendada!',
  '−10%',
  '— antes',
  '“',
  '”',
  '…',
  '⚡',
];
for (const w of words) console.log(w, s.includes(w));
const bad = [...s.matchAll(/[\u0080-\u009f]/g)].length;
console.log('controles C1:', bad);
const moji = [...s.matchAll(/[ÃÂâ]/g)].length;
console.log('posible mojibake:', moji);

