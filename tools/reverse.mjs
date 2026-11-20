// Reverse-scroll checks.
//   node tools/reverse.mjs [--vp desktop|mobile] [--n 60]
// 1) Path dependence: for n points across the film, arrive once scrolling DOWN and once
//    scrolling UP (real wheel events through Lenis), land exactly on the same g, and diff
//    every element's inline style inside the stage. Pure scenes give zero diffs.
// 2) Reverse playback timing: scroll the whole film bottom→top at a steady pace and
//    report frame times per scene (compare with tools/fps.mjs, which plays top→bottom).
import { chromium } from 'playwright-core';

const arg = (k, d) => (process.argv.includes(`--${k}`) ? process.argv[process.argv.indexOf(`--${k}`) + 1] : d);
const vp = arg('vp', 'desktop');
const N = Number(arg('n', 60));
const VIEW = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
const browser = await chromium.launch({
  executablePath: `${process.env.HOME}/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell`,
});
const page = await browser.newPage({ viewport: VIEW[vp], deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`${arg('url', 'http://localhost:5180/')}?film`, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await page.mouse.move(VIEW[vp].width / 2, VIEW[vp].height / 2);

const snap = () => page.evaluate(() => {
  const out = {};
  document.querySelectorAll('[data-scenes] *, [data-scenes] > section').forEach((el, i) => {
    // only what's actually on screen counts: invisible elements may keep stale styles harmlessly
    const shown = el.checkVisibility ? el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : true;
    out[i] = shown ? `${el.className && el.className.baseVal === undefined ? el.className : ''}|${el.getAttribute('style') || ''}|${el.textContent.length < 80 && !el.children.length ? el.textContent : ''}` : 'hidden';
  });
  return out;
});
const jump = (g) => page.evaluate((v) => window.__film.jump(v), g);
const wheelTo = async (target, dir) => {
  for (let i = 0; i < 40; i++) {
    const g = await page.evaluate(() => window.__film.progress);
    if ((dir > 0 && g >= target) || (dir < 0 && g <= target)) break;
    await page.mouse.wheel(0, dir * 120);
    await page.waitForTimeout(30);
  }
};

// ---- 1) path dependence ----
const ranges = await page.evaluate(() => window.__film.scenes.map((s) => [s.id, ...s.range]));
const sceneAt = (g) => (ranges.filter(([, a]) => a <= g).pop() || ranges[0])[0];
let bad = 0;
for (let k = 1; k < N && !process.argv.includes('--skip-path'); k++) {
  const g = k / N;
  // from below
  await jump(Math.max(0, g - 0.025)); await page.waitForTimeout(120);
  await wheelTo(g, +1); await jump(g); await page.waitForTimeout(450);
  const a1 = await snap(); await page.waitForTimeout(250); const a2 = await snap();
  // from above
  await jump(Math.min(1, g + 0.025)); await page.waitForTimeout(120);
  await wheelTo(g, -1); await jump(g); await page.waitForTimeout(450);
  const b1 = await snap();
  // ignore elements that change on their own at rest (real-time blinks, twinkles, steam)
  const diffs = Object.keys(a1).filter((i) => a1[i] === a2[i] && a1[i] !== b1[i]);
  if (diffs.length) {
    bad++;
    console.log(`g=${g.toFixed(3)} [${sceneAt(g)}] ${diffs.length} element(s) differ up vs down, e.g.:`);
    for (const i of diffs.slice(0, 3)) console.log(`   down: ${a1[i].slice(0, 160)}\n   up:   ${b1[i]?.slice(0, 160)}`);
  }
}
console.log(`path dependence: ${bad}/${N - 1} points differ`);

// ---- 2) reverse playback timing ----
await jump(1); await page.waitForTimeout(600);
const frames = await page.evaluate(() => new Promise((done) => {
  const f = window.__film; const max = document.documentElement.scrollHeight - innerHeight;
  const speed = innerHeight / 4.2; let pos = f.lenis.scroll; let last = performance.now(); const out = [];
  const loop = (t) => {
    const dt = t - last; last = t; out.push([f.progress, dt]);
    pos = Math.max(0, pos - speed * Math.min(dt, 50) / 1000);
    f.lenis.scrollTo(pos, { immediate: true, force: true });
    if (pos <= 0) done(out); else requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}));
console.log(`reverse playback, ${frames.length} frames`);
for (const [id, a] of ranges.map(([id, a], i) => [id, i ? a : 0])) {
  const i = ranges.findIndex((r) => r[0] === id);
  const b = i === ranges.length - 1 ? 1.01 : ranges[i + 1][1];
  const d = frames.filter(([g]) => g >= a && g < b).map(([, dt]) => dt).sort((x, y) => x - y);
  if (!d.length) continue;
  const avg = d.reduce((s, x) => s + x, 0) / d.length;
  console.log(`${id.padEnd(8)} avg ${avg.toFixed(1)}ms  p95 ${d[Math.floor(d.length * 0.95)].toFixed(1)}  max ${d[d.length - 1].toFixed(0)}  >20ms ${(100 * d.filter((x) => x > 20).length / d.length).toFixed(1)}%`);
}
const slow = frames.filter(([g, dt]) => dt > 25 && g < (Number(arg("below", 1.1)))).map(([g, dt]) => `${g.toFixed(4)}:${dt.toFixed(0)}`);
console.log(`slow frames (g:ms): ${slow.slice(0, 40).join(' ')}`);
if (errors.length) console.log('errors:', errors.slice(0, 5));
await browser.close();
