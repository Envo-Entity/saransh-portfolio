// CV page: the CV printed on continuous dot-matrix paper, feeding out of a printer on the
// film's green wall. The CV itself is plain HTML in cv/index.html (works without JS, prints,
// indexes); this file adds the printer, the print-in, the nav crumb, the dot leaders, the sound
// cues, and keeps keyboard focus clear of the printer and out of the page while the index menu
// is open.
//
// Sound cues: 'cv-print' (loop, while the sheet prints in), 'cv-tear' (one-shot, download pdf).
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '../styles/base.css';
import './cv.css';

import { createMenu } from '../core/menu.js';
import { createSoundToggle, sound } from '../core/sound.js';
import { mountPrinter } from './printer.js';
import { printIn } from './print-in.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

createMenu(null, { head: '$ cat cv.txt' });
menuInert();
createSoundToggle();
sound.preload(['cv-print', 'cv-tear']);
crumbs();
leaders();
for (const a of document.querySelectorAll('[data-pdf]')) {
  a.addEventListener('click', () => sound.play('cv-tear'));
}

const printer = await mountPrinter();
keepFocusClear(printer);
await Promise.race([document.fonts?.ready, wait(600)]);
printIn(printer);

/**
 * The nav crumb follows the section you're reading, like the film's scene crumbs: the last section
 * whose heading has reached the top of the screen (just under the nav), or at the very end of the
 * page the last one in view. Section positions are measured only when the layout changes, so a
 * scroll frame reads nothing but scrollY.
 */
function crumbs() {
  const crumb = document.querySelector('[data-crumb]');
  const print = document.querySelector('.cv-print');
  if (!crumb || !print) return;
  const html = document.documentElement;
  const secs = [...document.querySelectorAll('.cv-sec')].map((s) => ({
    s, top: 0, label: `## ${s.dataset.crumb || s.id}`,
  }));
  // offsetTop ignores transforms, so this holds during the print-in too
  const docTop = (el) => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };
  let pad = 96;
  let maxY = 0;
  let queued = false;
  const update = () => {
    queued = false;
    const y = scrollY;
    const line = y >= maxY - 4 ? y + innerHeight * 0.55 : y + pad + 24;
    let label = '## cv';
    for (const x of secs) if (x.top <= line) label = x.label;
    if (crumb.textContent !== label) crumb.textContent = label;
  };
  const measure = () => {
    for (const x of secs) x.top = docTop(x.s);
    pad = parseFloat(getComputedStyle(html).scrollPaddingTop) || 96;
    maxY = html.scrollHeight - innerHeight;
    update();
  };
  new ResizeObserver(measure).observe(print);
  addEventListener('resize', measure);
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  measure();
}

/**
 * Dot leaders run from a title to its dates. When a title wraps onto a second line, its row gets
 * .is-wrapped and cv.css hides the dots (their room stays, so the wrap can't flip back and forth).
 */
function leaders() {
  const ro = new ResizeObserver((entries) => {
    for (const { target: t, contentRect } of entries) {
      const lh = parseFloat(getComputedStyle(t).lineHeight) || 24;
      t.parentElement.classList.toggle('is-wrapped', contentRect.height > lh * 1.5);
    }
  });
  for (const t of document.querySelectorAll('.cv-item__top > .cv-item__title')) ro.observe(t);
}

/**
 * Keyboard focus never lands out of sight. html's scroll-padding (cv.css) asks the browser to keep
 * clear of the nav and of the printer peeking up from the bottom; this backs it up for browsers
 * that don't apply scroll-padding to focus. Covered = below the slot line, less the print head
 * parked just above it; at the top, inside the scroll padding (the nav's strip of wall).
 */
function keepFocusClear(printer) {
  if (!printer?.slot) return;
  const html = document.documentElement;
  document.addEventListener('focusin', (e) => {
    const el = e.target;
    if (!(el instanceof Element) || el.closest('.nav, .menu')) return;
    requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      const slot = printer.slot.getBoundingClientRect().top;
      const front = printer.front.getBoundingClientRect();
      const top = parseFloat(getComputedStyle(html).scrollPaddingTop) || 0;
      const limit = slot - 28;
      if (r.bottom > limit && r.top < front.bottom) scrollBy({ top: r.bottom - limit, behavior: 'instant' });
      else if (r.top < top - 4) scrollBy({ top: r.top - top, behavior: 'instant' });
    });
  });
}

/**
 * While the index menu is open, the page behind it is out of reach, so Tab stays in the menu
 * (its toggle, the index pill, stays reachable to close it). Escape still closes it (menu.js).
 */
function menuInert() {
  const menu = document.querySelector('.menu');
  if (!menu) return;
  const behind = document.querySelectorAll('.cv-desk, .cv-floor, .nav__brand');
  new MutationObserver(() => {
    const open = menu.classList.contains('is-open');
    for (const el of behind) el.inert = open;
  }).observe(menu, { attributes: true, attributeFilter: ['class'] });
}
