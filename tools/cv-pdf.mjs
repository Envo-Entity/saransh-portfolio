// Prints the CV page to public/cv/saransh-hasija-cv.pdf (A4, the page's print CSS: white paper,
// ink, no wall, no printer, no animation, no nav). The page's "download pdf" button links to it.
//
//   node tools/cv-pdf.mjs [--site https://saran.sh] [--url http://localhost:5180/cv/]
//
// Requires the dev server at http://localhost:5180 (don't start another).
// Re-run it whenever cv/index.html or the print CSS in src/cv/cv.css changes.
//
// Links to this site (href="/", "/skills/") need the public domain to work inside a PDF. Pass
// --site or fill in SITE below; without it they come out as plain text (external links keep working).
import { chromium } from 'playwright-core';
import { executablePath } from './chromium.mjs';
import { mkdirSync, statSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = '';   // TODO: the site's public origin (e.g. https://saran.sh) once the domain is confirmed

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => {
  if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return acc;
}, []));
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const url = args.url ?? 'http://localhost:5180/cv/?noprint';
const site = String(args.site ?? SITE).replace(/\/$/, '');
const out = resolve(ROOT, 'public/cv/saransh-hasija-cv.pdf');

const browser = await chromium.launch({ executablePath });
const page = await browser.newPage();
let errors = 0;
page.on('pageerror', (e) => { errors++; console.log(`pageerror: ${e.message}`); });
await page.emulateMedia({ media: 'print', reducedMotion: 'reduce' });
await page.goto(url, { waitUntil: 'networkidle' });
await page.evaluate(async (origin) => {
  for (const img of document.querySelectorAll('img[loading="lazy"]')) img.loading = 'eager';
  for (const a of document.querySelectorAll('a[href^="/"]')) {
    if (origin) a.href = origin + a.getAttribute('href');
    else a.removeAttribute('href');
  }
  await document.fonts.ready;
  await Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; }))));
}, site);

mkdirSync(dirname(out), { recursive: true });
await page.pdf({ path: out, format: 'A4', preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
await browser.close();

const pages = (readFileSync(out, 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
console.log(`${out}  ${Math.round(statSync(out).size / 1024)} KB, ${pages} page(s)${site ? '' : '  (site links unlinked: no --site)'}`);
if (errors) process.exit(1);
