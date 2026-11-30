import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const srcDir = path.join(rootDir, 'src');

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(e.name)) out.push(full);
  }
  return out;
}

test('three.js / R3F are only value-imported inside src/three (keeps them out of first load)', () => {
  const offenders = [];
  for (const file of walk(srcDir)) {
    if (file.startsWith(path.join(srcDir, 'three') + path.sep)) continue;
    const src = fs.readFileSync(file, 'utf8');
    const re = /import\s+(?!type\b)[^;]*?from\s+['"](three|@react-three\/[^'"]+|maath)['"]/g;
    if (re.test(src)) offenders.push(path.relative(rootDir, file));
  }
  assert.deepEqual(offenders, []);
});

test('the 3D layer is reached only through one lazy import', () => {
  const host = fs.readFileSync(path.join(srcDir, 'components', 'ExperienceHost.tsx'), 'utf8');
  assert.ok(/lazy\(\(\) => import\('\.\.\/three\/Experience\.tsx'\)\)/.test(host));
  for (const file of walk(srcDir)) {
    if (file.startsWith(path.join(srcDir, 'three') + path.sep) || file.endsWith('ExperienceHost.tsx')) continue;
    const src = fs.readFileSync(file, 'utf8');
    assert.equal(/from\s+['"][./]*three\//.test(src.replace(/import type[^;]*;/g, '')), false, `${file} imports src/three directly`);
  }
});

test('audio: no AudioContext is constructed outside the synth module (muted by default)', () => {
  for (const file of walk(srcDir)) {
    if (file.endsWith(path.join('audio', 'synth.ts'))) continue;
    const src = fs.readFileSync(file, 'utf8');
    assert.equal(/new\s+(window\.)?(webkit)?AudioContext/.test(src), false, `${file} creates an AudioContext`);
  }
  const sound = fs.readFileSync(path.join(srcDir, 'audio', 'sound.ts'), 'utf8');
  assert.ok(/import\('\.\/synth\.ts'\)/.test(sound), 'synth must be dynamically imported');
});
