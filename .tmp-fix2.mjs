import fs from 'node:fs';

let s = fs.readFileSync('js/app.js', 'utf8');
if (s.charCodeAt(0) === 0xfeff) s = s.slice(1);

// Decodifica secuencias mojibake (UTF-8 leído como Windows-1252/Latin-1) de forma genérica.
// Toma runs de caracteres en el rango 0x80-0xFF y los reinterpreta como bytes UTF-8.
const isUpper = (cp) => cp >= 0xc2 && cp <= 0xf4;
const isCont = (cp) =>
  (cp >= 0x80 && cp <= 0xbf) ||
  cp === 0x20ac ||
  cp === 0x201a ||
  cp === 0x192 ||
  cp === 0x201e ||
  cp === 0x2026 ||
  cp === 0x2020 ||
  cp === 0x2021 ||
  cp === 0x2c6 ||
  cp === 0x2030 ||
  cp === 0x160 ||
  cp === 0x2039 ||
  cp === 0x152 ||
  cp === 0x17d ||
  cp === 0x2018 ||
  cp === 0x2019 ||
  cp === 0x201c ||
  cp === 0x201d ||
  cp === 0x2022 ||
  cp === 0x2013 ||
  cp === 0x2014 ||
  cp === 0x2dc ||
  cp === 0x2122 ||
  cp === 0x161 ||
  cp === 0x203a ||
  cp === 0x153 ||
  cp === 0x17e ||
  cp === 0x178;
const win1252 = {
  0x20ac: 0x80,
  0x201a: 0x82,
  0x192: 0x83,
  0x201e: 0x84,
  0x2026: 0x85,
  0x2020: 0x86,
  0x2021: 0x87,
  0x2c6: 0x88,
  0x2030: 0x89,
  0x160: 0x8a,
  0x2039: 0x8b,
  0x152: 0x8c,
  0x17d: 0x8e,
  0x2018: 0x91,
  0x2019: 0x92,
  0x201c: 0x93,
  0x201d: 0x94,
  0x2022: 0x95,
  0x2013: 0x96,
  0x2014: 0x97,
  0x2dc: 0x98,
  0x2122: 0x99,
  0x161: 0x9a,
  0x203a: 0x9b,
  0x153: 0x9c,
  0x17e: 0x9e,
  0x178: 0x9f,
};

function decodeMojibake(str) {
  const out = [];
  let i = 0;
  while (i < str.length) {
    const cp = str.charCodeAt(i);
    if (isUpper(cp)) {
      // calcular longitud esperada
      let len = cp < 0xe0 ? 2 : cp < 0xf0 ? 3 : 4;
      const bytes = [cp];
      let ok = true;
      for (let k = 1; k < len; k++) {
        const c2 = str.charCodeAt(i + k);
        const b = c2 <= 0xff ? c2 : win1252[c2];
        if (b === undefined || !isCont(c2)) {
          ok = false;
          break;
        }
        bytes.push(b);
      }
      if (ok) {
        const dec = Buffer.from(bytes).toString('utf8');
        if (!dec.includes('\uFFFD')) {
          out.push(dec);
          i += len;
          continue;
        }
      }
    }
    out.push(str[i]);
    i++;
  }
  return out.join('');
}

s = decodeMojibake(s);
console.log('mojibake restante â€:', (s.match(/â€/g) || []).length);
fs.writeFileSync('js/app.js', s, 'utf8');
console.log('contiene —:', s.includes(' — '), 'contiene …:', s.includes('…'), 'contiene −:', s.includes('−'));

