// The printer the CV feeds out of.
//
// Its geometry (where the slot is, how wide the printer is for the paper, how much of it peeks
// up from the bottom of the screen) lives in ONE place: "PRINTER GEOMETRY" at the top of cv.css.
// This file only decides which art to show:
//   · the CSS-drawn fallback, already in cv/index.html, or
//   · the painted printer, h-cv/printer, as soon as public/assets/manifest.json lists it
//     (run: python3 tools/prep-assets.py h-cv/printer). The same image goes in both layers,
//     the lid copy behind the paper and the body copy, cut at the slot, in front of it.
// and hands print-in.js the moving parts.
import { loadManifest, asset } from '../core/assets.js';

export const PRINTER_ID = 'h-cv/printer';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function mountPrinter() {
  const front = document.querySelector('[data-printer]');
  const back = document.querySelector('[data-printer-back]');
  if (!front || !back) return null;

  const manifest = await loadManifest();
  if (manifest[PRINTER_ID]) {
    const a = asset(PRINTER_ID);
    const imgs = [back, front].map((layer) => {
      const i = new Image();
      i.className = 'cv-printer__img';
      i.alt = '';
      i.decoding = 'async';
      i.draggable = false;
      i.src = a.src;
      layer.querySelector('.cv-printer__art').appendChild(i);
      return i;
    });
    const ok = await Promise.race([imgs[0].decode().then(() => true, () => false), wait(1500).then(() => true)]);
    if (ok) {
      document.documentElement.style.setProperty('--pr-img-aspect', String(a.w / a.h));
      usePaintedWhereItFits(front);
    } else {
      imgs.forEach((i) => i.remove());   // keep the fallback
    }
  }

  return {
    front,
    back,
    slot: front.querySelector('[data-slot]'),
    head: front.querySelector('[data-head]'),
    led: front.querySelector('.pr-led'),
    arts: [front, back].map((l) => l.querySelector('.cv-printer__art')),
  };
}

/**
 * The painted printer is used only where it fits: no wider than the screen, and short enough to
 * stand on the floor below the nav at the end of the page (unless the CSS printer would be taller
 * still). A painting made to the brief in cv.css (PRINTER GEOMETRY) fits phones, tablets and
 * laptops; an off-brief one leaves the CSS printer at the screen sizes it can't fit, instead of
 * running off the edges.
 * Re-checked on resize (which also finishes the print-in, so nothing moves under it).
 */
function usePaintedWhereItFits(front) {
  const html = document.documentElement;
  const check = () => {
    html.classList.remove('has-printer-img');
    const css = front.getBoundingClientRect();
    html.classList.add('has-printer-img');
    const img = front.getBoundingClientRect();
    const wide = img.width > html.clientWidth + 1;
    const tall = img.height > innerHeight - 230 && img.height > css.height;
    if (wide || tall) html.classList.remove('has-printer-img');
  };
  check();
  let t = 0;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(check, 150); });
}
