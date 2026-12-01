import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { layerKind } from '../src/components/layerKind.ts';

const config = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'src', 'data', 'portfolio.config.ts'), 'utf8');
const steps = [...config.matchAll(/architectureFlow:\s*\[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]));

test('every real architecture step gets a decorative layer icon', () => {
  assert.ok(steps.length >= 40, `found ${steps.length} steps`);
  for (const s of steps) assert.ok(layerKind(s), s);
});

test('icons follow the words in the step, not guesses', () => {
  assert.equal(layerKind('Supabase RLS Lock'), 'lock');
  assert.equal(layerKind('PSNR / mAP Ledger'), 'chart');
  assert.equal(layerKind('PostGIS Route Map'), 'map');
  assert.equal(layerKind('Supabase Edge Function'), 'server');
  assert.equal(layerKind('Staff @zxing Scanner'), 'scan');
  assert.equal(layerKind('Groq Root-Cause AI'), 'ai');
});
