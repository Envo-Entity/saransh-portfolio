// "watch": plays the film by auto-scrolling at a steady pace, so the visitor
// doesn't have to scroll. Any manual input (wheel, touch, keys, the index menu) hands
// control straight back to the visitor.

import { gsap } from 'gsap';

const SEC_PER_SCREEN = 4.2;   // ~67s for the whole 16-screen film
const RAMP_MS = 700;          // ease into full speed instead of lurching

/** @param opts.secPerScreen  pace (default 4.2 s per screen; the skills page plays faster) */
export function createWatch(film, { secPerScreen = SEC_PER_SCREEN } = {}) {
  const btn = document.querySelector('[data-watch-btn]');
  if (!btn) return null;
  const label = btn.querySelector('[data-watch-label]');
  let playing = false;
  let startedAt = 0;
  let pos = 0;

  const maxScroll = () => film.maxScroll();

  function play() {
    if (playing) return;
    film.setText(false);                               // reading the text version: bring the film back
    if (film.progress > 0.998) film.jump(0);          // at the end: start over
    playing = true;
    startedAt = performance.now();
    pos = film.lenis.scroll;
    btn.setAttribute('aria-pressed', 'true');
    btn.classList.add('is-playing');
    label.textContent = 'pause';
  }
  function stop() {
    if (!playing) return;
    playing = false;
    btn.setAttribute('aria-pressed', 'false');
    btn.classList.remove('is-playing');
    label.textContent = 'watch';
  }

  gsap.ticker.add((_t, dtMs) => {
    if (!playing) return;
    const ramp = Math.min(1, (performance.now() - startedAt) / RAMP_MS);
    const speed = (film.viewH / secPerScreen) * ramp * ramp;   // px per second
    const max = maxScroll();
    pos = Math.min(max, pos + speed * (Math.min(dtMs, 50) / 1000));
    film.lenis.scrollTo(pos, { immediate: true, force: true });
    if (pos >= max - 0.5) stop();
  });

  btn.addEventListener('click', () => (playing ? stop() : play()));

  // the visitor takes over the moment they touch anything
  const takeOver = () => stop();
  addEventListener('wheel', takeOver, { passive: true });
  addEventListener('touchstart', (e) => { if (!btn.contains(e.target)) stop(); }, { passive: true });
  addEventListener('keydown', (e) => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ', 'Escape'].includes(e.key) && e.target !== btn) stop();
  });
  document.querySelector('[data-index-btn]')?.addEventListener('click', takeOver);

  return { play, stop, get playing() { return playing; } };
}
