import { test, url, waitWebglReady } from './helpers';

/**
 * Review screenshots (not pixel baselines: SwiftShader output is not pixel-stable).
 * Saved to test-results/screens/<project>-<name>.png for a human/visual check.
 */
const SHOTS: [string, string][] = [
  ['home', '/'],
  ['home-zh', '/?lang=zh'],
  ['projects', '/projects'],
  ['about', '/about'],
  ['case-mylawatan', '/work/mylawatan'],
  ['case-mysumber', '/work/mysumber'],
  ['notfound', '/nope'],
];

for (const [name, path] of SHOTS) {
  test(`screenshot ${name}`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'no-webgl' && name !== 'home', 'one static shot is enough');
    await page.goto(url(testInfo, path));
    if (testInfo.project.name !== 'no-webgl') await waitWebglReady(page);
    await page.waitForTimeout(3800);
    await page.screenshot({ path: `test-results/screens/${testInfo.project.name}-${name}.png` });
    // Home and case pages are long scroll films (Big Bang tracks): viewport shots only, since a
    // full-page capture exceeds Chromium's texture limit. Other pages also get a full-page shot.
    if (!name.startsWith('home') && !name.startsWith('case')) {
      await page.screenshot({ path: `test-results/screens/${testInfo.project.name}-${name}-full.png`, fullPage: true, scale: 'css' });
    }
  });
}
