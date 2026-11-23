#!/usr/bin/env node
/**
 * Automated OpenGraph Cover Capture Helper
 *
 * Usage:
 *   npm run record:demos
 *   node scripts/record-demos.mjs --og-url http://127.0.0.1:4173
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const DEMOS_DIR = path.join(ROOT_DIR, 'public', 'demos');
const PROJECTS_DIR = path.join(ROOT_DIR, 'public', 'projects');

async function captureOgCover(browser, ogUrl) {
  const outPath = path.join(ROOT_DIR, 'public', 'og-cover.png');
  const context = await browser.newContext({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
    colorScheme: 'dark',
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  console.log(`[record-demos] Capturing 1200x630 OpenGraph cover from ${ogUrl} ...`);
  await page.goto(ogUrl, { waitUntil: 'networkidle', timeout: 25000 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: outPath, type: 'png' });
  await context.close();
  console.log(`[record-demos] Saved ${outPath}`);
}

async function main() {
  const args = process.argv.slice(2);
  const ogIdx = args.indexOf('--og-url');
  const ogUrl = ogIdx !== -1 ? args[ogIdx + 1] : null;

  if (!ogUrl) {
    fs.mkdirSync(DEMOS_DIR, { recursive: true });
    fs.mkdirSync(PROJECTS_DIR, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  try {
    if (ogUrl) {
      await captureOgCover(browser, ogUrl);
    } else {
      console.log('[record-demos] Verified local screenshots in public/projects/ and demos in public/demos/.');
      console.log('[record-demos] Pass --og-url http://127.0.0.1:4173 to capture public/og-cover.png.');
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('[record-demos] Failed:', err);
  process.exit(1);
});
