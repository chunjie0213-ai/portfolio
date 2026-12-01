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
    await expect(page.getByText('九个项目。', { exact: true })).toBeVisible();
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
    await expect(page.locator(mirror)).toHaveAttribute('data-avatar-state', 'surprised');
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
    const line = () =>
      page.evaluate(() => {
        const t = (window as unknown as { __three: { scene: { traverse(cb: (o: { material?: { uniforms?: { uLine?: { value: number } } } }) => void): void } } }).__three;
        let v = -1;
        t.scene.traverse((o) => {
          if (o.material?.uniforms?.uLine) v = o.material.uniforms.uLine.value;
        });
        return v;
      });
    await page.mouse.move(5, 5);
    await expect.poll(line).toBeLessThan(0.52);
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await page.mouse.move(box.x + box.width * 0.88, box.y + box.height * 0.45, { steps: 4 });
    await expect.poll(line).toBeGreaterThan(0.6);
    await expect(page.locator('html')).toHaveAttribute('data-side', 'engine');
    await page.mouse.move(5, 5);
    await expect.poll(line).toBeLessThan(0.52);
    await expect(page.locator('html')).toHaveAttribute('data-side', 'toy');
    expectClean(problems);
  });

  test('stage: guard moment plays, hover-linked flow, draw calls within budget', async ({ page, problems }, testInfo) => {
    await page.goto(url(testInfo, '/work/hripcb-lab'));
    await waitWebglReady(page);
    await expect(page.getByTestId('stage-slot')).toHaveAttribute('data-gl-ready', 'true');
    await page.waitForTimeout(2500); // guard moment + first perf sample (stage in view)
    const perf = await page.evaluate(() => (window as unknown as { __perf: { calls: number; textures: number } }).__perf);
    expect(perf.calls).toBeGreaterThan(5);
    expect(perf.calls).toBeLessThanOrEqual(60);
    // avatar pose + wireframe + depth maps + stage screen + up to 2 exploded real screenshots
    expect(perf.textures).toBeLessThanOrEqual(10);
    await page.getByTestId('flow').locator('li').nth(2).hover();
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

  test('About: the seam slider drives the shader line (keyboard accessible)', async ({ page, problems }, testInfo) => {
    await page.goto(url(testInfo, '/about'));
    await waitWebglReady(page);
    await expect(page.locator(mirror)).toHaveAttribute('data-avatar-state', 'idle', { timeout: 8_000 });
    const range = page.getByTestId('seam-range');
    await range.focus();
    await range.fill('85');
    const line = () =>
      page.evaluate(() => {
        const t = (window as unknown as { __three: { scene: { traverse(cb: (o: { material?: { uniforms?: { uLine?: { value: number } } } }) => void): void } } }).__three;
        let v = -1;
        t.scene.traverse((o) => {
          if (o.material?.uniforms?.uLine) v = o.material.uniforms.uLine.value;
        });
        return v;
      });
    await expect.poll(line).toBeGreaterThan(0.8);
    await page.keyboard.press('Home');
    await expect.poll(line).toBeLessThan(0.52);
    expectClean(problems);
  });

  test('home world: scrolling flies the camera through the scenes and switches the colour side', async ({ page, problems }, testInfo) => {
    await page.goto(url(testInfo, '/'));
    await waitWebglReady(page);
    await expect(page.locator('html')).toHaveAttribute('data-side', 'toy');
    const f = () => page.evaluate(() => {
      const t = (window as unknown as { __three: { camera: { position: { x: number } } } }).__three;
      return t.camera.position.x;
    });
    const x0 = await f();
    await page.locator('#p-hripcb-lab').scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 200));
    await expect(page.locator('html')).toHaveAttribute('data-side', 'engine');
    await expect.poll(f, { timeout: 8_000 }).toBeGreaterThan(x0 + 5);
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await expect(page.locator('html')).toHaveAttribute('data-side', 'signal');
    await page.locator('#stack').scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 300));
    await expect(page.locator('html')).toHaveAttribute('data-side', 'toy');
    await expect(page.locator('#avatar-mirror')).toHaveAttribute('data-avatar-state', 'thinking');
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
    await page.goto(url(testInfo, '/work/mylawatan'));
    await expect(page.getByTestId('stage-slot').locator('img')).toBeVisible();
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
