import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const appPath = path.join(rootDir, 'js', 'app.js');
const s = fs.readFileSync(appPath, 'utf8');

const defs = new Set();
for (const m of s.matchAll(/function\s+([A-Za-z_$][\w$]*)/g)) defs.add(m[1]);
for (const m of s.matchAll(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(/g)) defs.add(m[1]);
for (const m of s.matchAll(/window\.([A-Za-z_$][\w$]*)\s*=/g)) defs.add(m[1]);
for (const m of s.matchAll(/id="([A-Za-z0-9_-]+)"/g)) defs.add(m[1]);

const calls = new Map();
const lineOf = (index) => s.slice(0, index).split('\n').length;
function collect(attr, line) {
  for (const c of attr.matchAll(/(^|[^.\w$])([A-Za-z_$][\w$]*)\s*\(/g)) {
    const name = c[2];
    if (!calls.has(name)) calls.set(name, []);
    calls.get(name).push(line);
  }
}
for (const m of s.matchAll(/on(?:click|change|input|submit|keyup|keydown)="([^"]*)"/g)) {
  collect(m[1], lineOf(m.index));
}
for (const m of s.matchAll(/on(?:click|change|input|submit|keyup|keydown)='([^']*)'/g)) {
  collect(m[1], lineOf(m.index));
}

const builtins = new Set([
  'stopPropagation',
  'preventDefault',
  'open',
  'close',
  'print',
  'focus',
  'confirm',
  'alert',
  'prompt',
  'event',
  'encodeURIComponent',
  'Number',
  'String',
  'JSON',
  'Math',
  'Date',
  'esc',
  'safeUrl',
  'removeAttribute',
  'setAttribute',
  'getElementById',
  'click',
]);

const missing = [...calls.keys()].filter((c) => !defs.has(c) && !builtins.has(c)).sort();

if (missing.length) {
  console.error('Handlers inline sin función definida en js/app.js:');
  for (const name of missing) {
    const lines = [...new Set(calls.get(name))].join(', ');
    console.error(`  - ${name} (línea/s: ${lines})`);
  }
  process.exitCode = 1;
} else {
  console.log('OK: todos los handlers inline de js/app.js tienen una función definida.');
}

