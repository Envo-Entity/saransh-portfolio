// The "index" pill: a small jump menu across the film.
// Each entry scrolls (smoothly, through Lenis) to a moment where that scene reads well.

import { el } from './utils.js';

const ENTRIES = [
  { id: 'room',    n: '01', label: 'hello',        at: 0 },
  { id: 'route',   n: '02', label: 'the route',    local: 0.12 },
  { id: 'machine', n: '03', label: 'what i make',  local: 0.24 },
  { id: 'cook',    n: '04', label: 'how i work',   local: 0.3 },
  { id: 'curious', n: '05', label: 'off the clock', local: 0.25 },
  { id: 'flip',    n: '06', label: 'next',         at: 1 },
];

export function createMenu(film) {
  const btn = document.querySelector('[data-index-btn]');
  if (!btn) return;
  const panel = el('div', 'menu', `
    <div class="menu__card" role="dialog" aria-modal="true" aria-label="Index">
      <div class="menu__head mono">$ ls ./saransh</div>
      <ol class="menu__list"></ol>
      <button class="menu__text mono" type="button">read it as plain text →</button>
    </div>`);
  const list = panel.querySelector('.menu__list');
  const ranges = Object.fromEntries(film.scenes.map((s) => [s.id, s.range]));

  for (const e of ENTRIES) {
    const r = ranges[e.id];
    const target = e.at ?? (r[0] + (r[1] - r[0]) * e.local);
    const li = el('li', '', `<button type="button"><span class="mono">${e.n}</span>${e.label}</button>`);
    li.querySelector('button').addEventListener('click', () => { close(); go(target); });
    list.appendChild(li);
  }
  panel.querySelector('.menu__text').addEventListener('click', () => {
    close();
    document.documentElement.classList.add('no-film');
    scrollTo(0, 0);
  });

  document.body.appendChild(panel);
  btn.setAttribute('aria-expanded', 'false');

  function go(target) {
    const max = document.documentElement.scrollHeight - innerHeight;
    film.lenis.scrollTo(target * max, { duration: 1.6 });
  }
  function open() {
    panel.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    film.lenis.stop();
    list.querySelector('button').focus();
  }
  function close() {
    panel.classList.remove('is-open');
    btn.setAttribute('aria-expanded', 'false');
    film.lenis.start();
  }
  btn.addEventListener('click', () => (panel.classList.contains('is-open') ? close() : open()));
  panel.addEventListener('click', (ev) => { if (ev.target === panel) close(); });
  addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && panel.classList.contains('is-open')) { close(); btn.focus(); }
  });
}
