import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { en } from '../src/i18n/en.ts';
import { zh } from '../src/i18n/zh.ts';
import { PROJECTS_ZH } from '../src/data/portfolio.zh.ts';
import { getPatchedSource, getProjects, PROJECT_SLUGS, getStackMap, canonicalTools } from '../src/data/projects.ts';
import { ENGINEERING_NOTES } from '../src/data/engineering-notes.ts';
import { METRIC_TIER, CLAIM_PATCHES } from '../src/data/claims.ts';

const rootDir = path.resolve(import.meta.dirname, '..');

function leaves(obj, prefix = '') {
  const out = [];
  if (typeof obj === 'string') return [[prefix, obj]];
  for (const [k, v] of Object.entries(obj)) out.push(...leaves(v, prefix ? `${prefix}.${k}` : k));
  return out;
}

test('UI dictionaries: same keys both ways, no empty strings', () => {
  const a = new Map(leaves(en));
  const b = new Map(leaves(zh));
  assert.deepEqual([...a.keys()].sort(), [...b.keys()].sort());
  for (const [k, v] of b) assert.ok(v.trim().length > 0, `empty zh string at ${k}`);
});

test('UI dictionaries: Chinese strings are actually translated (not copied English)', () => {
  const allowSame = new Set(['contact.github', 'contact.linkedin', 'engine.calls']);
  const zhMap = new Map(leaves(zh));
  const same = [...new Map(leaves(en))].filter(([k, v]) => zhMap.get(k) === v && !allowSame.has(k) && /[a-z]{3}/i.test(v));
  // Proper nouns (e.g. 'ImagineHack 2026 · HILTI Track' prefix) may stay; anything longer than a name must differ.
  assert.deepEqual(same.map(([k]) => k), []);
});

const DIGITS = /\d+(?:[.,]\d+)*/g;

test('project overlay: every slug, index-aligned arrays, digits never invented', () => {
  const src = getPatchedSource();
  assert.deepEqual(Object.keys(PROJECTS_ZH).sort(), [...PROJECT_SLUGS].sort());
  for (const p of src) {
    const z = PROJECTS_ZH[p.slug];
    const cs = p.caseStudy;
    const pairs = [
      ['shortLine', z.shortLine, p.shortLine],
      ['domain', z.domain, p.domain],
      ['role', z.role, p.role],
      ['highlightMetric', z.highlightMetric, p.highlightMetric],
      ['metricLabel', z.metricLabel, cs.metricAnchor.label],
      ['overview', z.overview, cs.overview],
      ['challenge', z.challenge, cs.challenge],
      ['tradeoffs', z.tradeoffs, cs.tradeoffs],
      ['ownership', z.ownership, cs.ownership],
    ];
    assert.equal(z.architecturePoints.length, cs.architecturePoints.length, `${p.slug} points length`);
    assert.equal(z.architectureFlow.length, cs.architectureFlow.length, `${p.slug} flow length`);
    assert.equal(z.slideCaptions.length, p.slides.length, `${p.slug} captions length`);
    assert.equal(z.notes.length, (ENGINEERING_NOTES[p.slug] ?? []).length, `${p.slug} notes length`);
    z.architecturePoints.forEach((pt, i) => {
      pairs.push([`points[${i}].title`, pt.title, cs.architecturePoints[i].title]);
      pairs.push([`points[${i}].detail`, pt.detail, cs.architecturePoints[i].detail]);
    });
    z.architectureFlow.forEach((n, i) => pairs.push([`flow[${i}]`, n, cs.architectureFlow[i]]));
    z.slideCaptions.forEach((c, i) => pairs.push([`caption[${i}]`, c, p.slides[i].caption]));
    z.notes.forEach((n, i) => pairs.push([`note[${i}]`, n, ENGINEERING_NOTES[p.slug][i].text]));
    for (const [field, zhText, enText] of pairs) {
      assert.ok(zhText && zhText.trim(), `${p.slug}.${field} empty`);
      const enDigits = new Set(enText.match(DIGITS) ?? []);
      for (const d of zhText.match(DIGITS) ?? []) {
        assert.ok(enDigits.has(d) || [...enDigits].some((e) => e.includes(d)), `${p.slug}.${field}: number "${d}" not in English source`);
      }
    }
  }
});

test('view model: zh projects keep facts identical to en (numbers, stacks, media, urls)', () => {
  const a = getProjects('en');
  const b = getProjects('zh');
  for (let i = 0; i < a.length; i++) {
    assert.deepEqual(b[i].metric.value, a[i].metric.value);
    assert.deepEqual(b[i].primaryStack, a[i].primaryStack);
    assert.equal(b[i].repoUrl, a[i].repoUrl);
    assert.equal(b[i].previewImage, a[i].previewImage);
    assert.deepEqual(
      b[i].slides.map((s) => s.kind + ('src' in s ? s.src : '')),
      a[i].slides.map((s) => s.kind + ('src' in s ? s.src : ''))
    );
  }
});

test('claim policy: every project tiered; patches only touch known slugs; tier C metrics hidden in UI', () => {
  for (const slug of PROJECT_SLUGS) assert.ok(['A', 'B', 'C'].includes(METRIC_TIER[slug]), `no tier for ${slug}`);
  for (const slug of Object.keys(CLAIM_PATCHES)) assert.ok(PROJECT_SLUGS.includes(slug), `patch for unknown ${slug}`);
  const caseSrc = fs.readFileSync(path.join(rootDir, 'src', 'components', 'CaseStudy.tsx'), 'utf8');
  assert.ok(caseSrc.includes("p.metric.tier !== 'C'"), 'case study must hide tier C metrics');
  // Patched English never says "proved O(1)" or "Live URES".
  const text = JSON.stringify(getPatchedSource());
  assert.equal(/proved O\(1\)/.test(text), false);
  assert.equal(/Live URES/.test(text), false);
  assert.equal(/modifiable dietary/.test(text), false);
});

test('stack map is derived from each project primaryStack (no unsupported cross-links)', () => {
  const src = getPatchedSource();
  for (const entry of getStackMap()) {
    for (const slug of entry.slugs) {
      const p = src.find((x) => x.slug === slug);
      assert.ok(p.primaryStack.flatMap(canonicalTools).includes(entry.name), `${entry.name} → ${slug} not in its primaryStack`);
    }
  }
  // One tool, one row: Supabase counts MYLawatan, mySumber and TrueBites.
  const names = getStackMap().map((e) => e.name);
  assert.equal(new Set(names).size, names.length, 'duplicate tool rows');
  assert.deepEqual(getStackMap().find((e) => e.name === 'Supabase').slugs.sort(), ['mylawatan', 'mysumber', 'truebites']);
  assert.equal(names.includes('Groq LLM') || names.includes('Supabase PostGIS'), false);
});

test('humanizer audit: no AI cliché phrases in UI copy, overlay or notes', () => {
  const blacklisted = ['delve', 'cutting-edge', 'seamless', 'robust solution', 'revolutionize', 'passionate about', 'holistic', 'empower', 'unleash', '赋能', '助力', '无缝', '极致', '打造'];
  const corpus = [JSON.stringify(en), JSON.stringify(zh), JSON.stringify(PROJECTS_ZH), JSON.stringify(ENGINEERING_NOTES)].join('\n').toLowerCase();
  for (const phrase of blacklisted) assert.equal(corpus.includes(phrase), false, `found "${phrase}"`);
});
