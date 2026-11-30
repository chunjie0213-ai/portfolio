// Bundle budget gate: reads dist/.vite/manifest.json after `npm run build`.
// Initial = entry chunk + its static imports. Lazy 3D = Experience chunk + its static imports.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const manifest = JSON.parse(fs.readFileSync(path.join(dist, '.vite', 'manifest.json'), 'utf8'));
const BUDGET = { initialJsGz: 170 * 1024, lazy3dGz: 300 * 1024, cssGz: 20 * 1024 };

const gz = (file) => zlib.gzipSync(fs.readFileSync(path.join(dist, file))).length;
function closure(key, seen = new Set()) {
  if (seen.has(key)) return seen;
  seen.add(key);
  for (const imp of manifest[key].imports ?? []) closure(imp, seen);
  return seen;
}
const entryKey = Object.keys(manifest).find((k) => manifest[k].isEntry);
const initial = closure(entryKey);
const expKey = Object.keys(manifest).find((k) => k.includes('three/Experience'));
const lazy = [...closure(expKey)].filter((k) => !initial.has(k));

const sum = (keys) => keys.reduce((n, k) => n + gz(manifest[k].file), 0);
const initialJs = sum([...initial]);
const lazy3d = sum(lazy);
const css = (manifest[entryKey].css ?? []).reduce((n, f) => n + gz(f), 0);
const bundled3dInInitial = [...initial].some((k) => /three|@react-three/.test(k) && !k.includes('index'));

const rows = [
  ['initial JS (gz)', initialJs, BUDGET.initialJsGz],
  ['lazy 3D chunk (gz)', lazy3d, BUDGET.lazy3dGz],
  ['CSS (gz)', css, BUDGET.cssGz],
];
let fail = bundled3dInInitial;
for (const [name, v, b] of rows) {
  const ok = v <= b;
  if (!ok) fail = true;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(20)} ${(v / 1024).toFixed(1).padStart(7)} KB  (budget ${(b / 1024).toFixed(0)} KB)`);
}
if (bundled3dInInitial) console.log('FAIL  three.js reached the initial chunk graph');
process.exit(fail ? 1 : 0);
