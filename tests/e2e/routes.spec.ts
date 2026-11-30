import { SLUGS, test, expect, expectAllImagesLoaded, expectClean, expectNoHorizontalOverflow, url } from './helpers';

const ROUTES = ['/', '/projects', '/archive', '/about', ...SLUGS.map((s) => `/work/${s}`), '/this-page-does-not-exist'];

for (const route of ROUTES) {
  test(`route ${route}: renders, no errors, no 404s, no overflow, all images load`, async ({ page, problems }, testInfo) => {
    const res = await page.goto(url(testInfo, route));
    expect(res?.status(), 'SPA rewrite serves index.html').toBe(200);
    await expect(page.locator('main h1').first()).toBeVisible();
    await expect(page).toHaveTitle(/Tan Chun Jie/);
    await expectNoHorizontalOverflow(page);
    await expectAllImagesLoaded(page);
    await expectNoHorizontalOverflow(page);

    if (route.startsWith('/work/')) {
      // Trade-offs: the stated trade-off plus three engineering notes on every project.
      await expect(page.getByTestId('tradeoffs')).toBeVisible();
      await expect(page.getByTestId('notes').locator('li')).toHaveCount(3);
      await expect(page.getByTestId('flow').locator('li')).toHaveCount(5);
      await expect(page.getByTestId('repo-link')).toHaveAttribute('href', /^https:\/\/github\.com\/chunjie0213-ai\//);
    }
    if (route === '/this-page-does-not-exist') {
      await expect(page.locator('#avatar-mirror')).toHaveAttribute('data-avatar-state', 'surprised');
    }
    await page.waitForTimeout(400);
    expectClean(problems);
  });
}

test('client-side navigation keeps the canvas alive and moves focus to the new h1', async ({ page, problems }, testInfo) => {
  await page.goto(url(testInfo, '/'));
  await page.getByTestId('work-row-mysumber').click();
  await expect(page).toHaveURL(/\/work\/mysumber/);
  await expect(page.locator('main h1')).toHaveText('mySumber');
  await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe('H1');
  await page.goBack();
  await expect(page).toHaveURL(/\/(\?|$)/);
  await expect(page.locator('main h1')).toBeVisible();
  expectClean(problems);
});
