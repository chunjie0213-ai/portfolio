import { expect, test as base, type Page, type TestInfo } from '@playwright/test';

export const SLUGS = [
  'mylawatan',
  'hripcb-lab',
  'mysumber',
  'ecosec-constructguard',
  'truebites',
  'tarumt-chatbot',
  'obesity-prediction',
  'tarumt-library',
  'homez-ecommerce',
];

/** Desktop/mobile force WebGL on SwiftShader (otherwise it is demoted to the static tier). */
export function url(testInfo: TestInfo, path: string, extra = ''): string {
  const params = new URLSearchParams(extra);
  if (testInfo.project.name !== 'no-webgl') params.set('forceWebgl', '1');
  params.set('debug', '1');
  const q = params.toString();
  return q ? `${path}${path.includes('?') ? '&' : '?'}${q}` : path;
}

export interface Problems {
  errors: string[];
  badResponses: string[];
  failedRequests: string[];
}

/** Collects console errors, uncaught exceptions, ≥400 responses and failed requests. */
export const test = base.extend<{ problems: Problems }>({
  problems: async ({ page }, use) => {
    const problems: Problems = { errors: [], badResponses: [], failedRequests: [] };
    page.on('console', (m) => {
      if (m.type() === 'error') problems.errors.push(m.text());
      if (/context lost/i.test(m.text())) problems.errors.push(`[context] ${m.text()}`);
    });
    page.on('pageerror', (e) => problems.errors.push(`[pageerror] ${e.message}`));
    page.on('response', (r) => {
      if (r.status() >= 400) problems.badResponses.push(`${r.status()} ${r.url()}`);
    });
    page.on('requestfailed', (r) => {
      const reason = r.failure()?.errorText ?? '';
      // Media requests aborted by navigation are not failures.
      if (/ERR_ABORTED/.test(reason)) return;
      problems.failedRequests.push(`${reason} ${r.url()}`);
    });
    await use(problems);
  },
});

export function expectClean(problems: Problems) {
  expect(problems.errors, 'console errors / exceptions').toEqual([]);
  expect(problems.badResponses, 'HTTP ≥ 400').toEqual([]);
  expect(problems.failedRequests, 'failed requests').toEqual([]);
}

export async function expectNoHorizontalOverflow(page: Page) {
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(sw, 'page must not scroll horizontally').toBeLessThanOrEqual(iw);
}

/** Scrolls through the page so lazy images load, then asserts every image decoded. */
export async function expectAllImagesLoaded(page: Page) {
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.8;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForFunction(() => [...document.images].every((img) => img.complete), null, { timeout: 15_000 });
  const broken = await page.evaluate(() =>
    [...document.images].filter((img) => img.naturalWidth === 0).map((img) => img.currentSrc || img.src)
  );
  expect(broken, 'broken images').toEqual([]);
}

export async function waitWebglReady(page: Page) {
  await page.waitForFunction(() => document.documentElement.dataset.webgl === 'ready', null, { timeout: 20_000 });
}

export { expect };
