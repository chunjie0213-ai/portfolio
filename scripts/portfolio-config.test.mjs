import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BOARD_FAULTS,
  CHAT_OPENING,
  CHAT_REPLAY,
  FEATURED_PROJECTS,
  OTHER_PROJECTS,
  PROFILE_CONFIG,
  RECOGNITION_ITEMS,
  SKILL_GROUPS,
  findFeatured,
  nextFeatured,
} from '../src/data/portfolio.config.ts';
import { createCampusModel } from '../src/lib/campusModel.ts';

const rootDir = path.resolve(import.meta.dirname, '..');
const read = (...parts) => fs.readFileSync(path.join(rootDir, ...parts), 'utf8');
const configSource = read('src', 'data', 'portfolio.config.ts');
const words = (text) => text.trim().split(/\s+/).length;

function sourceFiles(dir, extension) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full, extension);
    return entry.name.endsWith(extension) ? [full] : [];
  });
}
const tsxFiles = sourceFiles(path.join(rootDir, 'src'), '.tsx');

/** Everything a visitor can read that comes from the data file or the page source */
const visibleSources = [configSource, read('index.html'), ...tsxFiles.map((f) => fs.readFileSync(f, 'utf8'))];

test('five projects are featured, four are listed, and slugs are unique', () => {
  assert.deepEqual(
    FEATURED_PROJECTS.map((p) => p.slug),
    ['mylawatan', 'mysumber', 'ecosec-constructguard', 'hripcb-lab', 'tarumt-chatbot']
  );
  assert.deepEqual(
    OTHER_PROJECTS.map((p) => p.slug),
    ['truebites', 'homez-ecommerce', 'obesity-prediction', 'tarumt-library']
  );
  const slugs = [...FEATURED_PROJECTS, ...OTHER_PROJECTS].map((p) => p.slug);
  assert.equal(new Set(slugs).size, slugs.length);
});

test('featured lookup and next project wrap around', () => {
  assert.equal(findFeatured('mysumber')?.title, 'mySumber');
  assert.equal(findFeatured('truebites'), undefined);
  assert.equal(nextFeatured('mylawatan').slug, 'mysumber');
  assert.equal(nextFeatured('tarumt-chatbot').slug, 'mylawatan');
});

test('project copy stays short', () => {
  for (const p of FEATURED_PROJECTS) {
    assert.ok(words(p.line) <= 12, `${p.slug} line is too long`);
    assert.ok(words(p.myPart) <= 25, `${p.slug} myPart is too long`);
    assert.equal(p.facts.length, 3);
    for (const fact of p.facts) assert.ok(words(fact) <= 16, `${p.slug} fact is too long: ${fact}`);
    for (const image of p.images) assert.ok(words(image.caption) <= 9, `${p.slug} caption is too long`);
    assert.ok(p.stack.length <= 3);
  }
  for (const p of OTHER_PROJECTS) assert.ok(words(p.line) <= 12, `${p.slug} line is too long`);
});

test('every image and video in the data exists, and every shipped one is used', () => {
  const media = [
    ...FEATURED_PROJECTS.flatMap((p) => [
      p.cover,
      ...p.images.map((i) => i.src),
      ...(p.video ? [p.video.src, p.video.poster] : []),
    ]),
    ...OTHER_PROJECTS.map((p) => p.image),
  ];
  for (const src of media) {
    const full = path.join(rootDir, 'public', src);
    assert.ok(fs.existsSync(full), `Missing file: ${src}`);
    assert.ok(fs.statSync(full).size > 5000, `File too small: ${src}`);
  }
  const allSource = visibleSources.join('\n');
  for (const folder of ['shots', 'demos']) {
    for (const file of fs.readdirSync(path.join(rootDir, 'public', folder))) {
      const src = `/${folder}/${file}`;
      assert.ok(
        media.includes(src) || allSource.includes(src) || allSource.includes(`'${file.replace(/\.\w+$/, '')}'`),
        `Shipped but never used: ${src}`
      );
    }
  }
});

test('every project has its own set, with a picture for each state', () => {
  const sets = path.join(rootDir, 'public', 'sets');
  const wanted = [
    'market', 'site-0', 'site-1', 'board', 'topic', 'water-plate', 'water-gauge', 'water-0', 'water-1',
    ...[0, 1, 2, 3, 4].flatMap((i) => [`market-${i}`, `board-${i}`]),
    ...Array.from({ length: 50 }, (_, i) => `topic-${i}`),
  ].map((name) => `${name}.webp`);
  assert.deepEqual(fs.readdirSync(sets).sort(), wanted.sort());
  const total = wanted.reduce((sum, file) => sum + fs.statSync(path.join(sets, file)).size, 0);
  assert.ok(total < 1_600_000, 'the sets must stay light');
  assert.equal(new Set(FEATURED_PROJECTS.map((p) => p.color.field)).size, 5, 'no two pages share a colour');
});

test('images have alt text and a size', () => {
  for (const image of FEATURED_PROJECTS.flatMap((p) => p.images)) {
    assert.ok(image.alt.length > 10, `Weak alt text for ${image.src}`);
    assert.ok(image.width > 0 && image.height > 0);
  }
});

test('board faults are real boxes inside the photo and the chat replay has both answers', () => {
  assert.equal(BOARD_FAULTS.length, 5);
  for (const f of BOARD_FAULTS) {
    assert.ok(f.w > 0 && f.h > 0 && f.score > 0 && f.score <= 1);
    assert.ok(f.cx - f.w / 2 >= 0 && f.cx + f.w / 2 <= 100);
    assert.ok(f.cy - f.h / 2 >= 0 && f.cy + f.h / 2 <= 100);
  }
  assert.equal(CHAT_REPLAY.length, 2);
  assert.ok(CHAT_REPLAY.every((c) => c.question && c.answer && c.confidence > 0));
});

test('every skill is backed by at least one listed project and is shown on the site', () => {
  const slugs = [...FEATURED_PROJECTS, ...OTHER_PROJECTS].map((p) => p.slug);
  const skills = SKILL_GROUPS.flatMap((group) => group.skills);
  assert.equal(new Set(skills.map((s) => s.name)).size, skills.length, 'A skill is listed twice');
  for (const skill of skills) {
    assert.ok(skill.projects.length > 0, `${skill.name} has no project`);
    for (const slug of skill.projects) assert.ok(slugs.includes(slug), `${skill.name}: unknown project ${slug}`);
  }
  assert.ok(tsxFiles.some((f) => fs.readFileSync(f, 'utf8').includes('SKILL_GROUPS')), 'Skills are not rendered');
});

test('mock data is labelled and real brands stay out of the copy', () => {
  assert.match(PROFILE_CONFIG.demoNote, /mock data/i);
  const shown = tsxFiles.filter((f) => fs.readFileSync(f, 'utf8').includes('demoNote')).map((f) => path.basename(f));
  for (const file of ['ContactSection.tsx', 'WorkPage.tsx']) assert.ok(shown.includes(file), `Note missing in ${file}`);
  for (const slug of ['mysumber', 'ecosec-constructguard']) {
    for (const image of findFeatured(slug).images) assert.match(image.caption, /mock data/i, image.src);
  }
  assert.equal(/ghee hiang|1 utama|aeon|toshiba|philips/i.test(configSource), false);
});

test('my part is stated truthfully', () => {
  // Three people, one algorithm each; the app runs on mine. Never claim it was done alone
  assert.equal(findFeatured('tarumt-chatbot').team, 'Team of 3');
  assert.doesNotMatch(Object.values(findFeatured('tarumt-chatbot')).join(' '), /solo|all of it|alone/i);
  for (const slug of ['mylawatan', 'mysumber', 'hripcb-lab']) {
    assert.match(findFeatured(slug).team, /team of 4/i, `${slug} must say it was team work`);
  }
  assert.match(findFeatured('ecosec-constructguard').facts.join(' '), /simulated/i);
  assert.match(OTHER_PROJECTS.find((p) => p.slug === 'obesity-prediction').line, /I built the decision tree/);
  assert.match(OTHER_PROJECTS.find((p) => p.slug === 'truebites').line, /no longer maintained/i);
  assert.match(RECOGNITION_ITEMS[0].note, /took part in the national finals/i);
});

test('links to other GitHub accounts, phone number, resume and unsupported claims stay off the site', () => {
  const banned = [
    /tel:|\+60/,
    /resume/i,
    /national grand finals|national champion/i,
    /PostGIS/,
    /blocks? (floods|attacks)/i,
    /mid-may|may to nov/i,
  ];
  for (const source of visibleSources) {
    for (const pattern of banned) assert.equal(pattern.test(source), false, `Found ${pattern}`);
    for (const [, owner] of source.matchAll(/github\.com\/([\w-]+)/g)) {
      assert.equal(owner, 'chunjie0213-ai', `Link to another GitHub account: ${owner}`);
    }
  }
  assert.equal(findFeatured('mylawatan').link.url, 'https://mylawatan.my');
});

test('no stock AI phrases or em dashes in the copy', () => {
  const phrases = [
    'cutting-edge', 'seamless', 'robust', 'revolutioni', 'passionate', 'holistic', 'empower', 'delve',
    'leverage', 'elevate', 'crafting', 'state-of-the-art', 'unlock',
  ];
  const lower = configSource.toLowerCase();
  for (const phrase of phrases) assert.equal(lower.includes(phrase), false, `Found "${phrase}"`);
  assert.equal(/—/.test(configSource), false, 'Found an em dash');
});

test('contact details and internship window are correct', () => {
  assert.equal(PROFILE_CONFIG.internshipWindow, 'Jun to Oct 2027');
  assert.match(PROFILE_CONFIG.internshipLine, /5-month/);
  assert.equal(PROFILE_CONFIG.linkedinUrl, 'https://www.linkedin.com/in/tanchunjie-profile');
  assert.equal(PROFILE_CONFIG.githubUrl, 'https://github.com/chunjie0213-ai');
});

test('replaced pictures reach returning visitors', () => {
  const { headers } = JSON.parse(read('vercel.json'));
  for (const { source, headers: list } of headers) {
    assert.doesNotMatch(JSON.stringify(list), /immutable/, `${source}: these file names are reused`);
  }
});

test('new-tab links are safe', () => {
  for (const file of tsxFiles) {
    const content = fs.readFileSync(file, 'utf8');
    for (const [match] of content.matchAll(/target="_blank"[\s\S]{0,120}/g)) {
      assert.ok(match.includes('rel="noopener noreferrer"'), `Missing rel in ${path.relative(rootDir, file)}`);
    }
  }
});

test('phones: safe areas and inline video are handled', () => {
  const all = [...tsxFiles.map((f) => fs.readFileSync(f, 'utf8')), read('src', 'index.css')].join('\n');
  assert.ok(read('index.html').includes('viewport-fit=cover'));
  assert.ok(all.includes('env(safe-area-inset-bottom)'));
  for (const file of tsxFiles) {
    const content = fs.readFileSync(file, 'utf8');
    if (/<(motion\.)?video/.test(content)) {
      assert.ok(content.includes('playsInline') && content.includes('webkit-playsinline'), path.basename(file));
    }
  }
});

test('deployment files, share image and favicon are in place', () => {
  const cover = path.join(rootDir, 'public', 'og-cover.png');
  assert.ok(fs.statSync(cover).size < 300_000, 'og-cover.png must be under 300 KB');
  assert.ok(fs.existsSync(path.join(rootDir, 'public', 'favicon.svg')));
  assert.equal(read('public', '_redirects').trim(), '/* /index.html 200');
  const vercel = read('vercel.json');
  for (const part of ['shots/', '_vercel/', 'og-cover']) assert.ok(vercel.includes(part));
  assert.ok(read('.gitignore').includes('.vercel/'));
  const html = read('index.html');
  assert.ok(html.includes('https://tanchunjie.vercel.app/og-cover.png'));
  assert.ok(html.includes('property="og:url"'));
  assert.ok(html.includes('/favicon.svg'));
  assert.equal(/campus champion|9 (full-stack|engineering)/i.test(html), false, 'Old headline in index.html');
});

test('work page facts can appear, and the top picture is not repeated', () => {
  const page = read('src', 'components', 'WorkPage.tsx');
  for (const [item] of page.matchAll(/<motion\.li[\s\S]*?>\s*<span/g)) {
    assert.doesNotMatch(item, /whileInView/, 'a clipped item never counts as in view: observe the list');
  }
  assert.match(page, /<motion\.ul[\s\S]*?whileInView="shown"/);
  assert.match(page, /image\.src !== heroImage/);
  assert.match(page, /\{gallery\.map\(/);
});

test('hover effects stay calm when the pointer moves fast', () => {
  const hero = read('src', 'components', 'OpeningHero.tsx');
  const skills = read('src', 'components', 'SkillsSection.tsx');
  for (const [name, source] of [['hero', hero], ['skills', skills], ['also built', read('src', 'components', 'AlsoBuilt.tsx')]]) {
    assert.doesNotMatch(source, /onPointerMove|circle\(/, `${name}: nothing follows the pointer or floods the screen`);
  }
  for (const source of [hero, skills]) assert.match(source, /whenSettled\(/);
  assert.match(hero, /<Curtain/, 'pictures change behind one curtain, never by fading through each other');
});

test('the chatbot in the browser gives the same answers as the original model', () => {
  const file = fs.readFileSync(path.join(rootDir, 'public', 'model', 'campus-chatbot.bin'));
  const text = JSON.parse(read('public', 'model', 'campus-chatbot.json'));
  const answer = createCampusModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.length), text);
  const cases = JSON.parse(read('scripts', 'campus-model.fixture.json'));
  assert.ok(cases.length > 200);
  for (const [question, corrected, topic, confidence] of cases) {
    const reply = answer(question, () => 0);
    assert.equal(reply.read, corrected, question);
    assert.equal(reply.topic, topic, question);
    assert.ok(Math.abs(reply.confidence - confidence) < 0.01, question);
    assert.equal(reply.sure, confidence > 0.55, question);
  }
  // The two answers shown in the desktop app screenshot
  for (const { question, answer: shown, confidence } of CHAT_REPLAY) {
    const reply = answer(question, () => 0);
    assert.equal(reply.text, shown);
    assert.equal(Math.round(reply.confidence * 100), confidence);
  }
  const opening = answer(CHAT_OPENING.question, () => 0);
  assert.equal(opening.text, CHAT_OPENING.answer);
  assert.equal(opening.topicId, CHAT_OPENING.topic.id);
  assert.equal(opening.topic, `facility_${CHAT_OPENING.topic.name.replace(' ', '_')}`);
  assert.equal(text.topics.length, 50, 'the page draws one dot per topic');
  assert.equal(answer(CHAT_REPLAY[0].question, () => 0).topicId, 41, 'WorkWorld lights this topic');
  const [{ from, to }] = opening.fixes;
  assert.equal(CHAT_OPENING.note, `Fixed "${from}" to "${to}". ${Math.round(opening.confidence * 100)}% sure.`);
  assert.doesNotMatch(JSON.stringify(text.answers), /\+?\d[\d -]{8,}\d|@|https?:/, 'no phone numbers, emails or links');
});

test('the order of things follows a reason', () => {
  // A visitor's own path through MYLawatan. The vendor side is what they never see, so it is last.
  assert.deepEqual(
    findFeatured('mylawatan').images.map((image) => image.src.split('/').pop()),
    ['home', 'map', 'event', 'outlet', 'vendor-portal'].map((name) => `mylawatan-${name}.webp`)
  );
  // The order a product is built, most used skill first
  assert.deepEqual(SKILL_GROUPS.map((group) => group.title), ['Web', 'Mobile', 'Backend', 'AI', 'Testing']);
  for (const { title, skills } of SKILL_GROUPS) {
    const counts = skills.map((skill) => skill.projects.length);
    assert.deepEqual(counts, [...counts].sort((a, b) => b - a), title);
  }
  // Skills sums up every project, so it comes after all of them
  const app = read('src', 'App.tsx');
  assert.ok(app.indexOf('<AlsoBuilt />') < app.indexOf('<SkillsSection />'));
});

test('scroll observers trust the newest entry, so a busy page never leaves a title hidden', () => {
  for (const file of ['src/components/SceneStage.tsx', 'src/components/ProjectVideo.tsx']) {
    assert.doesNotMatch(read(...file.split('/')), /entries\[0\]/, file);
  }
});
