// Renders the link-preview card (tools/og/card.html) to public/og/saransh-hasija.jpg.
//
//   node tools/og.mjs
//
// Requires the dev server at http://localhost:5180.

import { chromium } from 'playwright-core';
import { executablePath } from './chromium.mjs';
import { mkdirSync } from 'node:fs';

const out = 'public/og/saransh-hasija.jpg';
mkdirSync('public/og', { recursive: true });

const browser = await chromium.launch({ executablePath });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto('http://localhost:5180/tools/og/card.html', { waitUntil: 'networkidle' });
await page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
});
await page.locator('#card').screenshot({ path: out, type: 'jpeg', quality: 88 });
await browser.close();
console.log(`wrote ${out}`);
