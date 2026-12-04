// The print-in: on first load the CV feeds up out of the printer, line by line.
//
// It works like a real dot-matrix printer. The paper advances in line-feed steps; between steps
// the head sweeps across the slot (left→right, then right→left: bidirectional printing) and the
// band of text just above the slot appears behind it. ~1.6 s, sound cue 'cv-print' (loop).
//
// How the unprinted paper stays blank, cheaply: everything below the slot is still inside the
// printer (its front covers it), so only one line ever needs hiding: the band the head is printing,
// or the line coming out of the slot during a line feed. A one-line window of blank paper
// (.cv-blank) sits over it, holding a copy of the paper that moves the opposite way, so the copy
// always lines up with the paper beneath. Each frame is a handful of transforms: no clip-path on
// the whole printout, no repaint of the text.
// Any click, key, wheel, touch or scroll finishes it at once. It never runs with reduced motion,
// on back/forward, with a #hash, or when the page isn't at the top (the decision is made before
// first paint by the inline script in cv/index.html, which sets .cv-feeding).
import { sound } from '../core/sound.js';

const DURATION = 1600;   // ms for the whole feed
const REST = 0.55;       // share of each step the head spends printing while the paper waits

const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (t) => t * t * (3 - 2 * t);

export function printIn(printer) {
  const html = document.documentElement;
  const sheet = document.querySelector('.cv-sheet');
  const content = sheet?.querySelector('.cv-print');

  const settle = () => {
    html.classList.remove('cv-feeding', 'cv-printing');
    html.classList.add('cv-printed');
    try { sessionStorage.setItem('cv.printed', '1'); } catch { /* private mode */ }
    if ('scrollRestoration' in history) history.scrollRestoration = 'auto';
  };

  if (!html.classList.contains('cv-feeding')) { html.classList.add('cv-printed'); return; }
  // (after ~3 s the CSS failsafe has already shown the sheet: don't pull it back in)
  if (!printer || !content || scrollY > 2 || location.hash || document.visibilityState === 'hidden' || performance.now() > 2800) { settle(); return; }

  // Measure where the paper rests and where the slot is on screen, then tuck the paper into the
  // slot, all before the next paint.
  html.classList.remove('cv-feeding');
  html.classList.add('cv-printing');
  const sheetTop = sheet.getBoundingClientRect().top;
  const slotY = printer.slot.getBoundingClientRect().top;
  const feed = slotY - sheetTop;            // how far the paper travels
  if (feed <= 0) { settle(); return; }
  const W = sheet.offsetWidth;
  // the head travels over the printable width only (between the tractor strips)
  const cs = getComputedStyle(content);
  const X0 = parseFloat(cs.paddingLeft) * 0.6;
  const X1 = W - parseFloat(cs.paddingRight) * 0.6;
  const STEP = matchMedia('(max-width: 767px)').matches ? 26 : 38;   // one line feed, px
  const steps = feed / STEP;

  // the blank-paper window (see the top of this file)
  const paper = sheet.querySelector('.cv-paper');
  const blank = document.createElement('div');
  blank.className = 'cv-blank';
  blank.setAttribute('aria-hidden', 'true');
  blank.style.height = `${STEP}px`;
  const blankPaper = paper.cloneNode(false);
  blankPaper.style.width = `${paper.offsetWidth}px`;
  blankPaper.style.height = `${paper.offsetHeight}px`;
  blank.appendChild(blankPaper);
  sheet.appendChild(blank);

  let raf = 0;
  let t0 = 0;
  let finished = false;
  const loop = sound.loop('cv-print', { volume: 0.55 });
  printer.led?.classList.add('is-on');
  for (const a of printer.arts) a.style.willChange = 'transform';

  function render(t) {
    const k = Math.min(steps, (t / DURATION) * steps);
    const n = Math.floor(k);
    const fr = k - n;
    // the paper: still while the head prints, then one quick line feed
    const fed = Math.min(feed, (n + smooth(clamp((fr - REST) / (1 - REST)))) * STEP);
    sheet.style.transform = `translate3d(0, ${(feed - fed).toFixed(2)}px, 0)`;

    // the head: one sweep per step, alternating direction
    const ltr = n % 2 === 0;
    const sweep = clamp(fr / REST);
    const hf = ltr ? sweep : 1 - sweep;
    const hxp = X0 + hf * (X1 - X0);
    printer.head.style.transform = `translateX(${hxp.toFixed(1)}px) translateX(-50%)`;

    // the ink: everything above this step's band is printed; the band itself fills in behind the
    // head, so the blank window covers what the head hasn't reached yet; during the line feed it
    // covers the fresh line coming out of the slot. (Paper coordinates: the slot is at n·STEP.)
    const bot = n * STEP;
    let wx = 0;
    let wy = bot;
    if (fr < REST) {
      wy = bot - STEP;
      wx = Math.round(ltr ? hxp : hxp - W);
    }
    blank.style.transform = `translate3d(${wx}px, ${wy}px, 0)`;
    blankPaper.style.transform = `translate3d(${-wx}px, ${-wy}px, 0)`;

    // the whole machine chatters while the head runs
    const j = fr < REST ? 0.5 : 0.2;
    for (const a of printer.arts) {
      a.style.transform = `translate(${((Math.random() - 0.5) * j).toFixed(2)}px, ${((Math.random() - 0.5) * j).toFixed(2)}px)`;
    }
  }

  function frame(now) {
    if (!t0) t0 = now;
    const t = now - t0;
    if (t >= DURATION) { finish(); return; }
    render(t);
    raf = requestAnimationFrame(frame);
  }

  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(raf);
    off();
    loop.stop();
    sheet.style.transform = '';
    blank.remove();
    printer.head.style.transform = '';     // parks (CSS transition)
    for (const a of printer.arts) { a.style.transform = ''; a.style.willChange = ''; }
    settle();
  }

  // any input finishes it instantly
  const opts = { capture: true, passive: true };
  const INPUTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
  const onScroll = () => { if (scrollY > 2) finish(); };
  INPUTS.forEach((e) => addEventListener(e, finish, opts));
  addEventListener('scroll', onScroll, opts);
  addEventListener('resize', finish);
  document.addEventListener('visibilitychange', finish);
  function off() {
    INPUTS.forEach((e) => removeEventListener(e, finish, opts));
    removeEventListener('scroll', onScroll, opts);
    removeEventListener('resize', finish);
    document.removeEventListener('visibilitychange', finish);
  }

  render(0);
  raf = requestAnimationFrame(frame);

  // for tests and the screenshot tool
  window.__cvPrint = { finish, get done() { return finished; } };
}
