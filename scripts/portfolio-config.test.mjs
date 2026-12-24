import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const configPath = path.join(rootDir, 'src', 'data', 'portfolio.config.ts');
const hudPath = path.join(rootDir, 'src', 'components', 'showcases', 'HripcbYoloHud.tsx');
const iphonePath = path.join(rootDir, 'src', 'components', 'showcases', 'MySumberIphoneShowcase.tsx');
const configSource = fs.readFileSync(configPath, 'utf8');
const combinedSource =
  configSource +
  '\n' +
  fs.readFileSync(hudPath, 'utf8') +
  '\n' +
  fs.readFileSync(iphonePath, 'utf8');

function isSandboxHost(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname.toLowerCase();
    return (
      host.endsWith('.streamlit.app') ||
      host === 'share.streamlit.io' ||
      (host.includes('huggingface.co') && pathname.startsWith('/spaces/'))
    );
  } catch {
    return false;
  }
}

test('sandbox host detection distinguishes Streamlit & HF Spaces from always-on hosts', () => {
  assert.equal(isSandboxHost('https://hripcb-lab.streamlit.app'), true);
  assert.equal(isSandboxHost('https://share.streamlit.io/chunjie0213-ai/app'), true);
  assert.equal(isSandboxHost('https://huggingface.co/spaces/chunjie0213-ai/chatbot'), true);
  assert.equal(isSandboxHost('https://true-bites-eta.vercel.app'), false);
  assert.equal(isSandboxHost(undefined), false);
});

test('all real project screenshots referenced in portfolio.config.ts exist on disk with valid byte sizes', () => {
  const expectedProjectScreens = [
    'mylawatan-landing.webp',
    'mylawatan-events-live.webp',
    'mylawatan-vendor-overview.webp',
    'mylawatan-vendor-scanner.webp',
    'hripcb-pcb-raw.webp',
    'hripcb-pcb-yolo-real.webp',
    'hripcb-streamlit.webp',
    'mysumber-customer.webp',
    'mysumber-usage.webp',
    'mysumber-admin.webp',
    'mysumber-inventory.webp',
    'constructguard-dashboard.webp',
    'constructguard-view2.webp',
    'truebites-discovery.webp',
    'truebites-map.webp',
    'truebites-admin.webp',
    'chatbot-desktop-ui.webp',
    'obesity-lumina-ui.webp',
    'obesity-results-live.webp',
    'library-cli-real.webp',
    'library-borrows-real.webp',
    'homez-storefront.webp',
    'homez-home.webp',
  ];
  for (const file of expectedProjectScreens) {
    const full = path.join(rootDir, 'public', 'projects', file);
    assert.ok(fs.existsSync(full), `Missing real project screenshot: ${file}`);
    assert.ok(fs.statSync(full).size > 5000, `Project screenshot too small: ${file}`);
    assert.ok(
      combinedSource.includes(`/projects/${file}`),
      `Source missing reference to /projects/${file}`
    );
  }
});

test('all 7 real auto-playing MP4 demo videos exist in public/demos/ and are wired into portfolio.config.ts', () => {
  const expectedDemos = [
    'mylawatan.mp4',
    'hripcb-lab.mp4',
    'mysumber.mp4',
    'ecosec-constructguard.mp4',
    'truebites.mp4',
    'obesity-prediction.mp4',
    'homez-ecommerce.mp4',
  ];
  for (const demo of expectedDemos) {
    const full = path.join(rootDir, 'public', 'demos', demo);
    assert.ok(fs.existsSync(full), `Missing real demo video: ${demo}`);
    assert.ok(fs.statSync(full).size > 50000, `Demo video too small: ${demo}`);
    assert.ok(
      configSource.includes(`/demos/${demo}`),
      `Config missing reference to /demos/${demo}`
    );
  }
});

test('zero benchmark bar/line chart filler images are referenced in portfolio.config.ts', () => {
  assert.equal(
    configSource.includes('chatbot-overfitting.webp'),
    false,
    'Benchmark chart chatbot-overfitting.webp must not be used in portfolio showcases'
  );
  assert.equal(
    configSource.includes('obesity-probabilities.webp'),
    false,
    'Probability bar chart obesity-probabilities.webp must not be used in portfolio showcases'
  );
});

test('humanizer audit: zero blacklisted AI cliché phrases in portfolio config', () => {
  const blacklisted = [
    "let's build something exceptional",
    'delve into',
    'cutting-edge',
    'seamless synergy',
    'robust solution',
    'revolutionize',
    'passionate about crafting',
    'holistic',
    'empower',
  ];

  const lowerConfig = configSource.toLowerCase();
  for (const phrase of blacklisted) {
    assert.equal(
      lowerConfig.includes(phrase),
      false,
      `Found blacklisted AI phrase "${phrase}" in portfolio.config.ts`
    );
  }
});

test('all 9 projects declare explicit formFactor, slides, metricAnchor, architecturePoints, and architectureFlow', () => {
  const formFactors = [
    "formFactor: 'web-portal'",
    "formFactor: 'yolo-hud'",
    "formFactor: 'iphone-3d'",
    "formFactor: 'ai-chat'",
    "formFactor: 'ml-predictor'",
    "formFactor: 'cli-terminal'",
  ];
  for (const ff of formFactors) {
    assert.ok(configSource.includes(ff), `Missing ${ff} in portfolio.config.ts`);
  }
  const slidesMatches = configSource.match(/slides:\s*\[/g) ?? [];
  assert.equal(slidesMatches.length, 9, 'Expected all 9 projects to declare slides arrays');
  const metricMatches = configSource.match(/metricAnchor:\s*\{/g) ?? [];
  assert.equal(metricMatches.length, 9, 'Expected all 9 projects to have metricAnchor objects');
  const pointsMatches = configSource.match(/architecturePoints:\s*\[/g) ?? [];
  assert.equal(pointsMatches.length, 9, 'Expected all 9 projects to have architecturePoints arrays');
  const flowMatches = configSource.match(/architectureFlow:\s*\[/g) ?? [];
  assert.equal(flowMatches.length, 9, 'Expected all 9 projects to have architectureFlow arrays');
});

test('all 4 capability pillars define featuredProjectSlugs and concise descriptions (<= 12 words)', () => {
  const featuredMatches = configSource.match(/featuredProjectSlugs:\s*\[/g) ?? [];
  assert.equal(featuredMatches.length, 4, 'Expected all 4 capability pillars to declare featuredProjectSlugs');

  const strataBlock = configSource.slice(configSource.indexOf('export const CAPABILITY_STRATA'));
  const descMatches = [...strataBlock.matchAll(/description:\s*'([^']+)'/g)];
  assert.equal(descMatches.length, 4, 'Expected 4 capability descriptions');
  for (const [, desc] of descMatches) {
    const words = desc.trim().split(/\s+/).length;
    assert.ok(words <= 12, `Capability description exceeds 12 words (${words}): "${desc}"`);
  }
});

test('no project slider duplicates a video poster as an adjacent static image slide', () => {
  const projectBlocks = configSource.split(/\n  \{\n    repoName:/).slice(1);
  assert.equal(projectBlocks.length, 9, 'Expected 9 project blocks');
  for (const block of projectBlocks) {
    const slidesIdx = block.indexOf('slides:');
    assert.ok(slidesIdx !== -1, 'Missing slides block');
    const slidesStr = block.slice(slidesIdx, block.indexOf('repoUrl:', slidesIdx));
    const posters = [...slidesStr.matchAll(/poster:\s*'([^']+)'/g)].map((m) => m[1]);
    const imageSrcs = [...slidesStr.matchAll(/kind:\s*'image',\s*src:\s*'([^']+)'/g)].map((m) => m[1]);
    for (const img of imageSrcs) {
      assert.equal(
        posters.includes(img),
        false,
        `Duplicate slide detected: image "${img}" already used as video poster in same slider`
      );
    }
    assert.equal(
      new Set(imageSrcs).size,
      imageSrcs.length,
      `Duplicate image slide srcs found in slider: ${imageSrcs.join(', ')}`
    );
  }
});

test('PROFILE_CONFIG removes Resume links and declares complete Contact Hub & Jun-Nov 2027 internship details', () => {
  assert.equal(configSource.includes('resumePdfPath'), false, 'Legacy resumePdfPath must be removed');
  assert.equal(
    fs.existsSync(path.join(rootDir, 'public', 'TanChunJie-Resume.pdf')),
    false,
    'Legacy public/TanChunJie-Resume.pdf must be deleted'
  );
  assert.ok(configSource.includes("internshipWindow: 'Jun to Nov 2027'"), 'Expected Jun to Nov 2027 internshipWindow');
  assert.ok(configSource.includes("internshipWindowShort: 'Jun - Nov 2027'"), 'Expected Jun - Nov 2027 internshipWindowShort');
  assert.ok(
    configSource.includes("internshipDuration: '5-Month Internship (Jun to Nov 2027)'"),
    'Expected 5-Month Internship (Jun to Nov 2027)'
  );
  assert.equal(/mid-may|may to nov|may - nov/i.test(configSource), false, 'Stale May internship dates found in portfolio.config.ts');
  assert.equal(/qa automation/i.test(configSource), false, 'QA Automation should be removed from targetRoles');
  assert.ok(configSource.includes("phoneDisplay: '+60 14-388 2368'"), 'Missing formatted phoneDisplay');
  assert.ok(configSource.includes("phoneHref: 'tel:+60143882368'"), 'Missing tel: phoneHref');
  assert.ok(
    configSource.includes("linkedinUrl: 'https://www.linkedin.com/in/tanchunjie-profile'"),
    'Missing LinkedIn URL'
  );

  const footerSrc = fs.readFileSync(path.join(rootDir, 'src', 'components', 'CurtainFooter.tsx'), 'utf8');
  const paletteSrc = fs.readFileSync(path.join(rootDir, 'src', 'components', 'CommandPalette.tsx'), 'utf8');
  assert.equal(footerSrc.includes('Resume'), false, 'CurtainFooter must not reference Resume');
  assert.equal(paletteSrc.includes('Download Resume'), false, 'CommandPalette must not reference Download Resume');
});

test('src/data/contributors.json covers all 9 projects with real verified contributor profiles and hides commit counts', () => {
  const contribPath = path.join(rootDir, 'src', 'data', 'contributors.json');
  const badgeSrc = fs.readFileSync(path.join(rootDir, 'src', 'components', 'ContributorsBadge.tsx'), 'utf8');
  assert.ok(fs.existsSync(contribPath), 'Missing src/data/contributors.json');
  assert.equal(/\bcommits?\b/i.test(badgeSrc), false, 'ContributorsBadge.tsx must not render commit counts');
  const contributors = JSON.parse(fs.readFileSync(contribPath, 'utf8'));
  const slugs = [...configSource.matchAll(/slug:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.equal(slugs.length, 9, 'Expected 9 slugs in portfolio.config.ts');

  for (const slug of slugs) {
    const entry = contributors[slug];
    assert.ok(entry, `Missing contributors entry for slug: ${slug}`);
    assert.ok(Array.isArray(entry.contributors) && entry.contributors.length >= 1, `No contributors for ${slug}`);
    assert.equal(entry.contributors[0].isOwner, true, `Portfolio owner should appear first for ${slug}`);
    for (const c of entry.contributors) {
      assert.ok(c.login && c.avatarUrl.startsWith('https://') && c.htmlUrl.startsWith('https://github.com/'));
      assert.equal('commits' in c, false, `Commit count should not be stored for ${slug}/${c.login}`);
    }
  }
  assert.equal(contributors['mylawatan'].contributors[0].role, 'Team Lead · Vendor & Outlet Owner');
  assert.equal(/qa lead/i.test(configSource), false, 'Stale QA Lead role found in portfolio.config.ts');
  assert.equal(contributors['tarumt-chatbot'].isSolo, true, 'Chatbot should be marked Solo');
  assert.equal(contributors['tarumt-chatbot'].contributors.length, 1, 'Chatbot should have 1 contributor');
});

test('all 4 local Lottie JSON domain animations exist and parse cleanly', () => {
  const files = ['frontend-grid.json', 'fullstack-orbit.json', 'security-shield.json', 'ai-vision.json'];
  for (const file of files) {
    const full = path.join(rootDir, 'src', 'assets', 'lottie', file);
    assert.ok(fs.existsSync(full), `Missing Lottie JSON: ${file}`);
    const parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
    assert.ok(Array.isArray(parsed.layers) && parsed.layers.length >= 1, `Invalid Lottie layers in ${file}`);
  }
});

test('obesity-level-prediction reports the source accuracy table and names the scikit-learn model correctly', () => {
  const obStart = configSource.indexOf("slug: 'obesity-prediction'");
  const libStart = configSource.indexOf("slug: 'tarumt-library'");
  const obBlock = configSource.slice(obStart, libStart);
  assert.ok(obBlock.includes('Gradient Boosting 84.16%'), 'Expected Gradient Boosting 84.16% in obesity-prediction');
  assert.ok(obBlock.includes('86.52%'), 'Expected verified LightGBM 86.52% in obesity-prediction');
  assert.equal(obBlock.includes('85.34%'), false, 'Stale 85.34% figure still present in obesity-prediction');
  assert.equal(
    /primaryStack:[^\n]*XGBoost/.test(obBlock),
    false,
    'The project uses scikit-learn GradientBoostingClassifier, not the XGBoost library'
  );
});

test('claims with no support in the project code stay out of the portfolio', () => {
  const unsupported = [
    /PostGIS/,
    /Framer Motion/,
    /sub-\d+ms|~\d+ms/,
    /zero java\.util/i,
    /zero double-redemption/i,
    /detects and throttles/i,
    /live cloud waste telemetry/i,
    /github\.com\/chunjie0213-ai\/MyWisata/,
  ];
  for (const pattern of unsupported) {
    assert.equal(pattern.test(configSource), false, `Unsupported claim found: ${pattern}`);
  }
  assert.ok(/simulated/i.test(configSource), 'ConstructGuard must be described as simulated');
});

test('mobile hardening: viewport-fit=cover, safe-area-inset-bottom, and webkit-playsinline are declared', () => {
  const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const footerSrc = fs.readFileSync(path.join(rootDir, 'src', 'components', 'CurtainFooter.tsx'), 'utf8');
  const videoFiles = [
    path.join(rootDir, 'src', 'components', 'showcases', 'RealScreenshotTabShowcase.tsx'),
    path.join(rootDir, 'src', 'components', 'showcases', 'MySumberIphoneShowcase.tsx'),
    path.join(rootDir, 'src', 'components', 'ProjectMediaSlider.tsx'),
  ];

  assert.ok(indexHtml.includes('viewport-fit=cover'), 'Missing viewport-fit=cover in index.html');
  assert.ok(footerSrc.includes('env(safe-area-inset-bottom)'), 'Missing safe-area-inset-bottom in CurtainFooter.tsx');
  for (const file of videoFiles) {
    const src = fs.readFileSync(file, 'utf8');
    assert.ok(src.includes('webkit-playsinline'), `Missing webkit-playsinline in ${path.basename(file)}`);
  }
});

test('release gate: all target="_blank" links enforce rel="noopener noreferrer"', () => {
  const srcRoot = path.join(rootDir, 'src');
  const tsxFiles = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.tsx')) tsxFiles.push(full);
    }
  }
  walk(srcRoot);

  for (const file of tsxFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const matches = [...content.matchAll(/target="_blank"[\s\S]{0,120}/g)];
    for (const m of matches) {
      assert.ok(
        m[0].includes('rel="noopener noreferrer"'),
        `Missing rel="noopener noreferrer" near target="_blank" in ${path.relative(rootDir, file)}`
      );
    }
  }
});

test('release gate: SPA deployment configs, SEO OG cover, Favicon, and asset hygiene pass', () => {
  const ogCoverPath = path.join(rootDir, 'public', 'og-cover.png');
  assert.ok(fs.existsSync(ogCoverPath), 'Missing public/og-cover.png');
  assert.ok(fs.statSync(ogCoverPath).size < 300_000, 'public/og-cover.png must be under 300 KB');
  assert.equal(fs.existsSync(path.join(rootDir, 'public', 'og-image.png')), false, 'Stale public/og-image.png must be deleted');
  assert.equal(fs.existsSync(path.join(rootDir, 'public', 'demos', '.gitkeep')), false, 'Unused .gitkeep must be deleted');

  const faviconPath = path.join(rootDir, 'public', 'favicon.svg');
  assert.ok(fs.existsSync(faviconPath), 'Missing public/favicon.svg');

  const redirectsPath = path.join(rootDir, 'public', '_redirects');
  assert.ok(fs.existsSync(redirectsPath), 'Missing public/_redirects');
  assert.equal(fs.readFileSync(redirectsPath, 'utf8').trim(), '/* /index.html 200');

  const vercelRaw = fs.readFileSync(path.join(rootDir, 'vercel.json'), 'utf8');
  assert.equal(vercelRaw.includes('Tan_Chun_Jie_Resume'), false, 'Stale Resume exclusion in vercel.json');
  assert.equal(vercelRaw.includes('og-image.png'), false, 'Stale og-image.png in vercel.json');
  assert.ok(vercelRaw.includes('projects/'), 'vercel.json rewrite must exclude projects/ static assets');
  assert.ok(vercelRaw.includes('_vercel/'), 'vercel.json rewrite must exclude _vercel/ analytics endpoint');
  assert.ok(vercelRaw.includes('og-cover'), 'vercel.json must configure og-cover.png');

  const gitignoreRaw = fs.readFileSync(path.join(rootDir, '.gitignore'), 'utf8');
  assert.ok(gitignoreRaw.includes('.vercel/'), '.gitignore must ignore .vercel/');

  const htmlRaw = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  assert.ok(htmlRaw.includes('https://tanchunjie.vercel.app/og-cover.png'), 'index.html must reference absolute HTTPS og-cover.png');
  assert.ok(htmlRaw.includes('property="og:url"'), 'index.html must declare og:url');
  assert.ok(htmlRaw.includes('/favicon.svg'), 'index.html must reference /favicon.svg');
  assert.equal(/\bMay\b/i.test(htmlRaw), false, 'index.html must use Jun - Nov 2027, not May');
});
