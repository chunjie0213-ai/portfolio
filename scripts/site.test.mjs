import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { AWARDS, BOARD_FAULTS, PROFILE, PROJECTS, QUESTIONS, SKILLS, SMALL } from '../src/data.ts';
import { createCampusModel } from '../src/campusModel.ts';
import { fromOldLink } from '../src/oldLinks.ts';

const root = path.resolve(import.meta.dirname, '..');
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), 'utf8');
const list = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? list(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
const source = list('src').filter((f) => /\.(tsx?|css)$/.test(f)).map((f) => read(f)).join('\n');
const html = read('index.html');
const all = [...PROJECTS, ...SMALL];
const slugs = all.map((p) => p.slug);
const shots = [...PROJECTS.flatMap((p) => p.images), ...SMALL.map((p) => p.image)];
const copy = JSON.stringify([PROFILE, PROJECTS, SMALL, SKILLS, AWARDS]);

test('five main projects, four small ones, no slug twice', () => {
  assert.deepEqual(slugs, ['mylawatan', 'mysumber', 'ecosec-constructguard', 'hripcb-lab', 'tarumt-chatbot', 'truebites', 'homez-ecommerce', 'obesity-prediction', 'tarumt-library']);
});

test('links from the old site still open the right page', () => {
  for (const slug of slugs) assert.equal(fromOldLink(`/work/${slug}`, slugs), `/#/${slug}`);
  assert.equal(fromOldLink('/work/mysumber/', slugs), '/#/mysumber');
  assert.equal(fromOldLink('/about', slugs), '/#about');
  assert.equal(fromOldLink('/projects', slugs), '/#projects');
  assert.equal(fromOldLink('/work/gone', slugs), '/#projects');
  assert.equal(fromOldLink('/nothing', slugs), '/');
  assert.equal(fromOldLink('/', slugs), null);
});

test('every picture and film in the data exists, and no screenshot is shipped unused', () => {
  const used = [...shots.map((s) => s.src), ...PROJECTS.flatMap((p) => (p.video ? [p.video.src, p.video.poster] : []))];
  for (const file of used) assert.ok(fs.existsSync(path.join(root, 'public', file)), file);
  for (const file of [...list('public/shots'), ...list('public/demos')]) {
    const url = file.replace('public', '');
    assert.ok(used.includes(url) || source.includes(url), `${url} is not used`);
  }
  for (const [, url] of source.matchAll(/['"(](\/(?:desk|open|fonts)\/[\w./-]+\.\w+)/g)) assert.ok(fs.existsSync(path.join(root, 'public', url)), url);
});

test('every picture has alt text and a size', () => {
  for (const s of shots) assert.ok(s.alt.length > 10 && s.width > 0 && s.height > 0, s.src);
});

test('every skill names projects that exist', () => {
  for (const { skills } of SKILLS) for (const s of skills) {
    assert.ok(s.projects.length > 0, s.name);
    for (const slug of s.projects) assert.ok(slugs.includes(slug), `${s.name}: ${slug}`);
  }
});

test('my part, the dates and the contact details are right', () => {
  const part = Object.fromEntries(PROJECTS.map((p) => [p.slug, p.myPart]));
  assert.match(part.mylawatan, /I lead the team.*whole vendor portal/);
  assert.match(part['tarumt-chatbot'], /three of us/);
  assert.match(SMALL.find((p) => p.slug === 'obesity-prediction').line, /Mine was the decision tree/);
  assert.match(PROFILE.ask, /June to October 2027/);
  assert.equal(PROFILE.email, 'chunjie0213@gmail.com');
  assert.match(PROFILE.note, /mock data/);
  assert.doesNotMatch(copy + html, /\bfree\b|\bsolo\b|national champion|\+?60[\d -]{8,}/i);
  assert.doesNotMatch(copy + html, /\u2014/, 'no em dashes');
});

test('faults on the board photo are inside the picture', () => {
  assert.equal(BOARD_FAULTS.length, 5);
  for (const f of BOARD_FAULTS) assert.ok(f.cx - f.w / 2 > 0 && f.cx + f.w / 2 < 100 && f.cy - f.h / 2 > 0 && f.cy + f.h / 2 < 100);
});

test('the chatbot in the browser gives the same answers as the original model', () => {
  const file = fs.readFileSync(path.join(root, 'public', 'model', 'campus-chatbot.bin'));
  const text = JSON.parse(read('public', 'model', 'campus-chatbot.json'));
  const answer = createCampusModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.length), text);
  const cases = JSON.parse(read('scripts', 'campus-model.fixture.json'));
  assert.ok(cases.length > 200);
  for (const [question, corrected, topic, confidence] of cases) {
    const reply = answer(question, () => 0);
    assert.equal(reply.read, corrected, question);
    assert.equal(reply.topic, topic, question);
    assert.ok(Math.abs(reply.confidence - confidence) < 0.01, question);
  }
  for (const question of QUESTIONS) assert.ok(answer(question, () => 0).sure, question);
  assert.doesNotMatch(JSON.stringify(text.answers), /\+?\d[\d -]{8,}\d|@|https?:/, 'no phone numbers, emails or links');
});

test('deployment files, share picture and icon are in place', () => {
  const vercel = JSON.parse(read('vercel.json'));
  const [{ source: rule }] = vercel.rewrites;
  for (const dir of fs.readdirSync(path.join(root, 'public'), { withFileTypes: true }).filter((e) => e.isDirectory())) assert.ok(rule.includes(`${dir.name}/`), dir.name);
  // These file names are reused, so a returning visitor must get the new picture
  assert.doesNotMatch(JSON.stringify(vercel.headers), /immutable/);
  assert.equal(read('public', '_redirects').trim(), '/* /index.html 200');
  assert.ok(html.includes('https://tanchunjie.vercel.app/og-cover.jpg'));
  assert.ok(fs.statSync(path.join(root, 'public', 'og-cover.jpg')).size < 300_000);
  for (const [, url] of html.matchAll(/href="(\/[\w./-]+\.\w+)"/g)) assert.ok(fs.existsSync(path.join(root, 'public', url)), url);
});

test('links that open a new tab are safe', () => {
  for (const [match] of source.matchAll(/target="_blank"[\s\S]{0,40}/g)) assert.match(match, /rel="noreferrer"/);
});
