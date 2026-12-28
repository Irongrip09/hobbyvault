// Screenshot helper: captures the app at phone (390x844) and desktop (1280x800).
// Usage: node scripts/screenshot.mjs <label> [baseUrl]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const label = process.argv[2] ?? 'shot';
const base = process.argv[3] ?? 'http://localhost:5173/';

const browser = await chromium.launch();
mkdirSync('screenshots', { recursive: true });
for (const [name, vp] of /** @type {const} */ ([
  ['phone', { width: 390, height: 844 }],
  ['desktop', { width: 1280, height: 800 }],
])) {
  const page = await browser.newPage({ viewport: vp });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  const svgCount = await page.locator('svg').count();
  await page.screenshot({ path: `screenshots/${label}-${name}.png`, fullPage: true });
  console.log(`${label}-${name}: svgs=${svgCount} pageerrors=${errors.length}${errors.length ? ' :: ' + errors.join(' | ') : ''}`);
  await page.close();
}
await browser.close();
