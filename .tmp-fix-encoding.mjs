import fs from 'node:fs';

let s = fs.readFileSync('js/app.js', 'utf8');
if (s.charCodeAt(0) === 0xfeff) s = s.slice(1);

// Convierte una secuencia "ÃX" / "ÂX" (UTF-8 leído como Latin-1) de vuelta a UTF-8.
// Reemplazo genérico: cualquier par de chars donde el primero es U+00C3 o U+00C2.
const map = {
  '\u00c3\u2014': '\u2014', // — (em dash)
  '\u00c3\u2030': '\u00c9', // É
  '\u00c3\u201c': '\u00d3', // Ó
  '\u00c3\u00a1': '\u00e1', // á
  '\u00c3\u00a9': '\u00e9', // é
  '\u00c3\u00ad': '\u00ed', // í
  '\u00c3\u00b3': '\u00f3', // ó
  '\u00c3\u00ba': '\u00fa', // ú
  '\u00c3\u00b1': '\u00f1', // ñ
  '\u00c3\u00bc': '\u00fc', // ü
  '\u00c2\u00bf': '\u00bf', // ¿
  '\u00c2\u00a1': '\u00a1', // ¡
};
for (const [bad, good] of Object.entries(map)) s = s.split(bad).join(good);

const rest = [...s.matchAll(/.{10}[\u00c3\u00c2].{10}/g)].map((m) => m[0]);
console.log('restantes:', rest.length);
for (const r of rest) console.log(JSON.stringify(r));
fs.writeFileSync('js/app.js', s, 'utf8');
console.log('ok, contiene Sesión:', s.includes('Sesi\u00f3n'));

