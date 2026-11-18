// Headless screenshots of the film at given global progress values.
//
//   node tools/shoot.mjs --p 0.15,0.2,0.25 [--vp desktop,mobile] [--out shots/route] [--wait 900] [--debug]
//
// Requires the dev server at http://localhost:5180 (the lead keeps it running — do not start another).
// Prints console errors / page errors; exits 1 if any occurred.
// Each p is loaded fresh (?p=…), then we wait for scroll smoothing + images to settle.
// --scrub additionally scrolls from p-0.03 to p in small wheel steps before the shot,
//   which catches bugs that only appear while scrolling (not on a direct jump).

import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => {
  if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return acc;
}, []));

const ps = String(args.p ?? '0').split(',').map(Number);
const vps = String(args.vp ?? 'desktop,mobile').split(',');
const out = args.out ?? 'shots';
const wait = Number(args.wait ?? 900);
const base = args.url ?? 'http://localhost:5180/';
const VIEW = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1 },
  laptop: { width: 1280, height: 720, deviceScaleFactor: 1 },
  mobile: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: `${process.env.HOME}/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell`,
});
let errors = 0;
for (const vp of vps) {
  const ctx = await browser.newContext({ viewport: { width: VIEW[vp].width, height: VIEW[vp].height }, ...VIEW[vp] });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') { errors++; console.log(`[${vp}] console.error: ${m.text()}`); } });
  page.on('pageerror', (e) => { errors++; console.log(`[${vp}] pageerror: ${e.message}`); });
  for (const p of ps) {
    const start = args.scrub ? Math.max(0, p - 0.03) : p;
    await page.goto(`${base}?film&p=${start}${args.debug ? '&debug' : ''}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    if (args.scrub) {
      await page.evaluate(async (target) => {
        const f = window.__film;
        const max = document.documentElement.scrollHeight - innerHeight;
        for (let i = 0; i < 24; i++) {
          const v = f.progress + (target - f.progress) * 0.25;
          f.lenis.scrollTo(v * max, { immediate: true, force: true });
          await new Promise((r) => requestAnimationFrame(r));
        }
        f.jump(target);
      }, p);
    }
    await page.waitForTimeout(wait);
    const file = `${out}/${vp}-p${p.toFixed(3)}.png`;
    await page.screenshot({ path: file });
    const g = await page.evaluate(() => window.__film?.progress?.toFixed(3));
    console.log(`${file}  (g=${g})`);
  }
  await ctx.close();
}
await browser.close();
if (errors) { console.log(`${errors} error(s)`); process.exit(1); }
