// Plays the whole film with the Watch button and reports frame timing per scene.
//   node tools/fps.mjs [--vp desktop|mobile] [--gpu] [--url http://localhost:5180/skills/]
// Headless Chromium renders in software unless --gpu works on this machine, so absolute
// numbers are pessimistic; use it to find which scene is heaviest, then compare runs.
import { chromium } from 'playwright-core';
import { executablePath } from './chromium.mjs';

const vp = process.argv.includes('--vp') ? process.argv[process.argv.indexOf('--vp') + 1] : 'desktop';
const VIEW = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
const browser = await chromium.launch({
  executablePath,
  args: process.argv.includes('--gpu') ? ['--enable-gpu', '--use-angle=metal', '--enable-unsafe-swiftshader=false'] : [],
});
const page = await browser.newPage({ viewport: VIEW[vp], deviceScaleFactor: vp === 'mobile' ? 2 : 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const url = process.argv.includes('--url') ? process.argv[process.argv.indexOf('--url') + 1] : 'http://localhost:5180/';
await page.goto(`${url}?film`, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await page.evaluate(() => {
  window.__frames = [];
  let last = performance.now();
  const loop = (t) => { window.__frames.push([window.__film.progress, t - last]); last = t; requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
});
await page.click('[data-watch-btn]');
await page.waitForFunction(() => window.__film.progress > 0.999, null, { timeout: 180000, polling: 500 });
const frames = await page.evaluate(() => window.__frames);
const sceneRanges = await page.evaluate(() => window.__film.scenes.map((s) => [s.id, s.range[0], s.range[1]]));
await browser.close();

// buckets come from the live scene ranges (overlaps go to the later scene)
const scenes = sceneRanges.map(([id, a, b], i) => [id, i ? a : 0, i === sceneRanges.length - 1 ? 1.01 : sceneRanges[i + 1][1]]);
console.log(`viewport ${vp}, ${frames.length} frames`);
for (const [id, a, b] of scenes) {
  const d = frames.filter(([g]) => g >= a && g < b).map(([, dt]) => dt).sort((x, y) => x - y);
  if (!d.length) continue;
  const q = (f) => d[Math.min(d.length - 1, Math.floor(d.length * f))].toFixed(1);
  const avg = d.reduce((s, x) => s + x, 0) / d.length;
  const slow = d.filter((x) => x > 20).length;
  console.log(`${id.padEnd(8)} avg ${avg.toFixed(1)}ms (${(1000 / avg).toFixed(0)}fps)  p50 ${q(0.5)}  p95 ${q(0.95)}  max ${d[d.length - 1].toFixed(0)}  >20ms: ${(100 * slow / d.length).toFixed(1)}%`);
}
if (errors.length) console.log('errors:', errors.slice(0, 5));
