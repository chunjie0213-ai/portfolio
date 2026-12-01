import { test, expect, expectClean, url, waitWebglReady } from './helpers';

const mirror = '#avatar-mirror';

test.describe('desktop features', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'desktop-only interactions');
  });

  test('i18n: EN ↔ 简体中文 switches the whole page live and persists', async ({ page, problems }, testInfo) => {
    await page.goto(url(testInfo, '/'));
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.getByTestId('lang-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans');
    await expect(page.getByText('全栈与 Applied AI 工程师')).toBeVisible();
    await expect(page.getByText('五个项目，', { exact: true })).toBeVisible();
    // A case page in Chinese: overlay prose, untouched facts.
    await page.goto(url(testInfo, '/work/obesity-prediction'));
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans');
    await expect(page.getByText('接下来我会处理的局限')).toBeVisible();
    await expect(page.getByTestId('key-result')).toContainText('87.23% RF');
    // No English UI chrome leaks into the zh page (labels come from the dictionary).
    const leaks = await page.evaluate(() => {
      const labels = ['Overview', 'Engineering strengths', 'Trade-offs & limits', 'Real screens', 'Next project'];
      return labels.filter((l) => document.body.innerText.includes(l));
    });
    expect(leaks).toEqual([]);
    await page.getByTestId('lang-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByText('Limits I would address next')).toBeVisible();
    expectClean(problems);
  });

  test('audio: muted by default, no AudioContext until the toggle, headphones pose when on', async ({ page, problems }, testInfo) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __audioCtx: number; __audioState: string; AudioContext: typeof AudioContext };
      w.__audioCtx = 0;
      w.__audioState = 'none';
      const Original = w.AudioContext;
      w.AudioContext = class extends Original {
        constructor(opts?: AudioContextOptions) {
          super(opts);
          w.__audioCtx++;
          this.addEventListener('statechange', () => (w.__audioState = this.state));
        }
      } as typeof AudioContext;
    });
    await page.goto(url(testInfo, '/'));
    await page.waitForTimeout(4500); // idle prefetch of the synth chunk happens; still no context
    await page.mouse.wheel(0, 1200);
    await page.getByTestId('work-row-truebites').hover();
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator('#avatar-mirror')).toHaveAttribute('data-avatar-state', 'idle');
    expect(await page.evaluate(() => (window as unknown as { __audioCtx: number }).__audioCtx)).toBe(0);
    const toggle = page.getByTestId('sound-toggle');
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate(() => (window as unknown as { __audioCtx: number }).__audioCtx)).toBe(1);
    await expect.poll(() => page.evaluate(() => (window as unknown as { __app: { getState(): { audioRunning: boolean } } }).__app.getState().audioRunning)).toBe(true);
    await expect(page.locator(mirror)).toHaveAttribute('data-avatar-state', 'headphones');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator(mirror)).not.toHaveAttribute('data-avatar-state', 'headphones');
    expectClean(problems);
  });

  test('avatar FSM: boot wave, section poses, palette thinking, click streak, copy celebrate', async ({ page, context, problems }, testInfo) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(url(testInfo, '/'));
    await expect(page.locator(mirror)).toHaveAttribute('data-avatar-state', 'welcome', { timeout: 10_000 });
    await expect(page.locator(mirror)).toHaveAttribute('data-avatar-state', 'idle', { timeout: 6_000 });

    await page.locator('#work').scrollIntoViewIfNeeded();
    await page.mouse.move(5, 5);
    await expect(page.locator(mirror)).toHaveAttribute('data-avatar-state', 'presenting');
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator(mirror)).toHaveAttribute('data-avatar-state', 'idle');

    await page.keyboard.press('ControlOrMeta+k');
    await expect(page.locator(mirror)).toHaveAttribute('data-avatar-state', 'thinking');
    await page.keyboard.press('Escape');
    await expect(page.locator(mirror)).toHaveAttribute('data-avatar-state', 'idle');

    const vb = (await page.getByTestId('figure-hit').boundingBox())!;
    // Four quick clicks (~150 ms apart, a human double-double-click pace).
    for (let i = 0; i < 4; i++) {
      await page.mouse.click(vb.x + vb.width * 0.5, vb.y + vb.height * 0.45);
      await page.waitForTimeout(150);
    }
    await expect(page.locator(mirror)).toHaveAttribute('data-avatar-state', 'celebrate');
    expect(await page.evaluate(() => (window as unknown as { __app: { getState(): { avatar: { eggs: number } } } }).__app.getState().avatar.eggs)).toBe(1);
    await expect(page.locator(mirror)).toHaveAttribute('data-avatar-state', 'idle', { timeout: 5_000 });

    await page.getByTestId('hero-copy-email').click();
    await expect(page.locator(mirror)).toHaveAttribute('data-avatar-state', 'celebrate');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('chunjie0213@gmail.com');
    await expect(page.getByRole('status')).toContainText('chunjie0213@gmail.com');
    expectClean(problems);
  });

  test('avatar FSM: 25 s without input → coffee (fake clock)', async ({ page, problems }, testInfo) => {
    await page.clock.install();
    await page.goto(url(testInfo, '/', 'view=quick'));
    await expect(page.locator('main h1')).toBeVisible();
    await page.clock.fastForward(4000);
    await expect(page.locator(mirror)).toHaveAttribute('data-avatar-state', 'idle');
    await page.clock.fastForward(27_000);
    await expect(page.locator(mirror)).toHaveAttribute('data-avatar-state', 'coffee');
    await page.mouse.move(300, 300);
    await page.mouse.move(320, 340);
    await expect(page.locator(mirror)).toHaveAttribute('data-avatar-state', 'idle');
    expectClean(problems);
  });

  test('⌘K palette: reach a project, then copy email, in a few keystrokes', async ({ page, problems }, testInfo) => {
    await page.goto(url(testInfo, '/'));
    await page.keyboard.press('ControlOrMeta+k');
    const palette = page.getByTestId('palette');
    await expect(palette).toBeVisible();
    await page.keyboard.type('lawatan');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/work\/mylawatan/);
    await expect(page.locator('main h1')).toHaveText('MYLawatan');
    await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe('H1');
    // Stack search: a tool name finds the project that uses it.
    await page.keyboard.press('ControlOrMeta+k');
    await page.keyboard.type('PostGIS');
    await expect(palette.getByRole('option').first()).toContainText('TrueBites');
    await page.keyboard.press('Escape');
    await expect(palette).toBeHidden();
    expectClean(problems);
  });

  test('quick view: palette command removes the 3D layer and keeps all content', async ({ page, problems }, testInfo) => {
    await page.goto(url(testInfo, '/'));
    await waitWebglReady(page);
    await expect(page.locator('canvas')).toHaveCount(1);
    await page.keyboard.press('ControlOrMeta+k');
    await page.keyboard.type('quick');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('quick-banner')).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(page.locator('html')).toHaveAttribute('data-webgl', 'off');
    await expect(page.getByTestId('work-row-hripcb-lab')).toBeVisible();
    // Deliberate teardown logs three's "Context Lost" notice; that is expected here only.
    problems.errors = problems.errors.filter((e) => !/context lost/i.test(e));
    expectClean(problems);
  });

  test('The Seam: hovering the right half opens the wireframe and flips the world to its engine side', async ({ page, problems }, testInfo) => {
    await page.goto(url(testInfo, '/'));
    await waitWebglReady(page);
    await expect.poll(() => page.evaluate(() => (window as unknown as { __app: { getState(): { bootDone: boolean } } }).__app.getState().bootDone)).toBe(true);
    await expect(page.locator(mirror)).toHaveAttribute('data-avatar-state', 'idle', { timeout: 6_000 });
    const box = (await page.getByTestId('figure-hit').boundingBox())!;
    const line = () => page.evaluate(() => (window as unknown as { __avatarSeam: number }).__avatarSeam);
    await page.mouse.move(5, 5);
    await expect.poll(line).toBeLessThan(0.52);
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await page.mouse.move(box.x + box.width * 0.62, box.y + box.height * 0.45, { steps: 4 });
    await expect.poll(line).toBeGreaterThan(0.6);
    await expect(page.locator('html')).toHaveAttribute('data-side', 'engine');
    await page.mouse.move(5, 5);
    await expect.poll(line).toBeLessThan(0.52);
    await expect(page.locator('html')).toHaveAttribute('data-side', 'toy');
    expectClean(problems);
  });

  test('3D figure: drag turns it all the way round, it holds, then faces you again', async ({ page, problems }, testInfo) => {
    await page.goto(url(testInfo, '/'));
    await waitWebglReady(page);
    const yaw = () => page.evaluate(() => (window as unknown as { __avatarYaw: number }).__avatarYaw);
    await expect.poll(yaw).toBeDefined();
    const box = (await page.getByTestId('figure-hit').boundingBox())!;
    const y = box.y + box.height * 0.6;
    await page.mouse.move(box.x + box.width * 0.2, y);
    await page.mouse.down();
    for (let i = 1; i <= 20; i++) await page.mouse.move(box.x + box.width * 0.2 + i * 26, y);
    await expect.poll(yaw).toBeGreaterThan(1.8); // past a quarter turn: its side and back are real geometry now
    await page.mouse.up();
    await page.mouse.move(5, 5);
    await page.waitForTimeout(700);
    expect(await yaw()).toBeGreaterThan(1.2); // it stays turned for a moment
    await expect.poll(yaw, { timeout: 9_000 }).toBeLessThan(0.2); // then faces the visitor again
    expectClean(problems);
  });

  test('webgl: the world stays within its draw-call and texture budget', async ({ page, problems }, testInfo) => {
    await page.goto(url(testInfo, '/'));
    await waitWebglReady(page);
    await page.waitForTimeout(2500); // first perf sample
    const perf = await page.evaluate(() => (window as unknown as { __perf: { calls: number; textures: number } }).__perf);
    expect(perf.calls).toBeGreaterThan(0);
    expect(perf.calls).toBeLessThanOrEqual(60);
    // avatar pose + wireframe + depth maps (projects are CSS 3D now, not textures)
    expect(perf.textures).toBeLessThanOrEqual(10);
    expectClean(problems);
  });

  test('WebGL context loss: falls back to DOM (no blank page) and recovers on restore', async ({ page, problems }, testInfo) => {
    await page.goto(url(testInfo, '/'));
    await waitWebglReady(page);
    await expect(page.locator('html')).toHaveAttribute('data-webgl-guard', 'on');
    await page.evaluate(() => {
      const c = document.querySelector('canvas')!;
      const gl = c.getContext('webgl2')!;
      const ext = gl.getExtension('WEBGL_lose_context')!;
      (window as unknown as { __lose: WEBGL_lose_context }).__lose = ext;
      ext.loseContext();
    });
    await expect(page.locator('html')).toHaveAttribute('data-webgl', 'lost');
    await expect(page.locator('.hero-fallback')).toHaveAttribute('data-gl-ready', 'false');
    await expect(page.locator(mirror)).toBeVisible();
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bg).toBe('rgb(236, 232, 224)'); // bone page, never blank white/black
    await page.evaluate(() => (window as unknown as { __lose: WEBGL_lose_context }).__lose.restoreContext());
    await waitWebglReady(page);
    await expect(page.locator('.hero-fallback')).toHaveAttribute('data-gl-ready', 'true', { timeout: 20_000 });
    problems.errors = problems.errors.filter((e) => !/context lost|CONTEXT_LOST/i.test(e));
    expectClean(problems);
  });

  test('About introduces Chun Jie with real profile facts and his owned projects', async ({ page, problems }, testInfo) => {
    await page.goto(url(testInfo, '/about'));
    await expect(page.locator('main h1')).toHaveText("I'm Tan Chun Jie.");
    await expect(page.locator('.about-facts')).toContainText('November 2027');
    await expect(page.locator('.about-facts')).toContainText('Kuala Lumpur');
    const owned = page.locator('.about-list').first().locator('a');
    await expect(owned).toHaveCount(4);
    await owned.first().click();
    await expect(page).toHaveURL(/\/work\/mylawatan/);
    // The heading receives focus after navigation but shows no focus box.
    const outline = await page.evaluate(() => getComputedStyle(document.querySelector('main h1')!).outlineStyle);
    expect(outline).toBe('none');
    expectClean(problems);
  });

  test('engine panel easter egg: typing "debug" opens it', async ({ page, problems }, testInfo) => {
    await page.goto(url(testInfo, '/'));
    await page.locator('body').click({ position: { x: 5, y: 300 } });
    await page.keyboard.type('debug');
    await expect(page.getByTestId('engine-panel')).toBeVisible();
    expectClean(problems);
  });
});

test('masthead reads in order: one line on wide screens, left-aligned lines on phones', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'no-webgl', 'layout only');
  await page.goto(url(testInfo, '/'));
  await expect(page.locator('main h1')).toHaveAccessibleName('Tan Chun Jie');
  const lines = await page.locator('.mega-name__line').evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return { left: Math.round(r.left), right: Math.round(r.right), text: (e.textContent ?? '').toUpperCase() };
    })
  );
  const vw = await page.evaluate(() => innerWidth);
  if (testInfo.project.name === 'desktop') {
    expect(lines.map((l) => l.text)).toEqual(['TAN CHUN JIE'.replace(/ /g, '')]);
  } else {
    expect(lines.map((l) => l.text)).toEqual(['TANCHUN', 'JIE']);
    expect(Math.abs(lines[0].left - lines[1].left)).toBeLessThanOrEqual(2); // same left edge, no stagger
  }
  for (const l of lines) expect(l.right).toBeLessThanOrEqual(vw);
});

test('keyboard: skip link moves focus into main; content comes before the scene rail', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop keyboard');
  await page.goto(url(testInfo, '/', 'view=quick'));
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  // After the top bar, the next stops are the hero actions, not the 12 rail links.
  const order: string[] = [];
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    order.push(await page.evaluate(() => (document.activeElement as HTMLElement).innerText.trim()));
  }
  expect(order).toContain('View the work');
  expect(order.findIndex((t) => t === 'View the work')).toBeLessThan(order.findIndex((t) => /MYLawatan/.test(t)) === -1 ? 99 : order.findIndex((t) => /MYLawatan/.test(t)));
  // Every "Open case" link names its project for screen readers.
  const names = await page.getByTestId(/work-row-/).evaluateAll((els) => els.map((e) => (e as HTMLElement).innerText.replace(/\s+/g, ' ').trim()));
  expect(names).toHaveLength(9);
  for (const n of names) expect(n).toMatch(/Open case\s*:\s*\S/);
});

test('big bang: scrolling takes a project apart, explains it, then rebuilds a laptop with a keyboard', async ({ page, problems }, testInfo) => {
  test.skip(testInfo.project.name === 'no-webgl', 'same CSS 3D path as desktop');
  await page.goto(url(testInfo, '/'));
  const track = page.getByTestId('bigbang-mylawatan');
  const pin = track.locator('.bb-pin');
  const { top, span } = await track.evaluate((el) => ({ top: el.getBoundingClientRect().top + scrollY, span: el.offsetHeight - innerHeight }));
  // Real text only: every principle card must quote the project's own points.
  const story = (await track.locator('.bb-pin > .sr-only').innerText()).replace(/\s+/g, ' ');
  const seen: string[] = [];
  let hotLegend = false;
  const titles = new Set<string>();
  for (let i = 0; i <= 48; i++) {
    await page.evaluate((y) => window.scrollTo(0, y), top + (span * i) / 48);
    await page.waitForTimeout(110);
    const ph = (await pin.getAttribute('data-phase')) ?? '';
    if (seen.at(-1) !== ph) seen.push(ph);
    if (ph === 'flow' && (await track.locator('.bb-legend .is-hot').count())) hotLegend = true;
    if (ph === 'principle') {
      const t = await track.locator('.bb-card__title').allInnerTexts();
      t.forEach((x) => titles.add(x.trim()));
    }
  }
  expect(seen).toEqual(['demo', 'dive', 'bang', 'flow', 'principle', 'assemble', 'done']);
  expect(hotLegend, 'the packet lights each flow step in the legend').toBe(true);
  expect(titles.size).toBeGreaterThanOrEqual(2);
  for (const t of titles) expect(story).toContain(t);
  // The finished laptop: an opaque base with a full keyboard and a trackpad.
  await page.waitForTimeout(900);
  await expect(pin).toHaveAttribute('data-phase', 'done');
  const base = track.locator('.bb-base');
  await expect.poll(() => base.evaluate((el) => Number(getComputedStyle(el).opacity))).toBeGreaterThan(0.9);
  expect(await base.locator('.bb-kbd i').count()).toBeGreaterThan(70);
  await expect(base.locator('.bb-trackpad')).toBeAttached();
  expectClean(problems);
});

test('big bang: clicking a layer pulls it out and shows what it receives and hands on', async ({ page, problems }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'pointer interaction');
  await page.goto(url(testInfo, '/'));
  const track = page.getByTestId('bigbang-mylawatan');
  const { top, span } = await track.evaluate((el) => ({ top: el.getBoundingClientRect().top + scrollY, span: el.offsetHeight - innerHeight }));
  const pin = track.locator('.bb-pin');
  for (let f = 0.3; f < 0.5; f += 0.02) {
    await page.evaluate((y) => window.scrollTo(0, y), top + span * f);
    await page.waitForTimeout(150);
    if ((await pin.getAttribute('data-phase')) === 'flow') break;
  }
  await expect(pin).toHaveAttribute('data-phase', 'flow');
  await page.waitForTimeout(600);
  await track.locator('.bb-legend button').nth(2).click();
  const card = track.locator('.bb-card--layer');
  await expect(card).toContainText('Staff @zxing Scanner');
  await expect(card).toContainText('Signed Stall QR Pass'); // receives from the real step before
  await expect(card).toContainText('Supabase RLS Lock'); // hands to the real step after
  await expect(track.locator('.bb-slab').nth(2)).toHaveClass(/is-picked/);
  await track.locator('.bb-card__close').click(); // put it back
  await expect(card).toHaveCount(0);
  expectClean(problems);
});

test('case page: the device tilts, steps in on click, flips real screens, Esc steps back', async ({ page, problems }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'pointer interaction');
  await page.goto(url(testInfo, '/work/mylawatan'));
  const demo = page.getByTestId('device-mylawatan');
  await expect(page.locator('[data-testid^="bigbang-"]')).toHaveCount(0); // the home effect stays on home
  await demo.scrollIntoViewIfNeeded();
  // the laptop is whole: keyboard + trackpad, screen shows the real demo video
  expect(await demo.locator('.bb-kbd i').count()).toBeGreaterThan(70);
  await expect(demo.locator('.dv-media video')).toHaveAttribute('src', '/demos/mylawatan.mp4');
  await demo.locator('.dv-hit').click();
  await expect(demo).toHaveAttribute('data-zoom', 'true');
  const thumbs = demo.locator('.dv-thumb');
  expect(await thumbs.count()).toBeGreaterThanOrEqual(3);
  await thumbs.nth(2).click();
  await expect(thumbs.nth(2)).toHaveAttribute('aria-pressed', 'true');
  await expect(demo.locator('.dv-media img')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(demo).toHaveAttribute('data-zoom', 'false');
  expectClean(problems);
});

test('home shows the five lead projects as stages; the rest sit in one list', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'content check');
  await page.goto(url(testInfo, '/'));
  await expect(page.locator('[data-testid^="bigbang-"]')).toHaveCount(5);
  await expect(page.locator('#more a[data-testid^="work-row-"]')).toHaveCount(4);
});

test('phones: the top-bar button is a Menu that reaches every page', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'mobile only');
  await page.goto(url(testInfo, '/'));
  await expect(page.getByTestId('palette-trigger')).toContainText('Menu');
  await page.getByTestId('palette-trigger').tap();
  for (const label of ['About', 'All projects', 'Contact', 'Stack']) {
    await expect(page.getByTestId('palette').getByRole('option', { name: new RegExp('^' + label) })).toHaveCount(1);
  }
});

test('stack lists each tool once (Supabase counts all three projects)', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'content check');
  await page.goto(url(testInfo, '/', 'view=quick'));
  const tools = await page.locator('.tool').evaluateAll((els) => els.map((e) => (e.firstChild?.textContent ?? '').trim()));
  expect(new Set(tools).size).toBe(tools.length);
  expect(tools).not.toContain('Supabase PostGIS');
  expect(tools).not.toContain('Groq LLM');
  await expect(page.locator('.tool', { hasText: /^Supabase/ }).locator('sup')).toHaveText('3');
});

test.describe('fallbacks', () => {
  test('no WebGL: static tier, DOM avatar and screenshots carry the page', async ({ page, problems }, testInfo) => {
    test.skip(testInfo.project.name !== 'no-webgl', 'no-webgl project only');
    await page.goto(url(testInfo, '/'));
    await page.waitForTimeout(1500);
    await expect(page.locator('html')).toHaveAttribute('data-webgl', 'off');
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(page.locator(mirror)).toBeVisible();
    // No 3D render-in to wait for: the name shows at full weight straight away.
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.mega-name__ch')!).fontWeight)).toBe('820');
    await page.goto(url(testInfo, '/work/tarumt-library'));
    await expect(page.getByTestId('device-tarumt-library').locator('.dv-media img')).toBeVisible();
    expectClean(problems);
  });

  test('mobile: touch layout, palette reachable, sound toggle works', async ({ page, problems }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'mobile project only');
    await page.goto(url(testInfo, '/'));
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('#avatar-mirror')).toBeAttached();
    await page.getByTestId('palette-trigger').tap();
    await expect(page.getByTestId('palette')).toBeVisible();
    await page.keyboard.type('chatbot');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/work\/tarumt-chatbot/);
    await page.getByTestId('sound-toggle').tap();
    await expect(page.getByTestId('sound-toggle')).toHaveAttribute('aria-pressed', 'true');
    expectClean(problems);
  });
});
